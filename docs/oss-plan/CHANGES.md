# What must change before this is public

Source audited: private repo `Ravikumar911/mohana-quest` at `070c0a6` (25 commits, 26–27 Nov 2026). Clone that repo **read-only**. Do not modify it, push to it, open PRs, change remotes, or touch its Vercel project.

The public repo name is **`gift-quest`** (`Ravikumar911/gift-quest`, already created, private). Do not use `first-reel` or `quest-practice`, and do not put `pocket` in the GitHub repo name. "Osmo Pocket 4P" may still appear in the curriculum and in the DJI trademark notice.

Secrets scan of the source git history: **gitleaks 0 findings, trufflehog 0 findings, no `.env` / token files ever committed.** Still re-scan the *clean* tree before opening the PR. Never print secret values if a later scan finds any; report path + rule only.

A local non-git checkout of `mohana-quest` may contain `.secrets.env`, `PASSCODE.txt` or `.envparts`. Those are **not** in GitHub. Never copy them into this tree.

No Instagram handles, personal emails, phone numbers, photos, or family details were found in the source git tree or history. Screenshots are UI captures (53 PNGs). The ones reviewed show the branded UI and synthetic filenames such as `mic-magic-take2.mp4` / `unboxing-day.mp4`, not a face or a live site URL.

When you clone `mohana-quest` read-only, search that clone for personal first names, the personal site title, personal greetings, and any personal email. Use what you find to scrub the copy. **Do not write those names, or any family or live site URL, into this repo.**

---

## Must-fix before public

### Personal data and branding
Replace or move into config. The default tree, screenshots, fixtures and README in this repo must not contain family first names, a personal site title, trip itinerary (places, hotels, shops, prices, flights), or any family / live deployment URL.

File paths to scrub in the read-only source clone (open them there; do not quote personal names in this repo):

- `src/components/Home.tsx` — personal first-name greeting
- `src/components/Gate.tsx` — personal site title, tagline about the coffee date
- `src/app/layout.tsx` and page metadata in `src/app/learn/page.tsx`, `src/app/learn/[slug]/page.tsx`, `src/app/warmup/page.tsx`, `src/app/quest/[id]/page.tsx` — personal site title
- `src/lib/quests.ts` — `REWARD = "A print of your favourite still + a coffee date ☕"` and the fixed calendar (`2026-11-30` … `2026-12-10`, Asia/Kolkata)
- `src/components/Home.tsx` — warmup cutoff hardcoded to `2026-12-01T00:00:00+05:30`
- `src/lib/review-auth.ts` — Bearer realm string named after the private source repo
- `verification/upload-protocol/check.mts` — comments and fixture bytes that spell a personal first name
- `README.md`, `docs/BUILD_PLAN.md`, `docs/REVIEWER.md`, `docs/COACH_BOT.md` — personal names, "her phone", a specific phone model as one person's device, coffee-date reward, private Vercel project and sandbox names, coach window `2026-11-30`–`2026-12-11`
- All 53 files under `docs/screenshots/**` — they show the personal site title, greeting, and reward. Regenerate after rebrand (same proof scripts, generic config). Do not ship the current shots.

### README (story-led, still generic)
Lead with the story, then the practical bits. Tone: a dad built a tiny learning app in about 14 hours with Claude Code + pstack, as part of an Osmo Pocket 4P gift, and is open-sourcing it so anyone gifting a camera can fork it, swap the quests, and deploy. "Gift that teaches > manual nobody reads."

Allowed facts: ~14 hours (first commit 26 Nov 2026, 16:26 IST → last merge 27 Nov 2026, 06:34 IST), 25 commits, 8 merged PRs, 8 quests / 110 points / two boss days, 15 academy lessons, Claude Code + pstack, private Blob uploads, MIT + DJI notice.

Keep the README **platform-neutral**: say "short video" or "clip", never "reel".

