"use server";

import { redirect } from "next/navigation";
import { checkPasscode, endSession, startSession } from "@/lib/session";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const code = String(form.get("passcode") ?? "");
  if (!checkPasscode(code)) {
    // A small pause makes guessing slow.
    await new Promise((r) => setTimeout(r, 700));
    return { error: "Hmm, that's not the magic word. Try again? ✨" };
  }
  await startSession();
  redirect("/");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/");
}
