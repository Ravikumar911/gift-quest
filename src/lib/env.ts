import "server-only";

function required(name: string, minLength = 1): string {
  const v = process.env[name];
  if (!v || v.length < minLength) {
    throw new Error(
      `${name} is not set${minLength > 1 ? ` (needs at least ${minLength} characters)` : ""}. ` +
        `Add it in Vercel → Project → Settings → Environment Variables, or in .env.local.`,
    );
  }
  return v;
}

export const env = {
  passcode: () => required("MQ_PASSCODE"),
  cookieSecret: () => required("MQ_COOKIE_SECRET", 32),
  reviewToken: () => required("MQ_REVIEW_TOKEN", 24),
};
