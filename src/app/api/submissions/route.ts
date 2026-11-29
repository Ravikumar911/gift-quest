import { BlobNotFoundError } from "@vercel/blob";
import { NextResponse } from "next/server";
import { site } from "@/config/site";
import { isAuthed } from "@/lib/session";
import { recordSubmission } from "@/lib/storage";

/** Called by the browser right after an upload finishes. */
export async function POST(request: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const b = (await request.json().catch(() => ({}))) as {
    questId?: string; pathname?: string; filename?: string; durationSec?: number;
  };
  const quest = b.questId ? site.quest(b.questId) : undefined;
  if (!quest || typeof b.pathname !== "string") return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const durationSec = typeof b.durationSec === "number" && Number.isFinite(b.durationSec) ? Math.round(b.durationSec * 10) / 10 : null;
  const filename = typeof b.filename === "string" ? b.filename.slice(0, 200) : null;
  try {
    const rec = await recordSubmission(quest.id, b.pathname, { filename, durationSec }, "client");
    return NextResponse.json(rec);
  } catch (e) {
    if (e instanceof BlobNotFoundError) return NextResponse.json({ error: "not uploaded yet" }, { status: 404 });
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
