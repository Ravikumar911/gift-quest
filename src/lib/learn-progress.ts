"use client";

import { useSyncExternalStore } from "react";

/**
 * Learning progress on this phone: ticked steps and best quiz scores.
 * Stored in localStorage; quest points and uploads live on the server.
 */
export type LearnState = { ticked: Record<string, true>; quiz: Record<string, number> };

const KEY = "gq-learn-v1";
const EMPTY: LearnState = { ticked: {}, quiz: {} };
const listeners = new Set<() => void>();
let cache: LearnState | null = null;

function read(): LearnState {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<LearnState>) : {};
    cache = { ticked: parsed.ticked ?? {}, quiz: parsed.quiz ?? {} };
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: LearnState) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep it in memory */ }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

export function useLearn(): LearnState {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleStep(id: string) {
  const s = read();
  const ticked = { ...s.ticked };
  if (ticked[id]) delete ticked[id]; else ticked[id] = true;
  write({ ...s, ticked });
}

/** Keeps the best score per quiz. */
export function saveQuiz(questId: string, correct: number) {
  const s = read();
  if ((s.quiz[questId] ?? 0) >= correct) return;
  write({ ...s, quiz: { ...s.quiz, [questId]: correct } });
}

/** Stars from the quest quizzes (Academy quizzes count towards lessons instead). */
export const quizStars = (s: LearnState, questIds: readonly string[]) =>
  questIds.reduce((sum, id) => sum + (s.quiz[id] ?? 0), 0);
