"use client";

import Link from "next/link";
import { lessonDone, type LevelSummary } from "@/lib/academy";
import { useLearn } from "@/lib/learn-progress";

/** The course map: four levels, each lesson a tile that turns teal when done. */
export function AcademyMap({ levels }: { levels: LevelSummary[] }) {
  const s = useLearn();
  return (
    <div className="levels">
      {levels.map((lv, li) => {
        const lessons = lv.lessons;
        const done = lessons.filter((l) => lessonDone(l, s)).length;
        const complete = done === lessons.length;
        return (
          <section key={lv.id} className={`level ${complete ? "is-complete" : ""}`} aria-labelledby={`lv-${lv.id}`}>
            <div className="level-head">
              <span className="level-badge" aria-hidden>{lv.emoji}</span>
              <div>
                <h2 id={`lv-${lv.id}`}>Level {li + 1} · {lv.name}</h2>
                <p>{lv.tagline}</p>
              </div>
              <span className={complete ? "pill pill-done" : "pill"}>{done}/{lessons.length}</span>
            </div>
            <ol className="lesson-tiles">
              {lessons.map((l) => {
                const d = lessonDone(l, s);
                return (
                  <li key={l.slug}>
                    <Link href={`/learn/${l.slug}`} className={`lesson-tile ${d ? "is-done" : ""}`}>
                      <span className="tile-emoji" aria-hidden>{d ? "✅" : l.emoji}</span>
                      <span className="tile-title">{l.title}</span>
                      <span className="tile-go" aria-hidden>→</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** "Starter 2/4" style summary for the home screen. */
export function AcademyProgress({ name, levels }: { name: string; levels: LevelSummary[] }) {
  const s = useLearn();
  const lessons = levels.flatMap((lv) => lv.lessons);
  const total = lessons.filter((l) => lessonDone(l, s)).length;
  const current = levels.find((lv) => lv.lessons.some((l) => !lessonDone(l, s)));
  return (
    <Link href="/learn" className="academy-card">
      <span className="warmup-emoji" aria-hidden>{current ? current.emoji : "🏆"}</span>
      <span className="warmup-text">
        <strong>{name}</strong>
        <span>{current ? `Level: ${current.name} · ${total}/${lessons.length} lessons` : `All ${lessons.length} lessons done!`}</span>
      </span>
      <span className="warmup-go" aria-hidden>→</span>
    </Link>
  );
}
