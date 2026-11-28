"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="gate">
      <div className="gate-card">
        <div className="gate-sticker" aria-hidden>🙈</div>
        <h1>Oops, a hiccup</h1>
        <p className="gate-sub">Something went wobbly. Your clips are safe. Give it another go?</p>
        <button className="btn btn-primary" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
