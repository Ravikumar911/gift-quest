// Learning journey at 412x915: warm-up checklist, quest page, quiz stars,
// persistence across reloads, plus overflow / tap-target / axe checks.
// usage: node scripts/proof/learn.mjs <base> <outDir>
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { phone, shotter, signIn } from "./lib.mjs";
import assert from "node:assert/strict";

const [base, out] = process.argv.slice(2);
const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const shot = shotter(out);
const { browser, page } = await phone();
let failures = 0;
async function audit(name) {
  const r = await page.evaluate(async (src) => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    const small = [...document.querySelectorAll("button, a, label")]
      .filter((el) => el.offsetParent !== null && !el.closest(".guide-toc, .step-nav, .gate-form"))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.height < 44)
      .map(({ el, r }) => `${el.tagName.toLowerCase()}"${el.textContent.trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (!window.axe) (0, eval)(src);
    const res = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] });
    return { overflow, small, axe: res.violations.map((v) => `${v.id}(${v.nodes.length}): ${v.nodes[0]?.target}`) };
  }, axeSrc);
  const ok = r.overflow <= 0 && !r.small.length && !r.axe.length;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: overflow=${r.overflow} small=${r.small.join("; ") || 0} axe=${r.axe.join(" | ") || 0}`);
}

await signIn(page, base, process.env.MQ_PASSCODE);
await page.waitForSelector(".warmup-card");
assert.match(await page.$eval(".stars-chip", (e) => e.textContent), /0\/24/);
await shot(page, "01-home-warmup-card");
await audit("home");

await page.click(".warmup-card");
await page.waitForSelector(".checklist");
await shot(page, "02-warmup-empty");
await audit("warmup");
const boxes = await page.$$(".check-items label");
for (const b of boxes) await b.click();
await page.waitForSelector(".check-done");
await page.waitForTimeout(300);
await shot(page, "03-warmup-all-ticked-confetti");
await page.reload();
await page.waitForSelector(".check-done");
console.log("warm-up: all 6 ticked, survives reload:", await page.$eval(".pill", (e) => e.textContent));

await page.goto(base);
await page.waitForSelector(".warmup-card.is-done");
console.log("home warm-up card:", await page.$eval(".warmup-card", (e) => e.innerText.replace(/\s+/g, " ")));
await page.click("#q1-unbox .howto");
await page.waitForSelector(".quest-page .checklist");
await shot(page, "04-quest1-learn");
await audit("quest1");
const steps = await page.$$("#learn .check-items label");
await steps[0].click();
await steps[1].click();
console.log("quest 1 steps ticked:", await page.$eval("#learn .pill", (e) => e.textContent));

await page.locator("#quiz").scrollIntoViewIfNeeded();
await shot(page, "05-quiz-question");
const answers = [1, 0, 1];
for (let k = 0; k < 3; k++) {
  await page.click(`#quiz .quiz-option >> nth=${answers[k]}`);
  await page.waitForSelector("#quiz .quiz-why");
  if (k === 0) { await page.locator("#quiz").scrollIntoViewIfNeeded(); await shot(page, "06-quiz-feedback"); }
  await page.click("#quiz .quiz-why .btn");
}
await page.waitForSelector("#quiz .quiz-result");
await page.waitForTimeout(300);
await page.locator("#quiz").scrollIntoViewIfNeeded();
await shot(page, "07-quiz-perfect");
console.log("quiz result:", await page.$eval("#quiz .quiz-result", (e) => e.textContent));
await page.locator("#try").scrollIntoViewIfNeeded();
await shot(page, "08-quest1-shoot-locked");
console.log("shoot section:", await page.$eval("#try", (e) => e.innerText.replace(/\s+/g, " ").slice(0, 120)));
await audit("quest1-after-quiz");

await page.goto(base);
await page.waitForSelector(".stars-chip");
const chip = await page.$eval(".stars-chip", (e) => e.textContent);
console.log("home stars after quiz:", chip);
assert.match(chip, /3\/24/);
await page.goto(`${base}/quest/q8-temple-story`);
await page.waitForSelector(".quest-page");
await shot(page, "09-quest8-boss-page");
await audit("quest8");
const nf = await page.goto(`${base}/quest/nope`);
console.log("unknown quest ->", nf.status());
console.log(failures ? `${failures} audits failed` : "all audits pass");
await browser.close();
process.exit(failures ? 1 : 0);
