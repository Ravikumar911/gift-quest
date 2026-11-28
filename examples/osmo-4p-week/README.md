# Sample pack: an Osmo Pocket 4P camera week

This is the content pack the app ships with. It has 8 quests over two weeks, with boss quests on day 3 and day 10. Week 2 uses a temple theme (a tower reveal, a carving close-up, a walking shot and a short story) as a sample. Swap in any place that suits the person you're gifting to.

The Academy has 15 lessons in four levels, from first power-on to colour profiles.

The lessons are an unofficial practice plan in original wording, not DJI documentation. Check camera behaviour against DJI's official Osmo Pocket 4P manual for your firmware. See [NOTICE](../../NOTICE).

## Write your own pack

1. Copy `pack.ts` to a new folder, for example `examples/my-gift/pack.ts`.
2. Edit the quests. Each quest needs a URL-safe `id`, a `day` offset from `startDate`, a lesson and a quiz.
3. Point the `import` at the top of `src/config/site.ts` at your file.
4. Run `npm test` and `npm run build`. Both fail with a clear list if the pack has a problem.

Keep quest ids stable once someone has started. Saved uploads, links and progress use them.
