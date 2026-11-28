"use client";

/** Confetti burst; bigger for boss quests. Skipped for reduced motion. */
export async function celebrate(boss: boolean) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const confetti = (await import("canvas-confetti")).default;
  const colors = ["#f6a723", "#e4572e", "#17736c", "#ffd166", "#ff8fab"];
  const burst = (x: number, n: number) =>
    confetti({ particleCount: n, spread: 75, startVelocity: 45, origin: { x, y: 0.7 }, colors, disableForReducedMotion: true });
  burst(0.5, boss ? 160 : 90);
  if (boss) {
    setTimeout(() => burst(0.15, 90), 250);
    setTimeout(() => burst(0.85, 90), 450);
  }
}
