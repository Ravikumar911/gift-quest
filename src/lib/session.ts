import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { env } from "./env";

export const COOKIE_NAME = "gq_session";
const MAX_AGE_S = 60 * 24 * 60 * 60; // 60 days

function sha256(s: string): Buffer {
  return createHash("sha256").update(s).digest();
}

/** Constant-time string compare (hashing first equalises lengths). */
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b));
}

function mac(payload: string): string {
  // Binding the passcode hash means rotating MQ_PASSCODE signs everyone out.
  const pc = sha256(env.passcode()).toString("base64url").slice(0, 16);
  return createHmac("sha256", env.cookieSecret()).update(`mq1.${pc}.${payload}`).digest("base64url");
}

export function signSession(nowMs = Date.now()): string {
  const payload = `${nowMs}.${nowMs + MAX_AGE_S * 1000}`;
  return `${payload}.${mac(payload)}`;
}

export function verifySession(value: string | undefined, nowMs = Date.now()): boolean {
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  const [iat, exp, sig] = parts;
  if (!/^\d+$/.test(iat) || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < nowMs) return false;
  return safeEqual(sig, mac(`${iat}.${exp}`));
}

export function checkPasscode(input: string): boolean {
  return safeEqual(input.trim(), env.passcode());
}

export async function isAuthed(): Promise<boolean> {
  const jar = await cookies();
  await connection(); // the expiry check reads the clock, so render per request
  return verifySession(jar.get(COOKIE_NAME)?.value);
}

export async function startSession(): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_NAME, signSession(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}
