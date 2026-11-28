// Academy journey at 412x915: map, a lesson finished by ticking, a lesson
// finished by acing the quiz, level progress, home card; with page audits.
// usage: node scripts/proof/academy.mjs <base> <outDir>
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { phone, shotter, signIn } from "./lib.mjs";

const [base, out] = process.argv.slice(2);
const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const shot = shotter(out);
const { browser, page } = await phone();
let failures = 0;
async function audit(name) {
  const r = await page.evaluate(async (src) => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    const small = [...document.querySelectorAll("button, a, label")]
      .filter((el) => el.offsetParent !== null && !el.closest(".gate-form"))
      .filter((el) => el.getBoundingClientRect().height < 44)
      .map((el) => `${el.tagName.toLowerCase()}"${el.textContent.trim().slice(0, 20)}"`);
    if (!window.axe) (0, eval)(src);
    const res = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] });
    return { overflow, small, axe: res.violations.map((v) => `${v.id}(${v.nodes.length})`) };
  }, axeSrc);
  const ok = r.overflow <= 0 && !r.small.length && !r.axe.length;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: overflow=${r.overflow} small=${r.small.join("; ") || 0} axe=${r.axe.join(" | ") || 0}`);
}

await signIn(page, base, process.env.MQ_PASSCODE);
await page.waitForSelector(".academy-card");
console.log("home academy card:", await page.$eval(".academy-card", (e) => e.innerText.replace(/\s+/g, " ")));
await page.click(".academy-card");
await page.waitForSelector(".levels");
await shot(page, "01-academy-map");
await audit("academy map");
console.log("levels:", await page.$$eval(".level-head h2", (e) => e.map((x) => x.textContent).join(" | ")));
console.log("lessons:", await page.$$eval(".lesson-tile", (e) => e.length));

await page.click(".lesson-tile >> nth=0");
await page.waitForSelector(".checklist");
await shot(page, "02-lesson-meet-your-4p");
await audit("lesson 1");
for (const b of await page.$$(".check-items label")) await b.click();
await page.waitForSelector(".check-done");
console.log("lesson 1 by ticking:", await page.$eval(".pill", (e) => e.textContent));

await page.click(".next-quest");
await page.waitForURL(/first-recording/);
const quiz = page.locator(".quiz:visible");
await quiz.scrollIntoViewIfNeeded();
for (let k = 0; k < 2; k++) {
  await quiz.locator(".quiz-option").first().click();
  await quiz.locator(".quiz-why .btn").click();
}
await quiz.locator(".quiz-result").waitFor();
await page.waitForTimeout(300);
await shot(page, "03-lesson-2-quiz-aced");
console.log("lesson 2 quiz:", await quiz.locator(".quiz-result").textContent());

await page.goto(`${base}/learn`);
await page.waitForSelector(".levels");
const starter = await page.$eval(".level .pill", (e) => e.textContent);
console.log("starter level progress:", starter);
assert.equal(starter, "2/4");
assert.equal(await page.$$eval(".lesson-tile.is-done", (e) => e.length), 2);
await shot(page, "04-academy-progress");
await page.goto(`${base}/learn/colour`);
await page.waitForSelector(".checklist");
await shot(page, "05-pro-lesson-colour");
await audit("pro lesson");
await page.goto(base);
await page.waitForSelector(".academy-card");
const card = await page.$eval(".academy-card", (e) => e.innerText.replace(/\s+/g, " "));
console.log("home academy card after:", card);
assert.match(card, /2\/15/);
const stars = await page.$eval(".stars-chip", (e) => e.textContent);
console.log("quest quiz stars unaffected:", stars);
assert.match(stars, /0\/24/);
await shot(page, "06-home");
await audit("home");
console.log(failures ? `${failures} audits failed` : "all audits pass");
await browser.close();
process.exit(failures ? 1 : 0);
