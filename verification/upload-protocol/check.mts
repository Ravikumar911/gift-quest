/**
 * Checks the clip upload protocol (src/lib/resumable-upload.ts) against every
 * fault schedule up to MAX_FAULTS network calls, using the real
 * ResumableUpload and attemptUpload with a simulated Blob server.
 *
 * Each network call takes the next outcome from the schedule:
 *   ok         the call works
 *   fail       the call fails before the server does anything
 *   lost       the server does the work, the reply never arrives
 *   pause      The player taps Pause before the call lands
 *   pauseAfter the server does the work, then The player taps Pause
 * After the schedule runs out, every call works. The player keeps tapping
 * Retry (attemptUpload again) after each failure, up to MAX_TAPS.
 *
 * Rules:
 *   Recovers      once the network is good, a Retry ends with the clip saved
 *   OneCopy       storage never holds more than one clip for one upload
 *   IntactClip    a stored clip has exactly the bytes of the picked file
 *   DoneMeansSaved when the screen says done, the clip is stored and recorded
 *   KeepsParts    a part whose "ok" reached the phone is never sent again
 *                 (the screen promises "finished parts are kept")
 */
import { ResumableUpload, attemptUpload, type UploadApi } from "../../src/lib/resumable-upload.ts";

const MAX_FAULTS = Number(process.env.MAX_FAULTS ?? 5);
const OUTCOMES = ["ok", "fail", "lost", "pause", "pauseAfter"] as const;
type Outcome = (typeof OUTCOMES)[number];
const PART_SIZE = 4;
const FILE_BYTES = new TextEncoder().encode("clip-ok!"); // 8 bytes = 2 parts
const MAX_TAPS = MAX_FAULTS + 3;

class Server {
  mpus = new Map<string, { pathname: string; parts: Map<number, Uint8Array> }>();
  blobs = new Map<string, Uint8Array>();
  records = new Set<string>();
  seq = 0;
  create(pathname: string) {
    const uploadId = `mpu${++this.seq}`;
    this.mpus.set(uploadId, { pathname, parts: new Map() });
    return { key: pathname, uploadId };
  }
  part(uploadId: string, n: number, bytes: Uint8Array) {
    const m = this.mpus.get(uploadId);
    if (!m) throw new Error("unknown upload");
    m.parts.set(n, bytes);
    return { etag: `${uploadId}:${n}:${bytes.length}` };
  }
  complete(pathname: string, uploadId: string, parts: { partNumber: number; etag: string }[]) {
    const m = this.mpus.get(uploadId);
    if (!m || m.pathname !== pathname) throw new Error("unknown upload");
    if (this.blobs.has(pathname)) throw new Error("blob already exists");
    const chunks = parts.map((p, i) => {
      const b = m.parts.get(p.partNumber);
      if (p.partNumber !== i + 1 || !b || p.etag !== `${uploadId}:${p.partNumber}:${b.length}`) throw new Error("bad parts");
      return b;
    });
    const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
    let o = 0;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    this.blobs.set(pathname, out);
    this.mpus.delete(uploadId);
  }
  record(pathname: string) {
    if (!this.blobs.has(pathname)) return 404;
    this.records.add(pathname);
    return 200;
  }
}

type Trace = string[];

async function runSchedule(schedule: Outcome[]) {
  const server = new Server();
  const trace: Trace = [];
  let i = 0;
  let pauseCurrentTap = () => {};
  const acked = new Set<number>();
  let resent = false;
  const abortError = () => Object.assign(new Error("paused"), { name: "AbortError" });

  async function net<T>(what: string, signal: AbortSignal, effect: () => T): Promise<T> {
    await Promise.resolve();
    if (signal.aborted) throw abortError();
    const outcome: Outcome = schedule[i++] ?? "ok";
    if (outcome !== "ok" || i <= schedule.length) trace.push(`${what}: ${outcome}`);
    if (outcome === "fail") throw new Error("network failed");
    if (outcome === "pause") { pauseCurrentTap(); throw abortError(); }
    const result = effect();
    if (outcome === "lost") throw new Error("reply lost");
    if (outcome === "pauseAfter") { pauseCurrentTap(); throw abortError(); }
    return result;
  }

  const api: UploadApi = {
    ticket: (_p, _q, signal) => net("get upload ticket", signal, () => "token"),
    create: (pathname, o) => net("start upload", o.signal, () => server.create(pathname)),
    part: async (_pathname, body, o) => {
      const bytes = new Uint8Array(await body.arrayBuffer());
      if (acked.has(o.partNumber)) resent = true;
      const r = await net(`send part ${o.partNumber}`, o.signal, () => server.part(o.uploadId, o.partNumber, bytes));
      acked.add(o.partNumber);
      return r;
    },
    complete: (pathname, parts, o) => net("finish upload", o.signal, () => server.complete(pathname, o.uploadId, parts)),
  };
  const file = Object.assign(new Blob([FILE_BYTES], { type: "video/mp4" }), { name: "clip.mp4" });
  const up = new ResumableUpload(file, "q1-unbox", () => {}, {
    api,
    partSize: PART_SIZE,
    random: () => "abcdefghijkl",
    waitOnline: async () => {},
    sleep: (_ms, signal) => (signal.aborted ? Promise.reject(abortError()) : Promise.resolve()),
  });

  let done = false;
  for (let tap = 1; tap <= MAX_TAPS && !done; tap++) {
    const ac = new AbortController();
    pauseCurrentTap = () => ac.abort();
    trace.push(tap === 1 ? "The player taps Upload" : "The player taps Retry");
    try {
      await attemptUpload(up, (signal) => net("save record", signal, () => server.record(up.pathname)), ac.signal);
      done = true;
      trace.push("screen: done 🎉");
    } catch (e) {
      trace.push(`screen: error (${(e as Error).message})`);
    }
  }

  const broken: string[] = [];
  if (!done) broken.push("Recovers");
  if (server.blobs.size > 1) broken.push("OneCopy");
  for (const b of server.blobs.values()) if (b.length !== FILE_BYTES.length || b.some((x, k) => x !== FILE_BYTES[k])) broken.push("IntactClip");
  if (resent) broken.push("KeepsParts");
  if (done && !(server.blobs.has(up.pathname) && server.records.has(up.pathname))) broken.push("DoneMeansSaved");
  return { broken, trace };
}

function* schedules(len: number): Generator<Outcome[]> {
  if (len === 0) { yield []; return; }
  for (const head of schedules(len - 1)) for (const o of OUTCOMES) yield [...head, o];
}

const firstBreak = new Map<string, { schedule: Outcome[]; trace: Trace }>();
let count = 0;
for (let len = 0; len <= MAX_FAULTS; len++) {
  for (const s of schedules(len)) {
    count++;
    const { broken, trace } = await runSchedule(s);
    for (const rule of broken) if (!firstBreak.has(rule)) firstBreak.set(rule, { schedule: s, trace });
  }
}

console.log(`checked ${count} fault schedules (up to ${MAX_FAULTS} faulty calls, 2-part clip, up to ${MAX_TAPS} taps)`);
for (const rule of ["Recovers", "OneCopy", "IntactClip", "DoneMeansSaved", "KeepsParts"]) {
  const b = firstBreak.get(rule);
  if (!b) { console.log(`PASS ${rule}`); continue; }
  console.log(`FAIL ${rule}. Shortest counterexample:`);
  b.trace.forEach((t, k) => console.log(`  ${k + 1}. ${t}`));
}
process.exit(firstBreak.size ? 1 : 0);
