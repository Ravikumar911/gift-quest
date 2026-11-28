# Architecture

gift-quest is a Next.js 16 app. Uploads go to a private Vercel Blob store. Everything a gift-giver changes lives in two places.

## Settings and content

```
src/config/site.ts            settings + which pack  →  export const site
examples/osmo-4p-week/pack.ts  the content pack (quests, lessons, quizzes, academy)
src/lib/content.ts             the types and parseSite()
```

`src/config/site.ts` is the only file a fork has to edit. It passes two things to `parseSite`.

- **`SiteSettings`** is the personal part: `title`, `greeting`, `tagline`, `reward`, `timezone`, `locale` and `startDate`.
- **`ContentPack`** is what to learn. Each quest carries its own `lesson` and `quiz`, and each Academy level carries its own lessons. No table is keyed by quest id, so a quest can never lose its quiz.

```ts
type QuestInput = {
  id: string;          // URL-safe; used in links, Blob paths and saved progress
  day: number;         // unlock offset from startDate: 0, 1, 2, …
  name: string; points: number; boss: boolean; emoji: string; brief: string;
  length?: { min?: number; max?: number };
  lesson: { title: string; vibe: string; steps: string[]; tips?: string[]; videos: Video[] };
  quiz: { q: string; options: string[]; answer: number; why: string }[];
};
```

`parseSite` checks the whole config once and throws one error that lists every problem. It checks the time zone and locale, the start date, unique URL-safe ids, days that never go backwards, quiz answers in range and milestone references. Pages import `site` in `generateStaticParams`, so a broken config fails `next build`.

The parsed `Site` is what the app reads. Each quest has its 1-based `n`, its calendar `date` and its `unlockLabel`. `site.quest(raw)` is the only way to turn an outside string, such as a URL or an API body, into a `QuestId`.

## Rules derived from the content

- A quest opens when the calendar date in `timezone` reaches `startDate + day`. Dates are compared as `YYYY-MM-DD` strings, so there is no offset math and daylight-saving changes don't matter.
- The reward unlocks when the last quest has an upload.
- Milestone badges are earned when every quest they list is done.
- The warm-up card stays on the home screen until the first quest's day ends.

`src/lib/progress.ts` holds these rules. It is the only module that combines content with the current time.

## Server-only content

`src/config/site.ts` imports `server-only`. Client components (`AcademyMap`, `LearnStats`, `Quiz`, `PasscodeForm`) get plain props. This keeps the greeting, the reward and the quest briefs out of the public JavaScript bundle, which anyone can download without the passcode. The gate's title and tagline are rendered on the server and are public by design.

## Storage

```
videos/<questId>/<name>-<random>.<ext>        the clip (client multipart upload)
submissions/<questId>/<videoBasename>.json     one record per clip
feedback/<questId>/<isoTime>.json              one record per review; newest wins
```

Records are only ever added, never overwritten. CDN caching can't serve a stale version, and two writers can't race.
