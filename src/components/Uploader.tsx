"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ResumableUpload, SignedOutError, attemptUpload, readDuration, type UploadProgress } from "@/lib/resumable-upload";
import { ShrinkUnsupportedError, shrinkTo360p } from "@/lib/shrink";
import { celebrate } from "@/lib/celebrate";

type Phase =
  | { kind: "idle" }
  | { kind: "shrinking"; fraction: number }
  | { kind: "uploading"; p: UploadProgress; startedAt: number; speed: number }
  | { kind: "error"; message: string; canResume: boolean }
  | { kind: "done"; name: string };

const fmtMB = (b: number) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(2)} GB` : `${(b / 1024 ** 2).toFixed(b < 10 * 1024 ** 2 ? 1 : 0)} MB`);
const MAX_SOURCE = 4 * 1024 ** 3;
/** Used only if the phone can't shrink the clip; matches the server limit. */
const MAX_UNSHRUNK = 300 * 1024 ** 2;

export function Uploader({ questId, questName, boss, hasUploads }: {
  questId: string; questName: string; boss: boolean; hasUploads: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const job = useRef<{ up: ResumableUpload; duration: number | null; original: string; ac?: AbortController } | null>(null);
  const shrinkAc = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });

  // Keep the screen on and warn before leaving while an upload runs.
  const uploading = phase.kind === "uploading" || phase.kind === "shrinking";
  useEffect(() => {
    if (!uploading) return;
    let lock: WakeLockSentinel | undefined;
    navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => { lock?.release().catch(() => {}); window.removeEventListener("beforeunload", warn); };
  }, [uploading]);

  async function go() {
    const j = job.current;
    if (!j) return;
    const ac = new AbortController();
    j.ac = ac;
    const startedAt = Date.now();
    setPhase({ kind: "uploading", p: { loaded: 0, total: j.up.file.size, status: "uploading" }, startedAt, speed: 0 });
    try {
      await attemptUpload(j.up, async (signal) => {
        const res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ questId, pathname: j.up.pathname, filename: j.original, durationSec: j.duration }),
          signal,
        });
        return res.status;
      }, ac.signal);
      job.current = null;
      setPhase({ kind: "done", name: j.original });
      void celebrate(boss);
      router.refresh();
    } catch (e) {
      if (ac.signal.aborted) {
        setPhase({ kind: "error", message: "Paused. Your progress is kept.", canResume: true });
      } else if (e instanceof SignedOutError) {
        job.current = null;
        setPhase({ kind: "error", message: "You got signed out. Refresh and pop the passcode in again.", canResume: false });
      } else {
        console.error(e);
        setPhase({ kind: "error", message: "The upload tripped over the internet. 🙈 Tap Retry — finished parts are kept.", canResume: true });
      }
    }
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("video/") && !/\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name)) {
      setPhase({ kind: "error", message: "That doesn't look like a video. Pick a clip from your gallery.", canResume: false });
      return;
    }
    if (file.size > MAX_SOURCE) {
      setPhase({ kind: "error", message: `That clip is ${fmtMB(file.size)}. The limit is 4 GB, so try a shorter take.`, canResume: false });
      return;
    }
    const duration = await readDuration(file);
    // Shrink to 360p on the phone first: a 4K clip becomes a few MB.
    let toSend: File = file;
    const ac = new AbortController();
    shrinkAc.current = ac;
    setPhase({ kind: "shrinking", fraction: 0 });
    try {
      toSend = await shrinkTo360p(file, (fraction) => setPhase({ kind: "shrinking", fraction }), ac.signal);
    } catch (e) {
      if (ac.signal.aborted) { setPhase({ kind: "idle" }); return; }
      console.warn("shrink failed", e);
      if (file.size > MAX_UNSHRUNK) {
        setPhase({ kind: "error", canResume: false, message: e instanceof ShrinkUnsupportedError
          ? "This browser can't shrink videos. Open the site in Chrome on your phone, or export the clip at 360p first."
          : "Couldn't shrink this clip. 😕 Try exporting it at 1080p or lower from the Mimo app, then upload again." });
        return;
      }
      // small enough to send as-is
    } finally {
      shrinkAc.current = null;
    }
    // Smoothed upload speed, measured in the progress callback (not during render).
    let lastAt = Date.now();
    let lastLoaded = 0;
    let speed = 0;
    const onProgress = (p: UploadProgress) => {
      const t = Date.now();
      if (t - lastAt >= 500) {
        const inst = Math.max(0, p.loaded - lastLoaded) / ((t - lastAt) / 1000);
        speed = speed ? speed * 0.7 + inst * 0.3 : inst;
        lastAt = t;
        lastLoaded = p.loaded;
      }
      setPhase((ph) => (ph.kind === "uploading" ? { ...ph, p, speed } : ph));
    };
    job.current = { up: new ResumableUpload(toSend, questId, onProgress), duration, original: file.name };
    void go();
  }

  const pct = phase.kind === "uploading" ? Math.floor((phase.p.loaded / Math.max(1, phase.p.total)) * 100) : 0;
  const speed = phase.kind === "uploading" ? phase.speed : 0;

  return (
    <div className="uploader" data-phase={phase.kind}>
      <input ref={input} type="file" accept="video/*" hidden onChange={onPick} aria-label={`Upload a clip for ${questName}`} />

      {phase.kind === "idle" && (
        hasUploads ? (
          <button className="link-btn" onClick={() => input.current?.click()}>+ Upload another take</button>
        ) : (
          <button className="btn btn-primary btn-block" onClick={() => input.current?.click()}>
            🎥 Upload your clip
          </button>
        )
      )}

      {phase.kind === "shrinking" && (
        <div className="up-live" aria-live="polite">
          <div className="up-row">
            <strong>Shrinking to 360p… {Math.floor(phase.fraction * 100)}% 🪄</strong>
          </div>
          <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(phase.fraction * 100)} aria-label="Shrinking progress">
            <div className="bar-fill bar-fill-teal" style={{ width: `${Math.floor(phase.fraction * 100)}%` }} />
          </div>
          <div className="up-row up-small">
            <span>Making it phone-sized · keep this tab open</span>
            <button className="link-btn" onClick={() => shrinkAc.current?.abort()}>Cancel</button>
          </div>
        </div>
      )}

      {phase.kind === "uploading" && (
        <div className="up-live" aria-live="polite">
          <div className="up-row">
            <strong>{phase.p.status === "reconnecting" ? "Reconnecting… 🔌" : phase.p.status === "finishing" ? "Wrapping up… 🎀" : `Uploading ${pct}%`}</strong>
            <span>{fmtMB(phase.p.loaded)} / {fmtMB(phase.p.total)}</span>
          </div>
          <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Upload progress">
            <div className="bar-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="up-row up-small">
            <span>{speed > 0 ? `${fmtMB(speed)}/s` : "Starting…"} · keep this tab open</span>
            <button className="link-btn" onClick={() => job.current?.ac?.abort()}>Pause</button>
          </div>
        </div>
      )}

      {phase.kind === "error" && (
        <div className="up-error" role="alert">
          <p>{phase.message}</p>
          <div className="up-actions">
            {phase.canResume && <button className="btn btn-primary" onClick={() => void go()}>↻ Retry</button>}
            <button className="btn btn-soft" onClick={() => { job.current?.ac?.abort(); job.current = null; setPhase({ kind: "idle" }); input.current?.click(); }}>
              Pick another clip
            </button>
          </div>
        </div>
      )}

      {phase.kind === "done" && (
        <div className="up-done" role="status">
          <p>🎉 <strong>{phase.name}</strong> is in! {boss ? "BOSS DEFEATED! 🏆" : "Nice one."}</p>
          <button className="link-btn" onClick={() => { setPhase({ kind: "idle" }); input.current?.click(); }}>Upload another take</button>
        </div>
      )}
    </div>
  );
}
