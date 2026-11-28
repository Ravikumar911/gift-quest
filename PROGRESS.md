# Progress: scrub-app

Branch `scrub-app` turns the private practice-quest app into a public-ready tree. The plan is in `docs/oss-plan/`.

## Completed

- **Step 0. Guardrails.** Verified.
  - The source is cloned read-only in a sibling folder outside this repo. `git status` there is clean and `git remote -v` there is unchanged.
  - Only the HEAD tree was exported (`git archive HEAD`). Nothing came from `.git`, `.env*`, `PASSCODE.txt`, `.vercel` or `docs/screenshots/`.
  - Commits here use the GitHub noreply author address.

## Pending

- Step 1. Config types and extraction.
- Step 2. Original curriculum wording, `LICENSE`, `NOTICE`.
- Step 3. README and docs.
- Step 4. Screenshots.
- Step 5. Tests, lint, build.
- Step 6. Secrets scan.
- Step 7. Push and PR.

## Decisions

- No app code is committed until it is scrubbed, so the branch history never holds personal data.

## Blockers

None.

## UNVERIFIED

None yet.
