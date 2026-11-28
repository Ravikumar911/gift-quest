import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Checklist } from "@/components/Checklist";
import { Gate } from "@/components/Gate";
import { Quiz } from "@/components/Quiz";
import { VideoCard } from "@/components/VideoCard";
import { site } from "@/config/site";
import { lessonKey, tickId } from "@/lib/academy";
import { isAuthed } from "@/lib/session";

export const metadata: Metadata = { title: "Lesson" };

export function generateStaticParams() {
  return site.academy.lessons.map((l) => ({ slug: l.slug }));
}

export default function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="loading" aria-label="Loading">📷</div>}>
      <Guarded params={params} />
    </Suspense>
  );
}

async function Guarded({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const l = site.lesson(slug);
  if (!l) notFound();
  if (!(await isAuthed())) return <Gate />;
  const { level } = l;
  const next = site.academy.lessons[l.n];
  return (
    <main className="home quest-page">
      <header className="hero">
        <Link href="/learn" className="back-link">← Academy</Link>
        <p className="quest-meta"><span>{level.emoji} {level.name} · lesson {l.n} of {site.academy.lessons.length}</span></p>
        <h1>{l.emoji} {l.title}</h1>
        <p className="hero-sub">{l.why}</p>
      </header>
      <section className="lesson">
        <Checklist
          title="Learn it"
          doneText="Lesson done! ✅"
          items={[
            ...l.steps.map((s, k) => ({ id: tickId(l.slug, k), label: s })),
            { id: tickId(l.slug, "try"), label: "🎯 Try it", how: l.tryIt },
          ]}
        />
        {l.video && <div className="videos"><VideoCard v={l.video} /></div>}
      </section>
      <section className="lesson">
        <h2>🧠 Quick check</h2>
        <Quiz questId={lessonKey(l.slug)} questions={l.quiz} rank={site.quizRank} />
      </section>
      {next ? (
        <Link className="next-quest" href={`/learn/${next.slug}`}>
          <span>Next lesson</span>
          <strong>{next.emoji} {next.title} →</strong>
        </Link>
      ) : (
        <Link className="next-quest" href="/learn">
          <span>You finished the course!</span>
          <strong>🏆 Back to the Academy →</strong>
        </Link>
      )}
    </main>
  );
}
