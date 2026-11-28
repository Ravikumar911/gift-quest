import { site } from "@/config/site";
import { PasscodeForm } from "./PasscodeForm";

export function Gate() {
  return (
    <main className="gate">
      <div className="gate-card">
        <div className="gate-sticker" aria-hidden>📷</div>
        <h1>{site.title}</h1>
        <p className="gate-sub">{site.tagline}</p>
        <PasscodeForm />
      </div>
    </main>
  );
}
