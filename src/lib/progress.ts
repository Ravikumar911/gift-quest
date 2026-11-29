import "server-only";
import { site } from "@/config/site";
import type { Quest, QuestId } from "./content";

export type QuestState = "locked" | "open" | "done";

export type Badge = { id: string; emoji: string; name: string; earned: boolean };

export type Progress = {
  points: number;
  total: number;
  doneCount: number;
  state: Record<QuestId, QuestState>;
  todayId: QuestId | null;
  nextLocked: Quest | null;
  badges: Badge[];
  rewardUnlocked: boolean;
  /** The warm-up card stays on the home screen until the first quest's day ends. */
  warmupOpen: boolean;
};

/** Everything the scoreboard needs, from the quest ids that have an upload. */
export function computeProgress(doneIds: ReadonlySet<string>, now: Date, unlockAll = false): Progress {
  const state = {} as Record<QuestId, QuestState>;
  for (const q of site.quests) state[q.id] = doneIds.has(q.id) ? "done" : site.isOpen(q, now, unlockAll) ? "open" : "locked";
  const done = site.quests.filter((q) => state[q.id] === "done");
  const today = site.today(now);
  return {
    points: done.reduce((s, q) => s + q.points, 0),
    total: site.totalPoints,
    doneCount: done.length,
    state,
    todayId: site.quests.find((q) => q.date === today)?.id ?? null,
    nextLocked: site.quests.find((q) => state[q.id] === "locked") ?? null,
    badges: [
      ...site.quests.map((q) => ({ id: q.id, emoji: q.emoji, name: q.name, earned: state[q.id] === "done" })),
      ...site.milestones.map((m) => ({ id: m.id, emoji: m.emoji, name: m.name, earned: m.quests.every((id) => state[id] === "done") })),
    ],
    rewardUnlocked: state[site.finalQuest.id] === "done",
    warmupOpen: today <= site.quests[0].date,
  };
}

/** The Academy as plain data for client components: titles and counts, no lesson text. */
export function academySummary() {
  return site.academy.levels.map((lv) => ({
    id: lv.id, emoji: lv.emoji, name: lv.name, tagline: lv.tagline,
    lessons: lv.lessons.map((l) => ({ slug: l.slug, emoji: l.emoji, title: l.title, steps: l.steps.length, quiz: l.quiz.length })),
  }));
}
