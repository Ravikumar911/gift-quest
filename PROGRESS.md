# Progress: scrub-app

Branch `scrub-app` turns the private practice-quest app into a public-ready tree. The plan is in `docs/oss-plan/`.

## Completed

- **Step 0. Guardrails.** Verified.
  - The source is cloned read-only in a sibling folder outside this repo. At the end of the run, `git status` there is clean, HEAD is still the audited commit, there are 25 commits and no new ones, and `git remote -v` is unchanged.
  - Only the HEAD tree was exported (`git archive HEAD`). Nothing came from `.git`, `.env*`, `PASSCODE.txt`, `.vercel` or the old `docs/screenshots/`.
  - Every commit on the branch uses the GitHub noreply author address.
- **Step 1. Config types.** Verified by `npm test` and `npm run build`.
  - Two architect runners sketched candidate designs. The synthesis is in `docs/ARCHITECTURE.md`.
  - `src/config/site.ts` holds the settings and picks the pack. `src/lib/content.ts` parses and validates it.
  - `quests.ts`, `quiz.ts`, `warmup.ts` and `guide.ts` are deleted.
  - Personal strings, the fixed calendar, the `+05:30` offset, `en-IN` and the hardcoded "8 quests" and "Quest 8" are gone.
  - The cookie is now `gq_session`, the localStorage key is `gq-learn-v1`, the review realm is `gift-quest-review` and the package is named `gift-quest`.
- **Step 2. Original wording, LICENSE, NOTICE.** Verified.
  - A prose agent rewrote every lesson, quiz, tip and cheat-sheet line. Its overlap script found at most a 6-word run shared with the source, and those runs are product names.
  - Facts it could not confirm were dropped, or now point to DJI's manual.
  - The videos keep their real titles and creators, checked through YouTube oEmbed (all 4 returned 200).
- **Step 3. Docs.** Verified by a grep for names, "reel", "Pixel", the coffee reward and live URLs.
  - The README is story-led and generic. `BUILD_PLAN.md`, `REVIEWER.md`, `COACH_BOT.md`, `CONTRIBUTING.md`, `SECURITY.md` and `.env.example` are rewritten or new.
- **Step 4. Screenshots.** Verified.
  - `scripts/proof/all.sh` regenerated all 50 shots, using a throwaway passcode, a fake Blob store and synthetic clips.
  - The gate, home, reward, coach and boss shots were checked by eye. No PNG contains a name or path string.
- **Step 5. Tests.** Verified.
  - `npm test` passed 5 of 5. `npm run verify:upload` passed all 5 rules over 3906 schedules. Lint, `tsc` and `npm run build` are clean.
  - The proof run passed 19 page audits (overflow, 44 px targets, axe WCAG 2 AA) and every assertion.
  - No pack text appears in `.next/static`.
- **Step 6. Secrets scan.** Zero findings.
  - gitleaks over all history found 0. gitleaks over the HEAD tree found 0. trufflehog over the branch history found 0. trufflehog over the HEAD tree found 0.
  - The name and email search found 0 hits in every branch commit, outside `docs/oss-plan/`.
  - Token patterns matched only placeholders: an empty `.env.example`, usage comments, and the generated proof token.
  - gitleaks over the raw folder found 14 hits, all in the git-ignored `.next/` build output (Next.js preview keys and library PEM literals). That folder is never committed.

## Pending

- Step 7. Push and open the PR.
- Step 8. Owner review, then make the repo public.

## Decisions

- No app code was committed until it was scrubbed, so the branch history never holds personal data.
- The content is server-only and client components take props. This keeps a fork's greeting, reward and briefs out of public JavaScript.
- The only pack shipped is the scrubbed camera week, and generic settings sit on top of it. The proof scripts keep their quest ids. `q4-first-reel` is now `q4-first-clip`.
- The sample keeps `startDate: "2026-11-30"` so the proof dates line up. Unlocks are day offsets, so a fork changes one line.
- The default time zone is `UTC` and the locale is `en-GB`.
- The `MQ_*` env var names stay, because the plan's scan list refers to them.
- The licence holder is "gift-quest contributors". The owner may want their own name there.
- `scripts/proof/step5.mjs` is deleted. It was marked superseded by `one-academy.mjs`.
- The step0 and step4 gate shots now wait for the gate. Before, they captured the loading placeholder.

## Blockers

None.

## UNVERIFIED

- The sample's zoom cycle (1x → 3x → 6x → 1x) follows the source's cheat sheet. Two source lessons disagreed with it. Check it against DJI's manual.
- The four YouTube videos are embeddable today. That can change.
