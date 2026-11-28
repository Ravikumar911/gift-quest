import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Checklist } from "@/components/Checklist";
import { CoachPanel } from "@/components/CoachPanel";
import { Gate } from "@/components/Gate";
import { Quiz } from "@/components/Quiz";
import { Uploader } from "@/components/Uploader";
import { VideoCard } from "@/components/VideoCard";
import { now, unlockAll } from "@/lib/clock";
import { site } from "@/config/site";
import { isAuthed } from "@/lib/session";
import { latestFeedback, listSubmissions } from "@/lib/storage";

export const metadata: Metadata = { title: "Quest" };

export function generateStaticParams() {
  return site.quests.map((q) => ({ id: q.id }));
}

export default function QuestPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="loading" aria-label="Loading">📷</div>}>
      <Guarded params={params} />
    </Suspense>
  );
}

async function Guarded({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quest = site.quest(id);
  if (!quest) notFound();
  if (!(await isAuthed())) return <Gate />;
  const t = now();
  const open = site.isOpen(quest, t, unlockAll(t));
  const [subs, feedback] = await Promise.all([
    listSubmissions().catch(() => []),
    latestFeedback().catch(() => new Map()),
  ]);
  const mine = subs.filter((s) => s.questId === quest.id);
  const { lesson, n } = quest;
  const next = site.quests[n];

  return (
    <main className={`home quest-page ${quest.boss ? "is-boss" : ""}`}>
      <header className="hero">
        <Link href="/" className="back-link">← My quests</Link>
        <p className="quest-meta">
          <span>Q{n} · {quest.unlockLabel}</span>
          {quest.boss && <span className="boss-tag">BOSS</span>}
          <span className="pts">{quest.points} pts</span>
        </p>
        <h1>{quest.emoji} {quest.name}</h1>
        <p className="hero-sub"><strong>Your mission:</strong> {quest.brief}</p>
        <p className="lesson-vibe">{lesson.vibe}</p>
        <nav className="step-nav" aria-label="Quest steps">
          <a href="#learn">1 · Learn</a>
          <a href="#quiz">2 · Quiz</a>
          <a href="#try">3 · Shoot &amp; upload</a>
        </nav>
      </header>

      <section id="learn" className="lesson">
        <h2>📚 {lesson.title}</h2>
        <Checklist
          title="Tick as you go"
          doneText="All steps ticked. You're ready to shoot! 🎬"
          items={lesson.steps.map((s, k) => ({ id: `${quest.id}-s${k}`, label: s }))}
        />
        {lesson.tips && (
          <ul className="tips" aria-label="Tips">
            {lesson.tips.map((tip) => <li key={tip}>💡 {tip}</li>)}
          </ul>
        )}
        <div className="videos">
          {lesson.videos.map((v) => <VideoCard key={`${v.id}-${v.start ?? 0}`} v={v} />)}
        </div>
      </section>

      <section id="quiz" className="lesson">
        <h2>🧠 {site.quizRank} quiz</h2>
        <p className="lesson-vibe">Three quick questions. Each right answer is a star.</p>
        <Quiz questId={quest.id} questions={quest.quiz} rank={site.quizRank} />
      </section>

      <section id="try" className="lesson">
        <h2>🎥 Shoot &amp; upload</h2>
        {mine.length > 0 && (
          <ul className="uploads">
            {mine.map((s) => <li key={s.id}><span aria-hidden>🎞️</span><span className="up-name">{s.filename ?? "clip"}</span></li>)}
          </ul>
        )}
        <CoachPanel feedback={feedback.get(quest.id)} done={mine.length > 0} />
        {open ? (
          <Uploader questId={quest.id} questName={quest.name} boss={quest.boss} hasUploads={mine.length > 0} />
        ) : (
          <p className="locked-note">🔒 Uploads open {quest.unlockLabel}. Learn and quiz now, shoot when it unlocks!</p>
        )}
      </section>

      {next && (
        <Link className="next-quest" href={`/quest/${next.id}`}>
          <span>Next up</span>
          <strong>{next.emoji} {next.name} →</strong>
        </Link>
      )}
    </main>
  );
}
