# Kickoff prompt for Claude Code

Start in this existing private repo (not inside a `mohana-quest` clone):

```bash
gh repo clone Ravikumar911/gift-quest && cd gift-quest && claude
```

Then paste this one line (it attaches the pstack mode skill):

```
/pstack:poteto-mode Read docs/oss-plan/PROMPT.md, docs/oss-plan/PLAN.md and docs/oss-plan/CHANGES.md and execute the plan: scrub a clean tree from a read-only clone of mohana-quest into this repo, never modify that private repo, run a secrets scan, commit and push a branch, open a PR to main, keep this repo private, then stop so I can review before making it public.
```

If pstack is missing: `/plugin marketplace add cursor/plugins` then `/plugin install pstack@cursor-plugins`.

---

## Everything below is the prompt

You are preparing an **open-source** version of a private family app, **inside this existing repo** (`Ravikumar911/gift-quest`). Read `docs/oss-plan/PLAN.md` and `docs/oss-plan/CHANGES.md` first. They are binding.

### Goal

I built a small gamified practice site as part of an Osmo Pocket 4P gift, so the person receiving the camera would actually learn it from their phone: dated quests, uploads to a private Vercel Blob, an academy with quizzes, and coach feedback. The private source repo, `Ravikumar911/mohana-quest`, stays exactly as it is. **Do not commit, push, open PRs, change remotes, or touch Vercel on it.** Clone it only as a read-only sibling so you can copy and scrub the current tree.

This repo is already created and is **private**. Keep it private. The public name is **`gift-quest`**. Do not rename it to `first-reel` or `quest-practice`, and do not put `pocket` in the GitHub repo name. It should become a configurable practice-quest app that anyone gifting a camera can fork, fill with their own quests, and deploy. The outcome that matters: a scrubbed app on a branch, a PR to `main`, no secrets, no personal data, an honest licence — then stop so I can review.

The README should be story-led: a dad built a tiny learning app in about 14 hours with Claude Code + pstack as part of an Osmo Pocket 4P gift, and open-sourced it so anyone gifting a camera can fork it. Keep that README generic and platform-neutral: no family first names, no trip itinerary, no family or live site URL, no link to the private source repo, and never the word "reel" (say "short video" or "clip"). Then the usual run/deploy/config docs. DJI trademark notice stays.

### Your job

Do `docs/oss-plan/PLAN.md` steps 0–8, in order, in this repo. Each step ends verified before the next.

0. Create a feature branch. Clone `mohana-quest` read-only in a sibling directory. Export only its current tree (no `.git`, no env/secret files). Leave that clone untouched.
1. Sketch the config types with `/pstack:architect` and extract personalisation (title, greeting, tagline, timezone, reward, quests, warmup, academy, quiz, videos) so the default tree in this repo has no personal name or coffee-date reward.
2. Rewrite DJI-manual-derived lesson/quiz/cheat-sheet wording in original language; add MIT `LICENSE` plus `NOTICE` (trademarks, unofficial curriculum, YouTube embeds, font licences). Prefer `/pstack:principle-subtract-before-you-add`.
3. Rewrite README (story-led, generic, as above) and docs so they do not use personal names, link the private source repo, or print any live deployment URL. Add CONTRIBUTING and SECURITY.
4. Regenerate `docs/screenshots` with the proof scripts and a generic local setup.
5. Keep tests honest (`/pstack:principle-test-behavior-not-implementation`). `verify:upload`, lint and `npm run build` must pass. `/pstack:principle-prove-it-works`.
6. Secrets-scan this branch and its new history (gitleaks and trufflehog, plus a name/token search: find personal names in the read-only source clone, then confirm they are absent here). Zero findings, or stop and report path + rule only — never print secret values.
7. Commit, push the branch, and open a pull request to `main`. **Do not create a new GitHub repo. Do not change visibility. Do not add a `mohana-quest` remote.**
8. Stop for my review.

### Working rules

- Smallest thing that works. No framework change, no feature work, no "while I'm here" product additions.
- Small commits on the feature branch only (`/pstack:principle-sequence-verifiable-units`). History must not contain commits copied from the private source repo.
- Update `PROGRESS.md` after every unit: completed (with evidence), pending, blockers, decisions, UNVERIFIED claims, next steps. Never mark something Verified that you did not run.
- Decide reversible things yourself and log them. Pause for: anything that would modify `mohana-quest`, flipping this repo's visibility to public, merging the PR, spending money, or a secrets-scan hit.
- If a file might contain a secret, do not copy it and do not print it.

### Out of scope

Making `gift-quest` public, migrating the private site onto this repo, posting on X, a public demo with real clips, new product features, calendar integration.

### Stop

When step 8 is done, or you are blocked on me. Final message: the PR URL, confirmation this repo is still private, scan results (counts only), what was stripped or rewritten, test/build evidence, and the exact clicks for me to review the PR and later change visibility to public. Then wait. Do not merge the PR or flip the repo public yourself.
