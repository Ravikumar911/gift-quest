"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/actions";

export function PasscodeForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="gate-form">
      <label htmlFor="passcode">Secret passcode</label>
      <input
        id="passcode"
        name="passcode"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        placeholder="••••••"
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? "gate-error" : undefined}
      />
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Checking…" : "Let's go!"}
      </button>
      {state.error && (
        <p id="gate-error" className="gate-error" role="alert">{state.error}</p>
      )}
    </form>
  );
}
