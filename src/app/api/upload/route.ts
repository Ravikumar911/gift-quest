import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { now, unlockAll } from "@/lib/clock";
import { site } from "@/config/site";
import { isAuthed } from "@/lib/session";
import { MAX_VIDEO_BYTES, recordSubmission } from "@/lib/storage";
import { isUploadPath } from "@/lib/upload-path";

class Denied extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/**
 * Token route for direct-from-phone uploads. Issues a short client token only
 * for a signed-in session, an unlocked quest and a path under videos/<quest>/.
 * Also receives Blob's signed `blob.upload-completed` webhook.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!(await isAuthed())) throw new Denied(401, "Please sign in again.");
        const { questId } = JSON.parse(clientPayload ?? "{}") as { questId?: string };
        const quest = questId ? site.quest(questId) : undefined;
        if (!quest) throw new Denied(400, "Unknown quest.");
        if (!site.isOpen(quest, now(), unlockAll())) throw new Denied(403, "This quest is still locked.");
        if (!isUploadPath(quest.id, pathname)) throw new Denied(400, "Bad upload path.");
        return {
          allowedContentTypes: ["video/*"],
          maximumSizeInBytes: MAX_VIDEO_BYTES,
          addRandomSuffix: false,
          // long enough for a 4 GB upload on slow mobile data
          validUntil: Date.now() + 12 * 60 * 60 * 1000,
          tokenPayload: JSON.stringify({ questId: quest.id }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const { questId } = JSON.parse(tokenPayload ?? "{}") as { questId?: string };
        const quest = questId ? site.quest(questId) : undefined;
        if (quest) await recordSubmission(quest.id, blob.pathname, {}, "webhook");
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    const status = e instanceof Denied ? e.status : 400;
    return NextResponse.json({ error: (e as Error).message }, { status });
  }
}
