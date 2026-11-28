import Link from "next/link";

export default function NotFound() {
  return (
    <main className="gate">
      <div className="gate-card">
        <div className="gate-sticker" aria-hidden>🧭</div>
        <h1>Lost the trail</h1>
        <p className="gate-sub">This page wandered off. Your quests are safe at home.</p>
        <Link href="/" className="btn btn-primary">Back to my quests</Link>
      </div>
    </main>
  );
}