Do **not** put in the README: family first names; trip details (places, hotels, shops, prices, flights, or a temple-week as someone's itinerary); a link to the private source repo; any live family site URL. "A dad" / "a gift for family" is enough. After the story paragraph: how to run locally, Vercel + private Blob, env table, how to swap the content pack, proof scripts.

### Do not leak the private site
- Do not put the live Vercel URL, Blob store name, or a link to the private source repo in the public README.
- Keep `robots: { index: false }` as the default so a fork is not indexed until the operator opts in.
- The passcode gate stays. Document env vars; never commit values.

### Copyright / trademarks (curriculum, not secrets)
PR #7 on the private source repo states the in-site cheat sheet is "written from DJI's *Osmo Pocket 4P User Manual v1.0* (sections 3.1–4.6)." `src/lib/academy.ts`, `src/lib/guide.ts` and `src/lib/quiz.ts` also say camera facts follow that manual and FAQ.

- Code can be MIT. Do **not** imply the lessons are official DJI content or that MIT covers DJI's manual.
- Add a `NOTICE` (or `CONTENT.md`): not affiliated with DJI; Osmo, Pocket 4P, Mimo, Mic Mini 2, Creator Combo are DJI trademarks; official docs and videos remain DJI's.
- Rewrite lesson/quiz/cheat-sheet wording in original language, or replace long procedure text with short original tips plus links to DJI's official pages. Uncertain: no side-by-side with the manual was done; treat closeness as a risk and rewrite.
- YouTube IDs in `src/lib/guide.ts` / `src/lib/academy.ts` (`Owh5Gzt3TWk`, `T4bJKeAM0ag`, `dKkq6GeBWxs`, `WOQ-9_5h6-8`) are embeds of public third-party tutorials, not copies of the videos. Keep as links/embeds, credit titles, do not vendor the files. Flag if a video becomes unavailable or is not clearly licensed for embed.

### Licence and history
- Add `LICENSE` (MIT for code). Add the content/trademark notice above. Missing in the source tree: LICENSE, CONTRIBUTING, SECURITY.
- **Fresh history in this repo** (this plan commit, then a PR with the scrubbed app tree). Do not `git push --mirror` or copy commits from the private source repo: that would publish personal names, the personal reward, and commit author emails.
- This GitHub repo already exists and is **private**. Keep it private. Open a PR for the scrubbed app. Ravi reviews, then flips visibility to public. Never change visibility yourself.

---

## Should

- Extract personalisation into one config/content pack (`src/config/site.ts` + `content/` or similar): site title, greeting, tagline, timezone, reward, quests, unlock dates (prefer relative day offsets), warmup, academy lessons, quiz, YouTube list. Hardcoded "Pixel" in warmup/quiz/academy becomes "phone".
- Ship a generic default (greeting "Hi", sample reward, example dates) plus an optional example pack `examples/osmo-4p-week/` for the camera curriculum, clearly marked as a sample, not a live family challenge. In that pack and in default UI copy, rename quests/quiz wording that says "Reel" or "Reels" (for example a "first short video" / "temple short video" quest) to platform-neutral names like "First clip" / "short video". Do not use the word "reel" in README, default copy, or quest ids.
- `CONTRIBUTING.md`, `SECURITY.md` (how to report a vuln; do not file passcode/token issues in public tickets with values).
- Attribute Fontsource Fredoka and Nunito (SIL Open Font License) in NOTICE.
- Genericise the session cookie name and `package.json` `name` (today `"app"`; use `gift-quest`).
- Keep coach-bot docs, but generic (no project/sandbox names from the private deploy, no personal names).

---

## Nice-to-have

- Later, the private family site can overlay this repo (subtree, or a private config package). Do not convert or rebase `mohana-quest` now.
- CI (lint, `verify:upload`, a headless proof against `scripts/fake-blob.mjs`).
- Relative "day 1 / day 2" unlocks so a fork does not inherit Nov–Dec 2026 dates.
- A public demo deploy is optional and should use a throwaway passcode and no real clips; skip unless Ravi asks.
- `CODE_OF_CONDUCT.md` if you want one.
