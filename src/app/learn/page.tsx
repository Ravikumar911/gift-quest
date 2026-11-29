import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AcademyMap } from "@/components/AcademyMap";
import { Gate } from "@/components/Gate";
import { VideoCard } from "@/components/VideoCard";
import { site } from "@/config/site";
import { academySummary } from "@/lib/progress";
import { isAuthed } from "@/lib/session";

export const metadata: Metadata = { title: "Academy" };

export default function LearnPage() {
  return (
    <Suspense fallback={<div className="loading" aria-label="Loading">📷</div>}>
      <Guarded />
    </Suspense>
  );
}

async function Guarded() {
  if (!(await isAuthed())) return <Gate />;
  return (
    <main className="home quest-page">
      <header className="hero">
        <Link href="/" className="back-link">← My quests</Link>
        <h1>🎓 {site.academy.name}</h1>
        <p className="hero-sub">{site.academy.intro}</p>
      </header>

      <details id="cheats" className="lesson cheats">
        <summary><h2>🧭 {site.academy.cheatSheet.title}</h2><span className="cheat-hint">{site.academy.cheatSheet.hint}</span></summary>
        <dl className="cheat-grid">
          {site.academy.cheatSheet.items.map((c) => (
            <div key={c.label} className="cheat">
              <dt>{c.label}</dt>
              <dd>{c.how}</dd>
            </div>
          ))}
        </dl>
      </details>

      <AcademyMap levels={academySummary()} />

      <section id="quest-lessons" className="level" aria-labelledby="ql-h">
        <div className="level-head">
          <span className="level-badge" aria-hidden>🎯</span>
          <div>
            <h2 id="ql-h">Quest lessons</h2>
            <p>The how-to for each quest. Each quest page has its steps, videos and quiz.</p>
          </div>
        </div>
        <ol className="lesson-tiles">
          {site.quests.map((q) => (
            <li key={q.id}>
              <Link href={`/quest/${q.id}#learn`} className="lesson-tile">
                <span className="tile-emoji" aria-hidden>{q.emoji}</span>
                <span className="tile-title">Q{q.n} · {q.lesson.title} <small>({q.unlockLabel})</small></span>
                <span className="tile-go" aria-hidden>→</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="lesson" aria-labelledby="more-h">
        <h2 id="more-h">🍿 Watch more</h2>
        <div className="videos">
          {site.academy.moreVideos.map((v) => <VideoCard key={v.id} v={v} />)}
        </div>
        {site.academy.officialVideos && (
          <p className="lesson-vibe">
            <a className="guide-link" href={site.academy.officialVideos.href} target="_blank" rel="noreferrer">{site.academy.officialVideos.text} ↗</a>
          </p>
        )}
      </section>
    </main>
  );
}
