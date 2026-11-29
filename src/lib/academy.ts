/** Academy progress rules, shared by server pages and client components. */
export type LessonSummary = { slug: string; emoji: string; title: string; steps: number; quiz: number };
export type LevelSummary = { id: string; emoji: string; name: string; tagline: string; lessons: LessonSummary[] };

export const lessonKey = (slug: string) => `academy-${slug}`;
export const tickId = (slug: string, i: number | "try") => `academy-${slug}-${i}`;

/** A lesson counts as done when every step and the try-it are ticked, or the quiz is aced. */
export function lessonDone(l: LessonSummary, s: { ticked: Record<string, true>; quiz: Record<string, number> }): boolean {
  const ids = [...Array.from({ length: l.steps }, (_, i) => tickId(l.slug, i)), tickId(l.slug, "try")];
  return ids.every((id) => s.ticked[id]) || (s.quiz[lessonKey(l.slug)] ?? 0) >= l.quiz;
}
