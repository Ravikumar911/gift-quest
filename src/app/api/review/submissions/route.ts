import { NextResponse, type NextRequest } from "next/server";
import { site } from "@/config/site";
import { requireReviewer } from "@/lib/review-auth";
import { deleteSubmission, listSubmissions, presignedDownload } from "@/lib/storage";

const DOWNLOAD_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * GET /api/review/submissions?since=<ISO time>
 * Uploads newer than `since` (all of them if omitted), oldest first, each with
 * a signed download URL valid for 24 hours.
 */
export async function GET(request: NextRequest) {
  const denied = requireReviewer(request);
  if (denied) return denied;
  const sinceParam = request.nextUrl.searchParams.get("since");
  const since = sinceParam ? new Date(sinceParam) : new Date(0);
  if (Number.isNaN(since.getTime())) {
    return NextResponse.json({ error: "`since` must be an ISO 8601 time, e.g. 2026-12-01T00:00:00Z" }, { status: 400 });
  }
  const subs = (await listSubmissions()).filter((s) => new Date(s.uploadedAt) > since);
  const submissions = await Promise.all(
    subs.map(async (s) => {
      const q = site.quest(s.questId)!;
      const download = await presignedDownload(s.pathname, DOWNLOAD_TTL_MS);
      return {
        id: s.id,
        questId: s.questId,
        questName: q.name,
        questBrief: q.brief,
        boss: q.boss,
        filename: s.filename,
        sizeBytes: s.size,
        durationSec: s.durationSec,
        uploadedAt: s.uploadedAt,
        downloadUrl: download.url,
        downloadExpiresAt: download.expiresAt,
      };
    }),
  );
  return NextResponse.json(
    { submissions, nextSince: subs.at(-1)?.uploadedAt ?? since.toISOString() },
    { headers: { "cache-control": "no-store" } },
  );
}

/** DELETE /api/review/submissions?id=<submission id> removes the video and its records. */
export async function DELETE(request: NextRequest) {
  const denied = requireReviewer(request);
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "`id` is required" }, { status: 400 });
  const deleted = await deleteSubmission(id);
  if (!deleted.length) return NextResponse.json({ error: "no such submission" }, { status: 404 });
  return NextResponse.json({ deleted });
}
