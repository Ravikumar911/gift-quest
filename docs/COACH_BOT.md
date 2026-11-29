# Coach bot

The coach bot is optional. It is a scheduled script that posts a short first note on each new clip, so the player gets feedback before a person has time to watch. You can run it from any scheduler, for example a scheduled Claude task, a cron job or a CI schedule, on a machine with Node 22. Copy `public/coach/review.mjs` there and run `npm install ffmpeg-static` beside it.

## How it works

1. It runs `node review.mjs pending` with `BASE` (your site URL) and `MQ_REVIEW_TOKEN` set. The script does three things:
   - lists the newest clip for each quest that has no newer feedback;
   - downloads each of those clips with its 24-hour signed URL;
   - measures each clip with ffmpeg for length, orientation, sound level, cuts, brightness and steadiness.
2. The scheduled agent writes a 2 to 4 sentence note from those measurements and the quest brief. It gives 3 to 5 stars, never lower.
3. It posts the note with `FEEDBACK_TEXT="…" node review.mjs post <questId> <stars> <submissionId>`, which calls `POST /api/review/feedback` (see [REVIEWER.md](REVIEWER.md)). The note appears on the quest card as "🤖 Coach bot says".

Run it every couple of hours during the days of your challenge, and make it exit outside those dates.

## Things to know

- The bot **measures** clips. It does not watch them, so it never comments on what is in the frame.
- A note you post yourself through the coach API is newer than the bot's note, so yours replaces it. The bot then skips that quest until the player uploads again.
- Keep `MQ_REVIEW_TOKEN` in the scheduler's secret store, never in the repo or in a task prompt.
- To pause the coach, turn off the schedule.
