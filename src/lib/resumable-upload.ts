"use client";

import { completeMultipartUpload, createMultipartUpload, uploadPart } from "@vercel/blob/client";
import { makeUploadPath } from "./upload-path";

const MB = 1024 * 1024;
const CONCURRENCY = 3;
const ATTEMPTS = 5;
/** Abort a part if it makes no progress for this long (phone lost signal, etc.). */
const STALL_MS = 45_000;

export class SignedOutError extends Error {}

export type UploadProgress = { loaded: number; total: number; status: "uploading" | "reconnecting" | "finishing" };

function partSizeFor(size: number) {
  // 8 MB parts, growing for huge files so we stay well under 10k parts.
  return Math.max(8 * MB, Math.ceil(size / 9000 / MB) * MB);
}

/** The network calls an upload makes. Production talks to Vercel Blob; the protocol check swaps in a simulated server. */
export type UploadApi = {
  ticket(pathname: string, questId: string, signal: AbortSignal): Promise<string>;
  create(pathname: string, o: { token: string; contentType: string; signal: AbortSignal }): Promise<{ key: string; uploadId: string }>;
  part(pathname: string, body: Blob, o: PartOptions): Promise<{ etag: string }>;
  complete(pathname: string, parts: { partNumber: number; etag: string }[], o: CallOptions): Promise<void>;
};
type CallOptions = { token: string; key: string; uploadId: string; contentType: string; signal: AbortSignal };
type PartOptions = CallOptions & { partNumber: number; onProgress: (loaded: number) => void };

export type UploadEnv = {
  api: UploadApi;
  sleep: (ms: number, signal: AbortSignal) => Promise<void>;
  waitOnline: (signal: AbortSignal) => Promise<void>;
  random: () => string;
  partSize?: number;
};

const blobApi: UploadApi = {
  async ticket(pathname, questId, signal) {
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        type: "blob.generate-client-token",
        payload: { pathname, clientPayload: JSON.stringify({ questId }), multipart: true },
      }),
      signal,
    });
    if (res.status === 401) throw new SignedOutError("Signed out");
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.clientToken) throw new Error(body.error || "Couldn't get an upload ticket");
    return body.clientToken as string;
  },
  create: (pathname, o) =>
    createMultipartUpload(pathname, { access: "private", token: o.token, contentType: o.contentType, abortSignal: o.signal }),
  part: (pathname, body, o) =>
    uploadPart(pathname, body, {
      access: "private", token: o.token, contentType: o.contentType, key: o.key, uploadId: o.uploadId,
      partNumber: o.partNumber, abortSignal: o.signal, onUploadProgress: ({ loaded }) => o.onProgress(loaded),
    }),
  async complete(pathname, parts, o) {
    await completeMultipartUpload(pathname, parts, {
      access: "private", token: o.token, contentType: o.contentType, key: o.key, uploadId: o.uploadId, abortSignal: o.signal,
    });
  },
};

function randomPart(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (n) => "abcdefghijklmnopqrstuvwxyz0123456789"[n % 36]).join("");
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((ok, ko) => {
    const t = setTimeout(ok, ms);
    signal.addEventListener("abort", () => { clearTimeout(t); ko(new DOMException("Aborted", "AbortError")); }, { once: true });
  });

const waitOnline = (signal: AbortSignal) =>
  navigator.onLine ? Promise.resolve() : new Promise<void>((ok, ko) => {
    window.addEventListener("online", () => ok(), { once: true });
    signal.addEventListener("abort", () => ko(new DOMException("Aborted", "AbortError")), { once: true });
  });

const browserEnv: UploadEnv = { api: blobApi, sleep, waitOnline, random: randomPart };

/**
 * A multipart upload straight from the browser to Vercel Blob that can be
 * resumed: calling run() again after a failure keeps the parts that already
 * made it and only sends the rest.
 */
export class ResumableUpload {
  readonly pathname: string;
  readonly contentType: string;
  private token?: string;
  private key?: string;
  private uploadId?: string;
  private readonly partSize: number;
  private readonly done = new Map<number, string>(); // partNumber -> etag
  private readonly inflight = new Map<number, number>(); // partNumber -> bytes sent
  private completeSent = false;

  constructor(
    readonly file: Blob & { name: string },
    readonly questId: string,
    private onProgress: (p: UploadProgress) => void,
    private env: UploadEnv = browserEnv,
  ) {
    this.pathname = makeUploadPath(questId, file.name, env.random());
    this.contentType = file.type || "video/mp4";
    this.partSize = env.partSize ?? partSizeFor(file.size);
  }

