import { logout } from "@/app/actions";
import { now, unlockAll } from "@/lib/clock";
import { site } from "@/config/site";
import type { Quest } from "@/lib/content";
import { academySummary, computeProgress } from "@/lib/progress";
import Link from "next/link";
import { latestFeedback, listSubmissions, type Feedback, type Submission } from "@/lib/storage";
import { CoachPanel } from "./CoachPanel";
import { LearnStats } from "./LearnStats";
import { Scoreboard } from "./Scoreboard";
import { Uploader } from "./Uploader";

const fmtSize = (b: number) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1024 ** 2))} MB`);

/** Friendly, never blocking: does the clip length match the brief? */
function LengthHint({ q, sec }: { q: Quest; sec: number | null }) {
  if (!q.length || sec == null) return null;
  const { min = 0, max = Infinity } = q.length;
  const range = `${min}–${max}s`;
  if (sec < min) return <span className="hint hint-off">a little short for {range}</span>;
  if (sec > max + 0.5) return <span className="hint hint-off">a touch long for {range}, still counts!</span>;
  return <span className="hint hint-on">right in the {range} sweet spot ✨</span>;
}

export async function Home() {
  const t = now();
  let subs: Submission[] = [];
  let feedback = new Map<string, Feedback>();
  let storageError = false;
  try {
    [subs, feedback] = await Promise.all([listSubmissions(), latestFeedback()]);
  } catch (e) {
    console.error("listSubmissions failed", e);
    storageError = true;
  }
  const p = computeProgress(new Set(subs.map((s) => s.questId)), t, unlockAll(t));
  return (
    <main className="home">
      <header className="hero">
        <p className="hello">{site.greeting}</p>
        <h1>{site.heading}</h1>
        <div className="hero-links">
          {p.todayId && p.state[p.todayId] !== "done" && (
            <a className="btn btn-primary btn-small" href={`#${p.todayId}`}>Today&apos;s quest ↓</a>
          )}
          <Link className="guide-link" href="/learn">🎓 Academy</Link>
        </div>
      </header>
      <LearnStats
        warmupOpen={p.warmupOpen}
        warmup={{ title: site.warmup.title, doneShort: site.warmup.doneShort, stepIds: site.warmup.steps.map((w) => w.id) }}
        academy={{ name: site.academy.name, levels: academySummary() }}
        quiz={{ rank: site.quizRank, questIds: site.quests.map((q) => q.id), total: site.quizStarsTotal }}
      />
      <Scoreboard p={p} />
      {storageError && <p className="banner" role="alert">Video storage isn&apos;t reachable right now, so uploads may not show. Try again in a bit.</p>}
      <ol className="quests">
        {site.quests.map((q) => {
          const st = p.state[q.id];
          const mine = subs.filter((s) => s.questId === q.id);
          const today = p.todayId === q.id;
          return (
            <li key={q.id} id={q.id} className={`quest is-${st} ${q.boss ? "is-boss" : ""} ${today ? "is-today" : ""}`}>
              <div className="quest-emoji" aria-hidden>{st === "locked" ? "🔒" : q.emoji}</div>
              <div className="quest-body">
                <p className="quest-meta">
                  <span>Q{q.n} · {q.unlockLabel}</span>
                  {today && <span className="today-tag">TODAY</span>}
                  {q.boss && <span className="boss-tag">BOSS</span>}
                  <span className="pts">{st === "done" ? `+${q.points}` : q.points} pts</span>
                </p>
                <h2>{q.name}{st === "done" && <span className="done-stamp" aria-label="done"> ✓</span>}</h2>
                <p className="quest-brief">{q.brief}</p>
                <Link className="howto" href={`/quest/${q.id}`}>📚 Learn, quiz &amp; shoot →</Link>
                {st === "locked" && <p className="locked-note">Unlocks {q.unlockLabel} · get your shot ideas ready 💭</p>}
                {mine.length > 0 && (
                  <ul className="uploads">
                    {mine.map((s) => (
                      <li key={s.id}>
                        <span aria-hidden>🎞️</span>
                        <span className="up-name">{s.filename ?? "clip"}</span>
                        <span className="up-meta">{fmtSize(s.size)}{s.durationSec ? ` · ${Math.round(s.durationSec)}s` : ""}</span>
                        <LengthHint q={q} sec={s.durationSec} />
                      </li>
                    ))}
                  </ul>
                )}
                <CoachPanel feedback={feedback.get(q.id)} done={st === "done"} />
                {st !== "locked" && <Uploader questId={q.id} questName={q.name} boss={q.boss} hasUploads={mine.length > 0} />}
              </div>
            </li>
          );
        })}
      </ol>
      <form action={logout} className="logout">
        <button type="submit" className="btn btn-ghost">Sign out</button>
      </form>
    </main>
  );
}
