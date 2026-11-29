"use client";

/**
 * Shrinks a clip to 360p H.264 MP4 with AAC or Opus sound on the phone, using WebCodecs (via
 * mediabunny), before it is uploaded. A 4K Pocket 4P clip becomes a few MB, so
 * the free Blob storage lasts the whole challenge.
 */

export const SHORT_SIDE = 360;
const VIDEO_BITRATE = 900_000; // plenty for 360p practice clips
const AUDIO_BITRATE = 96_000;

export class ShrinkUnsupportedError extends Error {}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

export async function shrinkTo360p(
  file: File,
  onProgress: (fraction: number) => void,
  signal: AbortSignal,
): Promise<File> {
  if (typeof VideoEncoder === "undefined") throw new ShrinkUnsupportedError("No WebCodecs");
  const mb = await import("mediabunny");
  if (!(await mb.canEncodeVideo("avc"))) throw new ShrinkUnsupportedError("No H.264 encoder");

  // Keep the voice: AAC when the browser can encode it, otherwise Opus (also fine in MP4).
  const audioCodec = await mb.getFirstEncodableAudioCodec(["aac", "opus"]);
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  const output = new mb.Output({
    format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }),
    target: new mb.BufferTarget(),
  });
  const conversion = await mb.Conversion.init({
    input,
    output,
    video: (track) => {
      const w = track.displayWidth;
      const h = track.displayHeight;
      const scale = Math.min(1, SHORT_SIDE / Math.min(w, h));
      return {
        width: even(w * scale),
        height: even(h * scale),
        fit: "contain",
        codec: "avc",
        frameRate: 30,
        quality: new mb.Quality({ bitrate: VIDEO_BITRATE }),
        forceTranscode: true,
      };
    },
    audio: audioCodec ? { codec: audioCodec, quality: new mb.Quality({ bitrate: AUDIO_BITRATE }) } : { discard: true },
  });
  // Never upload a silent copy of a clip that has sound: fall back to sending the original.
  const lostAudio = conversion.discardedTracks.some((t) => t.track.type === "audio");
  if (!conversion.isValid || lostAudio) {
    throw new ShrinkUnsupportedError(conversion.discardedTracks.map((t) => `${t.track.type}: ${t.reason}`).join(", ") || "Can't convert");
  }
  const onAbort = () => void conversion.cancel();
  signal.addEventListener("abort", onAbort, { once: true });
  conversion.onProgress = (p) => onProgress(p);
  try {
    await conversion.execute();
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
  const buf = output.target.buffer;
  if (!buf) throw new Error("Conversion produced no data");
  const stem = file.name.replace(/\.[^.]+$/, "") || "clip";
  return new File([buf], `${stem}-360p.mp4`, { type: "video/mp4" });
}
