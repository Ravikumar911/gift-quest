# Plan: open-source `gift-quest`

## Outcome

`Ravikumar911/gift-quest` already exists as a **private** repo (base branch `main`). This first commit is only the plan. The next change is a branch + pull request that adds a scrubbed, documented, MIT-licensed copy of the practice-quest app. Ravi reviews the PR, then flips the repository visibility to public.

The private source repo `Ravikumar911/mohana-quest` is **read-only** in this work: clone it in a sibling directory, do not push, do not edit remotes, do not open PRs, do not change Vercel, and do not add it as a remote of `gift-quest`.

Repo name is `gift-quest` (not `first-reel` or `quest-practice`, and do not put `pocket` in the GitHub repo name). "Osmo Pocket 4P" may still appear in sample content and in the DJI notice.

## Why a fresh tree (not the source history)

Making `mohana-quest` public, or copying its git history here, would publish personal names, the personal reward, and commit author emails. A clean tree in this repo avoids that. Improvements can be cherry-picked back into the private source later if wanted; that is out of scope here.

## Licence

- **MIT** for original code.
- `NOTICE`: DJI trademarks; curriculum is unofficial; YouTube embeds are links, not vendored videos; Fontsource fonts are SIL OFL.
- Sample content: original wording after the rewrite, same MIT, plus the trademark notice. If a passage cannot be confidently rewritten, drop it and link out.

## Config shape (do this before mass string edits)

One module, e.g. `src/config/site.ts`, is the only place the UI reads for:

- `title`, `greeting`, `tagline`, `timezone`, `reward`
- `quests[]` (id, name, points, boss, brief, emoji, length, unlock)
- warmup steps, academy lessons, quizzes, video list

Unlocks should be timezone-aware and, preferably, expressed as offsets from a `startDate` so the sample is not glued to 2026-11-30. Default sample is generic (no personal names). The camera week can live under `examples/osmo-4p-week/` as a drop-in content file, with temple/gopuram quests kept as a *sample theme*, not as a family itinerary.

The private app can later point at this repo and keep its own config + env. Do not migrate it now.

## README shape

Story first, then how to use it. Open with: a dad built a tiny learning app in about 14 hours with Claude Code + pstack, as part of an Osmo Pocket 4P gift, and open-sourced it so anyone gifting a camera can fork it, swap quests and dates, and deploy. Then: stack, local run, Vercel + private Blob, env vars, content pack, proof scripts, licence/NOTICE.

Keep it generic and **platform-neutral**: no family first names, no trip itinerary, no family or live site URL, no link to the private source repo, and never the word "reel" (use "short video" or "clip"). Allowed counts: ~14 hours, 25 commits, 8 merged PRs, 8 quests / 110 points, 15 lessons.

## Steps (each one ends verified)

0. **Guardrails.** Work inside this `gift-quest` clone. Create a feature branch (for example `scrub-app`). Clone `Ravikumar911/mohana-quest` **read-only** in a sibling directory (not inside this repo). Export only HEAD files (`git archive` or rsync; no `.git`, no `.env*`, no `PASSCODE.txt`, no `.vercel`). Confirm the source clone's `git remote -v` is untouched and `git status` is clean when you leave it. Update `PROGRESS.md` on the feature branch.

1. **`/pstack:architect` the config types** (`SiteConfig`, `Quest`, `Lesson`, …) into `docs/ARCHITECTURE.md` (short). Move data out of `Home.tsx` / `quests.ts` / `academy.ts` / `guide.ts` / `quiz.ts` / `warmup.ts` into that config. Default strings must not include personal names, the coffee-date reward, "Pixel" as a specific person's phone, or the word "reel".

2. **Rewrite DJI-derived prose** in the example pack (cheat sheet, academy, quizzes) in original wording; cite the official manual as a reference; add `NOTICE` and `LICENSE`. Drop any sentence you cannot stand behind as original. Keep YouTube as embeds with title + creator attribution, not downloaded files.

3. **Docs.** Story-led README as specified above (replace the stub). Generic `docs/BUILD_PLAN.md` / `REVIEWER.md` / `COACH_BOT.md`. `CONTRIBUTING.md`, `SECURITY.md`, `.env.example` (empty values). `package.json` name `gift-quest`. Keep `docs/oss-plan/` as the plan that produced this repo.

4. **Regenerate screenshots** with the proof scripts against a local `fake-blob` + generic passcode from env (not a real production value). Replace `docs/screenshots/**`. Spot-check that no shot shows a personal name, personal title, or the coffee-date reward.

5. **Tests still pass.** `npm test` / `npm run verify:upload` / lint / `npm run build`. Fixture text in `verification/upload-protocol/check.mts` must not use a personal name. Use `/pstack:principle-test-behavior-not-implementation` if you add config tests (load config, unlock dates, greeting render).

6. **Secrets scan of this branch and its history.** Run gitleaks and trufflehog, plus a search of the read-only source clone for personal first names and emails, then confirm those strings are absent from this branch (also search for `MQ_PASSCODE=`, `vercel_blob_rw_`, and private keys). Zero findings required. If anything hits, stop, report path + rule only, and do not open the PR. Never print secret values.

7. **Commit, push a branch, open a PR to `main`.** Do not create a new GitHub repo. Do not pass `--public` or change visibility. Do not add a remote that points at `mohana-quest`. Do not change Vercel on the private source project. Use a GitHub `users.noreply.github.com` author address unless Ravi says otherwise.

8. **Stop.** Paste the PR URL, confirmation the repo is still private, the scan output (counts only), what changed, and the exact click-path for Ravi to review the PR and later Settings → Change visibility → Public. Wait. Do not merge unless asked. Do not flip visibility yourself.

## Proof

- A search of this branch for personal first names, personal emails, the coffee-date reward text, and live family URLs is empty (except possibly a README line that this started as a private family gift app, with no names). The only expected mention of `mohana-quest` is the read-only clone / do-not-touch instruction in `docs/oss-plan/`.
- gitleaks + trufflehog: 0 findings on this branch.
- `npm run build` and `npm run verify:upload` pass.
- New screenshots do not show the old greeting, title, or reward.
- `gh repo view Ravikumar911/gift-quest --json isPrivate` is `true`.
- `git -C <private mohana-quest clone> status` is still clean and has no new commits from this work.

## Out of scope

- Any commit, PR, setting change, or deploy to `mohana-quest`.
- Making this repo public.
- A public demo with real clips.
- Calendar integration or new product features.
- Posting on X.
