import { site } from "@/config/site";
import type { Feedback } from "@/lib/storage";

export function CoachPanel({ feedback, done }: { feedback?: Feedback; done: boolean }) {
  if (!feedback) {
    return done ? <p className="coach-wait">👀 Coach is watching your clip… feedback lands here.</p> : null;
  }
  return (
    <section className="coach" aria-label="Coach feedback">
      <div className="coach-head">
        <span className="coach-title">{feedback.by === "bot" ? "🤖 Coach bot says" : "🧢 Coach says"}</span>
        <span className="stars" role="img" aria-label={`${feedback.stars} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={n <= feedback.stars ? "star on" : "star"} aria-hidden>★</span>
          ))}
        </span>
      </div>
      <p className="coach-text">{feedback.text}</p>
      <p className="coach-when">
        {site.formatTime(feedback.createdAt)}
        {feedback.by === "bot" ? " · measured automatically; your coach can add more" : ""}
      </p>
    </section>
  );
}
