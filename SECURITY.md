# Security

## Reporting a vulnerability

Please report security problems privately. Use GitHub's **Report a vulnerability** button on the repository's Security tab. Do not open a public issue.

Include what you found, how to reproduce it, and which version or commit you tested.

## Never post secrets

Do not paste passcodes, cookie secrets, review tokens, Blob tokens or signed download links into issues, pull requests or discussions. A bug report about the passcode gate or the review API only needs the steps, never the values. If you leaked a value by accident, rotate it in your hosting provider and redeploy. Changing `MQ_PASSCODE` also signs everyone out.

## What the app protects

- The passcode gate keeps the quest site private. The passcode is checked on the server with a constant-time compare.
- The session cookie is httpOnly, SameSite=Lax, Secure in production, and signed with HMAC-SHA256.
- Clips live in a **private** Vercel Blob store. The coach API hands out signed download links that expire after 24 hours.
- The coach API needs `Authorization: Bearer $MQ_REVIEW_TOKEN`.
- Pages are served with `robots: noindex` so search engines skip a fork until its owner opts in.
