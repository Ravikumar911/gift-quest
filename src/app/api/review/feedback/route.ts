import { NextResponse, type NextRequest } from "next/server";
import { site } from "@/config/site";
import { requireReviewer } from "@/lib/review-auth";
import { deleteFeedback, latestFeedback, saveFeedback, type Feedback } from "@/lib/storage";

/** POST /api/review/feedback  {questId, stars: 1-5, text, submissionId?} */
export async function POST(request: Request) {
  const denied = requireReviewer(request);
  if (denied) return denied;
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const errors: string[] = [];
  const quest = typeof b?.questId === "string" ? site.quest(b.questId) : undefined;
  if (!quest) errors.push("questId must be one of q1-unbox … q8-temple-story");
  const stars = b?.stars;
  if (typeof stars !== "number" || !Number.isInteger(stars) || stars < 1 || stars > 5) errors.push("stars must be an integer 1–5");
  const text = typeof b?.text === "string" ? b.text.trim() : "";
  if (!text) errors.push("text is required");
  if (text.length > 2000) errors.push("text must be at most 2000 characters");
  const submissionId = b?.submissionId == null ? null : String(b.submissionId).slice(0, 200);
  const by = b?.by === "bot" ? "bot" : "coach";
  if (errors.length || !quest) return NextResponse.json({ error: "invalid feedback", details: errors }, { status: 400 });
  const saved = await saveFeedback({ questId: quest.id, stars: stars as Feedback["stars"], text, submissionId, by });
  return NextResponse.json(saved, { status: 201 });
}

/** DELETE /api/review/feedback?questId=<id> removes all feedback for that quest. */
export async function DELETE(request: NextRequest) {
  const denied = requireReviewer(request);
  if (denied) return denied;
  const quest = site.quest(request.nextUrl.searchParams.get("questId") ?? "");
  if (!quest) return NextResponse.json({ error: "unknown questId" }, { status: 400 });
  return NextResponse.json({ deleted: await deleteFeedback(quest.id) });
}

/** GET /api/review/feedback lists the newest feedback per quest. */
export async function GET(request: NextRequest) {
  const denied = requireReviewer(request);
  if (denied) return denied;
  const feedback = [...(await latestFeedback()).values()];
  return NextResponse.json({ feedback }, { headers: { "cache-control": "no-store" } });
}
