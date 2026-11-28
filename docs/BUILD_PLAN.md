# Build plan

The original plan for the app, kept as a record of how it was built in small,
verified steps. It is a small, happy, mobile-first site where the player
uploads practice clips for a camera challenge and reads coach feedback. The
target is Chrome on an Android phone.

- Stack: Next.js 16 (App Router, TypeScript) on Vercel. Vercel Blob (a
  **private** store) holds the videos and the JSON records.
- Guide: built into the site as the Academy at `/learn`.
- Tone: playful and celebratory, like a game. Not study material.

## Quests

The quests, lessons and quizzes come from the content pack that `src/config/site.ts` imports. The sample pack in `examples/osmo-4p-week/pack.ts` has 8 quests worth 110 points, with boss quests on day 3 and day 10.

Each quest unlocks at 00:00 in the configured time zone on `startDate + day` and stays open after that, so a late upload still counts. A quest is **done** when it has at least one upload. Uploading earns the quest's points. Coach stars are shown next to the quest but do not change the score. Finishing the last quest unlocks the reward.

## Secrets (all set in Vercel project env, never in code)

| var | used for |
|---|---|
| `MQ_PASSCODE` | The passcode the player types. Checked on the server only. |
| `MQ_COOKIE_SECRET` | HMAC key for the session cookie (≥ 32 chars). |
| `MQ_REVIEW_TOKEN` | Bearer token for the coach review API. |
| `BLOB_READ_WRITE_TOKEN` | Added by Vercel when a Blob store is connected. |

## Data layout in the Blob store (append-only)

```
videos/<questId>/<name>-<random>.<ext>        the clip (client multipart upload)
submissions/<questId>/<videoBasename>.json     one record per clip
feedback/<questId>/<isoTime>.json              one record per review; newest wins
```

Records are only ever added, never overwritten, so CDN caching can't serve a
stale version and two writers can't race. The submission record path comes
from the video pathname, so writing it twice (from the browser and from Blob's
`onUploadCompleted` webhook) gives the same file.

## Steps — one small draft PR per step, each branched from the previous one

### 0. Skeleton and passcode gate — `step-0-skeleton`
- Next.js app, typed quest config (now `src/config/site.ts`), time-zone-aware unlock logic.
- Passcode form → server action compares `MQ_PASSCODE` with a constant-time
  check → sets an httpOnly, Secure, SameSite=Lax cookie signed with
  HMAC-SHA256(`MQ_COOKIE_SECRET`), lasting 60 days. The signature also covers a
  hash of the passcode, so changing the passcode signs everyone out.
- Cards are locked until their date. In development only, `MQ_DEV_NOW` fakes
  the clock so the screenshots can show different days. Production ignores it.
- Proof: real `next build` + `next start`, screenshots of the gate, a wrong
  passcode, the home page with locked cards, and `curl` showing the cookie flags.

### 1. Video upload — `step-1-upload`
- The phone shrinks the clip to 360p, then uploads it straight to Blob as a
  multipart upload (`@vercel/blob/client` `createMultipartUpload` / `uploadPart`
  / `completeMultipartUpload`, `access: 'private'`, `video/*` only).
- `/api/upload` is the token route. It checks the session cookie and that the
  quest is unlocked before it issues a client token, and it pins the pathname
  prefix to `videos/<questId>/`.
- Progress bars for shrinking and uploading, plus Pause, Retry and a 45 s stall
  watchdog. Each part gets up to 5 attempts with backoff, on top of the SDK's
  own retries. Retry keeps the parts that already went up. While an upload is
  running, a screen wake lock keeps the phone awake.
- After the upload, `/api/submissions` checks the blob with `head()` and saves
  the record. `onUploadCompleted` saves the same record as a backup.
- Proof: there's no Blob access from the build sandbox, so the run uses the
  **real SDK** against a local stand-in for the Blob API
  (`scripts/fake-blob.mjs`, set via the SDK's own `VERCEL_BLOB_API_URL`
  override). It injects part failures to show the retry. Screenshots cover the
  progress bar mid-upload, the retry state, and success. Checks: a 30+ MB file
  goes multipart, the token route returns 401 without the cookie, and it
  rejects a locked quest. ffprobe confirms that what got stored is 360p.

### 2. Quest cards, points and badges — `step-2-cards`
- A scoreboard out of 110 with a progress ring, and locked / open / done card
  states. Boss cards look special.
- Badges for each quest, milestone badges such as "Week 1 cleared", and the reward card after the last quest.
- Confetti after a successful upload (`canvas-confetti`, which honours
  reduced motion).
- Proof: screenshots for several fake dates and upload states.

### 3. Coach feedback and review API — `step-3-feedback`
- A feedback panel on each quest card: 1–5 stars plus text.
- `GET /api/review/submissions?since=<ISO>` with `Authorization: Bearer
  $MQ_REVIEW_TOKEN` lists new uploads with presigned private-blob download URLs
  (`issueSignedToken` + `presignUrl`, valid for 24 h).
- `POST /api/review/feedback` saves `{questId, stars, text}`.
- `docs/REVIEWER.md` documents it with curl examples.
- Proof: a real curl round trip (list, download, post feedback), 401s for a bad
  token, and a screenshot of the feedback on the card.

### 4. Polish and phone pass — `step-4-polish`
- A 412×915 pass: tap targets ≥ 44 px, safe-area insets, no horizontal scroll,
  readable contrast, a friendly empty state and friendly errors, and a soft
  clip-length hint from the video's metadata.
- Proof: full-page screenshots at 412×915 for every state.

## Decisions

- **Stay on the free Hobby plan.** Hobby Blob holds 1 GB with
  no overages, so each clip is shrunk to **360p H.264/AAC on the phone**
  (WebCodecs via `mediabunny`) before it uploads. A 30 s clip ends up around
  2–4 MB, and the source clip can be up to 4 GB. If a browser can't shrink, an
  original of up to 300 MB is sent as-is; anything bigger gets a friendly
  "export at 1080p" message. The server's token caps uploads at 300 MB.
- Create the Blob store as **Private**.

## Out of scope / guard rails

- No merges to `main`. Every PR is a draft.
- No secrets in the repo. `.env*` is git-ignored, and `.env.example` lists
  names only.
- No paid storage or plan changes.
