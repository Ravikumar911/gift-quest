// Step 0 proof: gate, wrong passcode, signed-in home (locked + open cards).
// usage: node scripts/proof/step0.mjs <baseUrlToday> <baseUrlDec2> <outDir>
import { phone, shotter, signIn } from "./lib.mjs";

const [today, dec2, out] = process.argv.slice(2);
const pass = process.env.MQ_PASSCODE;
const shot = shotter(out);
const { browser, page } = await phone();

await page.goto(today);
await page.waitForSelector(".gate h1");
await shot(page, "01-gate");
await page.fill("#passcode", "nope");
await page.click("button[type=submit]");
await page.waitForSelector("#gate-error");
await shot(page, "02-wrong-passcode");

await signIn(page, today, pass);
await shot(page, "03-home-before-quests-all-locked", { fullPage: true });
const cookies = await page.context().cookies();
console.log("cookie", JSON.stringify(cookies.map(({ name, httpOnly, secure, sameSite, expires }) =>
  ({ name, httpOnly, secure, sameSite, days: Math.round((expires * 1000 - Date.now()) / 864e5) }))));

// Same cookie works on the second server (same secret), which fakes Wed 2 Dec IST.
const p2 = page.context();
await p2.addCookies(cookies.map((c) => ({ ...c, domain: new URL(dec2).hostname })));
await page.goto(dec2);
await page.waitForSelector(".home");
await shot(page, "04-home-dec2-three-open", { fullPage: true });
const states = await page.$$eval(".quest", (els) => els.map((e) => `${e.querySelector("h2").textContent}:${e.className.includes("is-open") ? "open" : "locked"}`));
console.log("states", states.join(" | "));

// A tampered cookie (one character of the signature changed) is rejected.
const ctx = page.context();
const good = (await ctx.cookies()).find((c) => c.name === "gq_session");
const bad = good.value.slice(0, -1) + (good.value.endsWith("A") ? "B" : "A");
await ctx.addCookies([{ ...good, value: bad }]);
await page.goto(dec2);
await page.waitForSelector(".gate");
console.log("tampered cookie -> gate ok");
await ctx.addCookies([good]);
await page.goto(dec2);
await page.waitForSelector(".home");

// Sign out returns to the gate.
await page.click(".logout button");
await page.waitForSelector(".gate");
console.log("signed out ok");
await browser.close();
