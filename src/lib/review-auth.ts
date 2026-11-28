import "server-only";
import { NextResponse } from "next/server";
import { env } from "./env";
import { safeEqual } from "./session";

/** Returns a 401 response unless the request carries `Authorization: Bearer $MQ_REVIEW_TOKEN`. */
export function requireReviewer(request: Request): NextResponse | null {
  const m = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "");
  if (m && safeEqual(m[1].trim(), env.reviewToken())) return null;
  return NextResponse.json(
    { error: "unauthorized" },
    { status: 401, headers: { "www-authenticate": 'Bearer realm="gift-quest-review"' } },
  );
}
