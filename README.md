# gift-quest

A dad bought a family member an Osmo Pocket 4P and knew the manual would sit in the box unread. So, as part of the gift, the dad built a tiny learning app in about 14 hours with [Claude Code](https://claude.com/claude-code) and [pstack](https://github.com/cursor/plugins/tree/main/pstack). The new owner opens it on their phone and gets one small camera quest a day. They shoot a short clip, upload it, take a three-question quiz and get notes back from a coach. A gift that teaches beats a manual nobody reads.

It worked, so here it is for anyone gifting a camera. Fork it, swap the quests and dates, and deploy it.

The first version took 25 commits and 8 merged pull requests. It has 8 quests worth 110 points with two boss days, plus an Academy of 15 short lessons.

<p>
  <img src="docs/screenshots/step4/03-nov26-before-start.png" width="200" alt="Home screen with the scoreboard and locked quests">
  <img src="docs/screenshots/learn/04-quest1-learn.png" width="200" alt="A quest page with steps to tick and a video">
  <img src="docs/screenshots/learn/06-quiz-feedback.png" width="200" alt="A quiz question with instant feedback">
  <img src="docs/screenshots/step2/06-dec10-reward-unlocked.png" width="200" alt="Every quest done and the reward unlocked">
</p>

## What it does

- A passcode gate keeps the site private. There are no accounts.
- Quests unlock one day at a time in the gift's time zone. Late uploads still count.
- The phone shrinks each clip to 360p before upload, so the free 1 GB of Vercel Blob storage holds the whole challenge. Uploads resume after a dropped connection.
- Each quest has a short lesson with steps to tick, video tutorials and a quiz.
- The Academy has 15 lessons in four levels, plus a one-minute cheat sheet.
- A coach (a person or a script) lists new clips and posts stars and a note through a token-protected API.
- A scoreboard, badges and confetti lead to a reward that you choose.

## Stack

Next.js 16 (App Router, TypeScript) on Vercel, with clips and records in a **private** Vercel Blob store. `mediabunny` shrinks video in the browser with WebCodecs. There is no database.

## Run it locally

1. Install the dependencies and create your env file.

   ```bash
   npm ci
   cp .env.example .env.local
   ```

2. Fill in `.env.local` with your own values. Never commit it.
3. Start the dev server.

   ```bash
   npm run dev
   ```

To see a quest that is still locked, fake the clock with `MQ_DEV_NOW=2026-12-02T09:00:00Z npm run dev`. Production ignores `MQ_DEV_NOW`.

Uploads need a Blob store. To run without one, use the local stand-in described in [Proof scripts](#proof-scripts).

## Make it your own gift

All personal content lives in [`src/config/site.ts`](src/config/site.ts).

```ts
export const site = parseSite(
  {
    title: "Gift Quest",
    greeting: "Hi there 👋",
    tagline: "Eight tiny camera adventures. A surprise at the end.",
    reward: "A framed print of your favourite still 🖼️",
    timezone: "UTC",          // IANA zone the quests unlock in
    locale: "en-GB",          // date labels
    startDate: "2026-11-30",  // the day quest 1 unlocks
  },
  pack,                       // what to learn
);
```

1. Change the title, greeting, tagline and reward. Pick the time zone of the person you're gifting to.
2. Set `startDate` to the first day of the challenge. Each quest unlocks `day` days after it.
3. Keep the sample pack, or write your own. The sample is [`examples/osmo-4p-week/pack.ts`](examples/osmo-4p-week/pack.ts), a camera week for the Osmo Pocket 4P. To use a different pack, copy that file, edit it and change the `import` at the top of `site.ts`.
4. Run `npm run build`. A broken config fails the build with a list of every problem, such as a duplicate quest id or a quiz answer out of range.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) describes the config types and the unlock rules.

Write your own lessons in your own words. Link to the official manual instead of copying from it.

## Deploy on Vercel

The free Hobby plan is enough.

1. Import your fork into Vercel. The framework is Next.js.
2. Open **Storage**, create a **Blob** store, choose **Private** and connect it to the project. Vercel then adds `BLOB_READ_WRITE_TOKEN`.
3. Open **Settings** → **Environment Variables** and add the variables below.
4. Deploy, then send the link and the passcode to the person you're gifting to.

| Variable | What it is |
|---|---|
| `MQ_PASSCODE` | The passcode the player types. It is checked on the server only. |
| `MQ_COOKIE_SECRET` | At least 32 random characters, used to sign the session cookie. Run `openssl rand -base64 48` to make one. |
| `MQ_REVIEW_TOKEN` | At least 24 random characters, the bearer token for the coach API. Run `openssl rand -hex 24` to make one. |
| `BLOB_READ_WRITE_TOKEN` | Vercel adds this when you connect the Blob store. |
| `MQ_UNLOCK_ALL_UNTIL` | Optional. An ISO time. Every quest stays open until then, so you can test uploads before the start date. |

Pages are served with `noindex`, so search engines skip the site. Never commit real values. `.env*` files are git-ignored.

## Coach the player

[docs/REVIEWER.md](docs/REVIEWER.md) documents the coach API with `curl` examples. You can list new clips, download them and post stars with a note. [docs/COACH_BOT.md](docs/COACH_BOT.md) describes an optional scheduled bot that measures each clip with ffmpeg and posts a first note.

## Proof scripts

`scripts/proof/*.mjs` drive a 412×915 Android-sized Chrome with `playwright-core` and save screenshots to `docs/screenshots/`. `scripts/fake-blob.mjs` stands in for the Blob API locally. The real `@vercel/blob` SDK talks to it through the SDK's `VERCEL_BLOB_API_URL` override.

```bash
export MQ_PASSCODE=letmein MQ_COOKIE_SECRET=$(openssl rand -base64 48) MQ_REVIEW_TOKEN=$(openssl rand -hex 24)
export BLOB_READ_WRITE_TOKEN=vercel_blob_rw_fakestore_$(openssl rand -hex 16)
export VERCEL_BLOB_API_URL=http://localhost:3999 NEXT_PUBLIC_VERCEL_BLOB_API_URL=http://localhost:3999
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"   # macOS
node scripts/fake-blob.mjs &
npm run build && MQ_DEV_NOW=2026-12-03T08:00:00Z npx next start -p 3102 &
node scripts/proof/one-academy.mjs http://localhost:3102 docs/screenshots/one-academy
```

Never set the `*_BLOB_API_URL` variables on Vercel.

## Checks

```bash
npm run lint
npm test              # config parsing and unlock dates
npm run verify:upload # the resumable upload protocol under every fault schedule up to 5 faults
npm run build
```

## Licence

The code and the sample content pack are MIT licensed. See [LICENSE](LICENSE).

This project is not affiliated with or endorsed by DJI. Osmo, Pocket 4P, DJI Mimo, Mic Mini 2 and related names are DJI trademarks. The sample lessons are an unofficial practice plan, not DJI documentation. The YouTube tutorials are embedded from their creators and are not part of this repository. [NOTICE](NOTICE) has the details, including the font licences.

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to help. [SECURITY.md](SECURITY.md) explains how to report a vulnerability.
