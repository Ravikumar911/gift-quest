"use client";

import { useState } from "react";
import { celebrate } from "@/lib/celebrate";
import { saveQuiz, useLearn } from "@/lib/learn-progress";
import type { Question } from "@/lib/content";

/** One question at a time, instant feedback, a star per right answer. */
export function Quiz({ questId, questions, rank }: { questId: string; questions: Question[]; rank: string }) {
  const best = useLearn().quiz[questId] ?? 0;
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const q = questions[i];

  function pick(n: number) {
    if (picked !== null) return;
    setPicked(n);
    if (n === q.answer) setScore((s) => s + 1);
  }
  function next() {
    if (i + 1 < questions.length) { setI(i + 1); setPicked(null); return; }
    setFinished(true);
    saveQuiz(questId, score);
    if (score === questions.length) void celebrate(false);
  }
  function restart() { setI(0); setPicked(null); setScore(0); setFinished(false); }

  if (finished) {
    const perfect = score === questions.length;
    return (
      <section className="quiz" aria-label={`${rank} quiz`}>
        <p className="quiz-stars" role="img" aria-label={`${score} of ${questions.length} stars`}>
          {questions.map((_, k) => <span key={k} className={k < score ? "on" : ""} aria-hidden>★</span>)}
        </p>
        <p className="quiz-result">{perfect ? `Perfect! You're a ${rank} 🏅` : `${score} of ${questions.length}. Nice! Have another go for all the stars.`}</p>
        {!perfect && <button className="btn btn-soft" onClick={restart}>Try again</button>}
      </section>
    );
  }

  return (
    <section className="quiz" aria-label={`${rank} quiz`}>
      <p className="quiz-meta">Question {i + 1} of {questions.length}{best ? ` · best so far ${best}★` : ""}</p>
      <h3 className="quiz-q">{q.q}</h3>
      <div className="quiz-options" role="group" aria-label="Answers">
        {q.options.map((o, n) => {
          const state = picked === null ? "" : n === q.answer ? "is-right" : n === picked ? "is-wrong" : "is-dim";
          return (
            <button key={o} className={`quiz-option ${state}`} onClick={() => pick(n)} aria-pressed={picked === n}>
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="quiz-why" role="status">
          <strong>{picked === q.answer ? "Yes! ⭐" : "Not quite."}</strong> {q.why}
          <button className="btn btn-primary btn-block" onClick={next}>{i + 1 < questions.length ? "Next question" : "See my stars"}</button>
        </div>
      )}
    </section>
  );
}
