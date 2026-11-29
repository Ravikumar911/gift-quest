import "server-only";
import { del, get, head, issueSignedToken, list, presignUrl, put } from "@vercel/blob";
import { site } from "@/config/site";
import type { QuestId } from "./content";
import { isUploadPath } from "./upload-path";

/**
 * Largest file the store accepts. Clips are shrunk to 360p on the phone
 * (a few MB); this only matters when a browser can't shrink and sends the
 * original. Keeps the free 1 GB Blob storage safe.
 */
export const MAX_VIDEO_BYTES = 300 * 1024 ** 2;
const ACCESS = "private" as const;

export type Submission = {
  /** Video basename without extension; stable across both writers. */
  id: string;
  questId: QuestId;
  pathname: string;
  size: number;
  contentType: string;
  filename: string | null;
  durationSec: number | null;
  uploadedAt: string;
};

export function submissionId(pathname: string): string {
  const base = pathname.split("/").pop() ?? pathname;
  return base.replace(/\.[^.]+$/, "");
}

/**
 * Writes the record for an uploaded video. Each writer (browser, webhook)
 * gets its own file, so they never overwrite each other; readers merge them.
 */
export async function recordSubmission(
  questId: QuestId,
  pathname: string,
  extra: { filename?: string | null; durationSec?: number | null },
  via: "client" | "webhook",
): Promise<Submission> {
  if (!isUploadPath(questId, pathname)) throw new Error("pathname does not belong to quest");
  const meta = await head(pathname); // throws if the video is not really there
  const rec: Submission = {
    id: submissionId(pathname),
    questId,
    pathname,
    size: meta.size,
    contentType: meta.contentType,
    filename: extra.filename ?? null,
    durationSec: extra.durationSec ?? null,
    uploadedAt: meta.uploadedAt.toISOString(),
  };
  await put(`submissions/${questId}/${rec.id}--${via}.json`, JSON.stringify(rec), {
    access: ACCESS,
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return rec;
}

async function listAll(prefix: string) {
  const out: Awaited<ReturnType<typeof list>>["blobs"] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

export async function readJson<T>(url: string): Promise<T | null> {
  const r = await get(url, { access: ACCESS, useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return (await new Response(r.stream).json()) as T;
}

/** All submissions, oldest first. */
export async function listSubmissions(): Promise<Submission[]> {
  const blobs = await listAll("submissions/");
  const recs = await Promise.all(blobs.map((b) => readJson<Submission>(b.url)));
  const byId = new Map<string, Submission>();
  for (const r of recs) {
    if (!r || !site.quest(r.questId)) continue;
    const prev = byId.get(r.id);
    // merge: keep any field one writer knows and the other doesn't
    byId.set(r.id, prev ? {
      ...prev, ...r,
      filename: prev.filename ?? r.filename,
      durationSec: prev.durationSec ?? r.durationSec,
    } : r);
  }
  return [...byId.values()].sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
}

/** A time-limited GET URL for a private blob, straight from the Blob CDN. */
export async function presignedDownload(pathname: string, ttlMs: number): Promise<{ url: string; expiresAt: string }> {
  const validUntil = Date.now() + ttlMs;
  const token = await issueSignedToken({ pathname, operations: ["get"], validUntil });
  const { presignedUrl } = await presignUrl(token, { operation: "get", pathname, access: ACCESS, validUntil });
  return { url: devRewrite(presignedUrl), expiresAt: new Date(validUntil).toISOString() };
}

/** Local proof runs only: point CDN URLs at the stand-in Blob API (scripts/fake-blob.mjs). */
function devRewrite(url: string): string {
  const fake = process.env.VERCEL_BLOB_API_URL;
  if (!fake || process.env.VERCEL === "1") return url;
  const u = new URL(url);
  return `${fake}${u.pathname}${u.search}`;
}

export type Feedback = {
  id: string;
  questId: QuestId;
  stars: 1 | 2 | 3 | 4 | 5;
  text: string;
  submissionId: string | null;
  /** "coach" for a person, "bot" for the automatic review. */
  by: "coach" | "bot";
  createdAt: string;
};

/** Saves coach feedback as a new append-only record; the newest per quest is shown. */
export async function saveFeedback(f: Omit<Feedback, "id" | "createdAt">): Promise<Feedback> {
  const createdAt = new Date().toISOString();
  const id = `${createdAt.replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
  const rec: Feedback = { id, createdAt, ...f };
  await put(`feedback/${f.questId}/${id}.json`, JSON.stringify(rec), {
    access: ACCESS,
    contentType: "application/json",
    addRandomSuffix: false,
  });
  return rec;
}

/** Latest feedback per quest. */
export async function latestFeedback(): Promise<Map<QuestId, Feedback>> {
  const blobs = await listAll("feedback/");
  const recs = await Promise.all(blobs.map((b) => readJson<Feedback>(b.url)));
  const out = new Map<QuestId, Feedback>();
  for (const r of recs) {
    if (!r || !site.quest(r.questId)) continue;
    r.by ??= "coach";
    const prev = out.get(r.questId);
    if (!prev || r.createdAt > prev.createdAt) out.set(r.questId, r);
  }
  return out;
}

/** Removes one upload: the video and its records. Returns what was deleted. */
export async function deleteSubmission(id: string): Promise<string[]> {
  const records = (await listAll("submissions/")).filter((b) => submissionId(b.pathname.split("--")[0]) === id);
  const recs = await Promise.all(records.map((b) => readJson<Submission>(b.url)));
  const videos = [...new Set(recs.filter((r): r is Submission => !!r).map((r) => r.pathname))];
  const paths = [...videos, ...records.map((b) => b.pathname)];
  if (paths.length) await del(paths);
  return paths;
}

/** Removes every feedback record for a quest. */
export async function deleteFeedback(questId: QuestId): Promise<string[]> {
  const paths = (await listAll(`feedback/${questId}/`)).map((b) => b.pathname);
  if (paths.length) await del(paths);
  return paths;
}
