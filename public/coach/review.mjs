// Coach bot helper. Needs node 22 and the ffmpeg-static package installed beside it; run by a scheduled review task.
//   node review.mjs pending                     clips with no feedback yet, with measurements
//   FEEDBACK_TEXT=... node review.mjs post <questId> <stars 1-5> <submissionId>
// env: BASE (site URL), MQ_REVIEW_TOKEN
import { execFile } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

const BASE = process.env.BASE;
const TOKEN = process.env.MQ_REVIEW_TOKEN;
if (!BASE || !TOKEN) throw new Error("set BASE and MQ_REVIEW_TOKEN");
const ffmpeg = createRequire(import.meta.url)("ffmpeg-static");
const auth = { authorization: `Bearer ${TOKEN}` };

const run = (args) =>
  new Promise((ok) => execFile(ffmpeg, ["-hide_banner", ...args], { maxBuffer: 64 * 1024 * 1024 }, (_e, out, err) => ok(`${out}\n${err}`)));

async function api(path, init = {}) {
  const r = await fetch(`${BASE}${path}`, { ...init, headers: { ...auth, "content-type": "application/json", ...init.headers } });
  if (!r.ok) throw new Error(`${init.method ?? "GET"} ${path} -> ${r.status} ${await r.text()}`);
  return r.json();
}

async function measure(file) {
  const info = await run(["-i", file]);
  const dur = /Duration: (\d+):(\d+):([\d.]+)/.exec(info);
  const size = /Video:.*?(\d{2,5})x(\d{2,5})/.exec(info);
  const rot = /rotate\s*:\s*(-?\d+)|rotation of (-?[\d.]+)/.exec(info);
  let [w, h] = size ? [Number(size[1]), Number(size[2])] : [0, 0];
  if (rot && Math.abs(Number(rot[1] ?? rot[2])) % 180 === 90) [w, h] = [h, w];
  const hasAudio = /Audio:/.test(info);

  const vol = hasAudio ? await run(["-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"]) : "";
  const meanDb = Number(/mean_volume: (-?[\d.]+) dB/.exec(vol)?.[1] ?? NaN);
  const maxDb = Number(/max_volume: (-?[\d.]+) dB/.exec(vol)?.[1] ?? NaN);

  const cutsOut = await run(["-i", file, "-an", "-vf", "select='gt(scene,0.3)',showinfo", "-f", "null", "-"]);
  const cuts = (cutsOut.match(/pts_time:/g) ?? []).length;

  const stats = await run(["-i", file, "-an", "-vf", "scale=160:-2,signalstats,metadata=print:file=-", "-f", "null", "-"]);
  const yavg = [...stats.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
  const ydif = [...stats.matchAll(/YDIF=([\d.]+)/g)].map((m) => Number(m[1])).slice(1);
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  const calm = ydif.filter((d) => d < 25); // drop the frames at a cut
  const m = mean(calm);
  const sd = Math.sqrt(mean(calm.map((d) => (d - m) ** 2)));
  return {
    durationSec: dur ? Math.round((Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3])) * 10) / 10 : null,
    orientation: w && h ? (h > w ? "vertical" : w > h ? "horizontal" : "square") : "unknown",
    width: w,
    height: h,
    audio: hasAudio ? { meanDb, maxDb, voiceLikely: meanDb > -40 } : null,
    sceneCuts: cuts,
    shotsEstimate: cuts + 1,
    brightness: Math.round(mean(yavg)),
    brightnessLabel: mean(yavg) < 50 ? "dark" : mean(yavg) > 200 ? "very bright" : "good",
    motionAvg: Math.round(m * 10) / 10,
    jerkiness: m ? Math.round((sd / m) * 100) / 100 : 0,
    steadinessLabel: !m || m < 0.5 ? "very still" : sd / m < 0.6 ? "smooth" : sd / m < 1.1 ? "a little bumpy" : "shaky",
  };
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "pending") {
  const { submissions } = await api("/api/review/submissions");
  const { feedback } = await api("/api/review/feedback");
  const latest = new Map();
  for (const s of submissions) latest.set(s.questId, s); // oldest first, so the newest wins
  const dir = mkdtempSync(join(tmpdir(), "coach-"));
  const out = [];
  for (const s of latest.values()) {
    const fb = feedback.find((f) => f.questId === s.questId);
    if (fb && fb.createdAt > s.uploadedAt) continue;
    const file = join(dir, `${s.id}.mp4`);
    const r = await fetch(s.downloadUrl);
    if (!r.ok) throw new Error(`download ${s.id} -> ${r.status}`);
    writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    out.push({
      submissionId: s.id,
      questId: s.questId,
      questName: s.questName,
      boss: s.boss,
      brief: s.questBrief,
      filename: s.filename,
      uploadedAt: s.uploadedAt,
      measured: await measure(file),
    });
  }
  console.log(JSON.stringify({ pending: out }, null, 1));
} else if (cmd === "post") {
  const [questId, stars, submissionId] = rest;
  const text = process.env.FEEDBACK_TEXT;
  if (!questId || !stars || !text) throw new Error("usage: FEEDBACK_TEXT=... review.mjs post <questId> <stars> <submissionId>");
  const saved = await api("/api/review/feedback", {
    method: "POST",
    body: JSON.stringify({ questId, stars: Number(stars), text, submissionId: submissionId || null, by: "bot" }),
  });
  console.log(JSON.stringify({ saved: { questId: saved.questId, stars: saved.stars, createdAt: saved.createdAt } }));
} else {
  console.log("usage: review.mjs pending | post <questId> <stars> <submissionId>");
  process.exit(2);
}
