import "server-only";
import { pack } from "../../examples/osmo-4p-week/pack";
import { parseSite } from "@/lib/content";

/**
 * The one file a fork edits. Settings are the personal part; the pack is what
 * to learn. Server-only, so the greeting and reward never ship in public JS.
 */
export const site = parseSite(
  {
    title: "Gift Quest",
    greeting: "Hi there 👋",
    tagline: "Eight tiny camera adventures. A surprise at the end.",
    reward: "A framed print of your favourite still 🖼️",
    timezone: "UTC",
    locale: "en-GB",
    startDate: "2026-11-30",
  },
  pack,
);
