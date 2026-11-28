// One place to learn: home links only to the Academy, /guide lands on the
// Academy, and the Academy carries the cheat sheet, quest lessons and videos.
// usage: MQ_PASSCODE=… node scripts/proof/one-academy.mjs <base> <outDir>
import assert from "node:assert/strict";
import { phone, shotter, signIn } from "./lib.mjs";

const [base, out] = process.argv.slice(2);
const shot = shotter(out);
const { browser, page } = await phone();
await signIn(page, base, process.env.MQ_PASSCODE);
const links = await page.$$eval(".hero-links a", (as) => as.map((a) => a.textContent.trim()));
assert.ok(!links.some((t) => /guide/i.test(t)), `home still links a guide: ${links}`);
assert.ok(links.some((t) => /Academy/.test(t)), `no Academy link: ${links}`);
console.log("✔ home links:", links.join(" | "));
await page.goto(`${base}/guide`);
await page.waitForURL(/\/learn$/);
console.log("✔ /guide ->", new URL(page.url()).pathname);
await page.click("#cheats summary");
assert.equal(await page.$$eval("#cheats .cheat", (e) => e.length), 11);
await shot(page, "01-academy-cheats");
console.log("✔ cheat sheet: 11 basics");
const tiles = page.locator("#quest-lessons .lesson-tile:visible");
assert.equal(await tiles.count(), 8);
await page.locator("#quest-lessons").scrollIntoViewIfNeeded();
await shot(page, "02-quest-lessons");
await tiles.nth(4).click();
await page.waitForURL(/\/quest\/q5-gopuram/);
await page.waitForSelector("#learn:visible");
console.log("✔ quest tile 5 ->", new URL(page.url()).pathname, "| lesson:", await page.locator("#learn:visible h2").innerText());
await page.goto(`${base}/learn`);
await page.locator("#more-h").scrollIntoViewIfNeeded();
assert.ok((await page.$$eval(".videos a", (e) => e.length)) >= 3);
await shot(page, "03-watch-more");
console.log("✔ watch-more videos present");
await browser.close();
