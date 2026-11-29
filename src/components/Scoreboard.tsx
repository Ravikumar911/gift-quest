import type { Progress } from "@/lib/progress";
import { site } from "@/config/site";

export function Scoreboard({ p }: { p: Progress }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const frac = p.points / p.total;
  return (
    <section className="score" aria-label="Scoreboard">
      <div className="ring">
        <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden>
          <circle cx="60" cy="60" r={r} className="ring-bg" />
          <circle cx="60" cy="60" r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
        </svg>
        <div className="ring-label">
          <strong>{p.points}</strong>
          <span>/ {p.total} pts</span>
        </div>
      </div>
      <div className="score-text">
        <p className="score-big">{p.doneCount} of {site.quests.length} quests done</p>
        <p className="score-sub">
          {p.rewardUnlocked
            ? "Every quest cleared. Legend! 👑"
            : p.nextLocked
              ? `Next quest unlocks ${p.nextLocked.unlockLabel}`
              : "All quests are open. Go go go!"}
        </p>
      </div>
      <ul className="badges" aria-label="Badges">
        {p.badges.map((b) => (
          <li key={b.id} className={b.earned ? "badge earned" : "badge"} title={b.name}>
            <span aria-hidden>{b.emoji}</span>
            <span className="sr-only">{b.name}: {b.earned ? "earned" : "not yet"}</span>
          </li>
        ))}
      </ul>
      {p.rewardUnlocked ? (
        <div className="reward is-unlocked" role="status">
          <span className="reward-emoji" aria-hidden>🎁</span>
          <div><strong>Reward unlocked!</strong><p>{site.reward}</p></div>
        </div>
      ) : (
        <div className="reward">
          <span className="reward-emoji" aria-hidden>🎁</span>
          <div><strong>Finish {site.finalQuest.name} to unlock</strong><p>{site.reward}</p></div>
        </div>
      )}
    </section>
  );
}
