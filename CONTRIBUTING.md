# Contributing

Thanks for helping. gift-quest stays small on purpose. It is one practice-quest app that a person can fork, fill with their own quests and deploy in an afternoon.

## Good changes

- Bug fixes, with a way to reproduce the bug.
- Accessibility and phone-layout fixes.
- New content packs under `examples/`, written in your own words.
- Docs that make forking and deploying easier.

Please open an issue before a large feature so we can agree on the shape first.

## Before you open a pull request

```bash
npm ci
npm run lint
npm run verify:upload
npm test
npm run build
```

All five must pass.

## Content rules

- Write lessons and quizzes in your own words. Do not paste text from a manufacturer's manual or website. Link to the official page instead.
- Embed videos with the YouTube player and credit the title and creator. Never commit video files.
- Keep real names, addresses, travel plans and private links out of the repo. Put personal touches in your own fork's config.
- Never commit `.env*` files, passcodes or tokens.

## Licence

By contributing you agree that your contribution is licensed under the MIT License in `LICENSE`.
