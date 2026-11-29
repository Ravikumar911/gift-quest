import "server-only";

/**
 * The current time. `MQ_DEV_NOW` (an ISO timestamp) fakes the clock for local
 * runs and screenshots. It is ignored on Vercel.
 */
export function now(): Date {
  const fake = process.env.MQ_DEV_NOW;
  if (fake && process.env.VERCEL !== "1") {
    const d = new Date(fake);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

/**
 * Test mode: `MQ_UNLOCK_ALL_UNTIL` (ISO time) opens every quest until that
 * moment, then switches itself off. Used to check uploads before the start date.
 */
export function unlockAll(at: Date = now()): boolean {
  const until = process.env.MQ_UNLOCK_ALL_UNTIL;
  if (!until) return false;
  const t = new Date(until).getTime();
  return Number.isFinite(t) && at.getTime() < t;
}