  get partCount() { return Math.max(1, Math.ceil(this.file.size / this.partSize)); }
  get partsDone() { return this.done.size; }
  /** The final step was sent at least once, so the clip may already be stored even if run() failed. */
  get mayBeStored() { return this.completeSent; }

  private loaded() {
    let n = 0;
    for (const p of this.done.keys()) n += this.partBytes(p);
    for (const b of this.inflight.values()) n += b;
    return n;
  }
  private partBytes(p: number) {
    return Math.min(this.partSize, this.file.size - (p - 1) * this.partSize);
  }
  private emit(status: UploadProgress["status"]) {
    this.onProgress({ loaded: this.loaded(), total: this.file.size, status });
  }

  private call(signal: AbortSignal): CallOptions {
    return { token: this.token!, key: this.key!, uploadId: this.uploadId!, contentType: this.contentType, signal };
  }

  private async sendPart(partNumber: number, signal: AbortSignal) {
    for (let attempt = 1; ; attempt++) {
      await this.env.waitOnline(signal);
      const ac = new AbortController();
      const onAbort = () => ac.abort();
      signal.addEventListener("abort", onAbort, { once: true });
      let last = Date.now();
      const watchdog = setInterval(() => { if (Date.now() - last > STALL_MS) ac.abort(); }, 2000);
      try {
        const start = (partNumber - 1) * this.partSize;
        const body = this.file.slice(start, start + this.partSize);
        const res = await this.env.api.part(this.pathname, body, {
          ...this.call(ac.signal),
          partNumber,
          onProgress: (loaded) => {
            last = Date.now();
            this.inflight.set(partNumber, Math.min(loaded, this.partBytes(partNumber)));
            this.emit("uploading");
          },
        });
        this.done.set(partNumber, res.etag);
        this.inflight.delete(partNumber);
        this.emit("uploading");
        return;
      } catch (e) {
        this.inflight.delete(partNumber);
        if (signal.aborted) throw e;
        if (attempt >= ATTEMPTS) throw e;
        this.emit("reconnecting");
        await this.env.sleep(Math.min(16_000, 1000 * 2 ** (attempt - 1)), signal);
      } finally {
        clearInterval(watchdog);
        signal.removeEventListener("abort", onAbort);
      }
    }
  }

  async run(signal: AbortSignal): Promise<void> {
    // A fresh ticket every run; the multipart upload itself is reused.
    this.token = await this.env.api.ticket(this.pathname, this.questId, signal);
    if (!this.uploadId) {
      const r = await this.env.api.create(this.pathname, { token: this.token, contentType: this.contentType, signal });
      this.key = r.key;
      this.uploadId = r.uploadId;
    }
    this.emit("uploading");
    const todo = Array.from({ length: this.partCount }, (_, i) => i + 1).filter((p) => !this.done.has(p));
    let next = 0;
    let failure: unknown;
    const worker = async () => {
      while (next < todo.length && !failure) {
        const p = todo[next++];
        try { await this.sendPart(p, signal); } catch (e) { failure ??= e; }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    if (failure) throw failure;
    this.emit("finishing");
    this.completeSent = true;
    const parts = [...this.done].map(([partNumber, etag]) => ({ partNumber, etag })).sort((a, b) => a.partNumber - b.partNumber);
    await this.env.api.complete(this.pathname, parts, this.call(signal));
  }
}

/**
 * One tap of Upload or Retry. Safe to repeat: when the final step was already
 * sent, it first asks the server whether the clip landed (its reply can be
 * lost after the server stored the clip), and only uploads what is missing.
 * `record` saves the submission and answers 200, 404 (clip not in storage),
 * or 401 (signed out).
 */
export async function attemptUpload(
  up: ResumableUpload,
  record: (signal: AbortSignal) => Promise<number>,
  signal: AbortSignal,
): Promise<void> {
  let status = up.mayBeStored ? await record(signal) : 404;
  if (status === 404) {
    await up.run(signal);
    status = await record(signal);
  }
  if (status === 401) throw new SignedOutError("Signed out");
  if (status !== 200) throw new Error(`Saving failed (${status})`);
}

/** Reads the clip length from the file's metadata; null if the browser can't tell. */
export function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (d: number | null) => { URL.revokeObjectURL(url); resolve(d); };
    v.preload = "metadata";
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : null);
    v.onerror = () => done(null);
    setTimeout(() => done(null), 8000);
    v.src = url;
  });
}
