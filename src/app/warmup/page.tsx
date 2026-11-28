import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Checklist } from "@/components/Checklist";
import { Gate } from "@/components/Gate";
import { VideoCard } from "@/components/VideoCard";
import { isAuthed } from "@/lib/session";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Warm-up" };

export default function WarmupPage() {
  return (
    <Suspense fallback={<div className="loading" aria-label="Loading">📷</div>}>
      <Guarded />
    </Suspense>
  );
}

async function Guarded() {
  if (!(await isAuthed())) return <Gate />;
  const first = site.quests[0];
  return (
    <main className="home quest-page">
      <header className="hero">
        <Link href="/" className="back-link">← My quests</Link>
        <h1>🔋 {site.warmup.title}</h1>
        <p className="hero-sub">{site.warmup.intro}</p>
      </header>
      <section className="lesson">
        <Checklist title="Get the kit ready" doneText={site.warmup.doneText} items={site.warmup.steps} />
        <div className="videos">
          {first.lesson.videos.map((v) => <VideoCard key={`${v.id}-${v.start ?? 0}`} v={v} />)}
        </div>
      </section>
      <Link className="next-quest" href={`/quest/${first.id}`}>
        <span>Then</span>
        <strong>{first.emoji} Read ahead: {first.name} →</strong>
      </Link>
    </main>
  );
}
