"use client";

import Link from "next/link";
import type { LevelSummary } from "@/lib/academy";
import { quizStars, useLearn } from "@/lib/learn-progress";
import { AcademyProgress } from "./AcademyMap";

export type LearnStatsProps = {
  warmupOpen: boolean;
  warmup: { title: string; doneShort: string; stepIds: string[] };
  academy: { name: string; levels: LevelSummary[] };
  quiz: { rank: string; questIds: string[]; total: number };
};

/** Home-screen strip: the warm-up and quiz stars. */
export function LearnStats({ warmupOpen, warmup, academy, quiz }: LearnStatsProps) {
  const s = useLearn();
  const warm = warmup.stepIds.filter((id) => s.ticked[id]).length;
  const stars = quizStars(s, quiz.questIds);
  const warmDone = warm === warmup.stepIds.length;
  return (
    <div className="learn-strip">
      {warmupOpen || !warmDone ? (
        <Link href="/warmup" className={`warmup-card ${warmDone ? "is-done" : ""}`}>
          <span className="warmup-emoji" aria-hidden>{warmDone ? "🎒" : "🔋"}</span>
          <span className="warmup-text">
            <strong>{warmDone ? "Ready to roll!" : warmup.title}</strong>
            <span>{warmDone ? warmup.doneShort : `Get your kit ready · ${warm}/${warmup.stepIds.length} done`}</span>
          </span>
          <span className="warmup-go" aria-hidden>→</span>
        </Link>
      ) : null}
      <AcademyProgress name={academy.name} levels={academy.levels} />
      <p className="stars-chip">⭐ {stars}/{quiz.total} {quiz.rank} stars <span>from the quizzes</span></p>
    </div>
  );
}
