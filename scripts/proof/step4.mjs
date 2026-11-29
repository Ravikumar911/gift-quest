// Step 4 proof: phone pass at 412x915. Every state gets a screenshot plus
// automated checks: no horizontal scroll, tap targets >= 44px, axe (WCAG 2 AA).
// usage: node scripts/proof/step4.mjs <nov26> <dec3> <outDir> <clip15s> <clip40s> <notVideo>
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { phone, shotter, signIn } from "./lib.mjs";

const [nov26, dec3, out, clip15, clip40, notVideo] = process.argv.slice(2);
const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const shot = shotter(out);
const { browser, page } = await phone();
let failures = 0;

async function audit(name) {
  const r = await page.evaluate(async (src) => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    const small = [...document.querySelectorAll("button, a, input:not([type=file]):not([hidden])")]
      .filter((el) => el.offsetParent !== null)
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.height < 44 || r.width < 44)
      .map(({ el, r }) => `${el.tagName.toLowerCase()}"${el.textContent.trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (!window.axe) (0, eval)(src);
    const res = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], rules: { "color-contrast": { enabled: true } } });
    return { overflow, small, axe: res.violations.map((v) => `${v.id}(${v.nodes.length}): ${v.nodes[0]?.target}`) };
  }, axeSrc);
  const ok = r.overflow <= 0 && r.small.length === 0 && r.axe.length === 0;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: overflow=${r.overflow}px small-targets=${r.small.length ? r.small.join("; ") : 0} axe=${r.axe.length ? r.axe.join(" | ") : 0}`);
}
async function step(name, opts) { await shot(page, name, opts); await audit(name); }

await page.goto(nov26);
await page.waitForSelector(".gate h1");
await step("01-gate");
await page.fill("#passcode", "wrong");
await page.click("button[type=submit]");
await page.waitForSelector("#gate-error");
await step("02-gate-wrong");
await signIn(page, nov26, process.env.MQ_PASSCODE);
await step("03-nov26-before-start", { fullPage: true });

await page.goto(dec3);
await page.waitForSelector(".home");
await step("04-dec3-today-boss");

await page.setInputFiles("#q2-zoom input[type=file]", notVideo);
await page.waitForSelector("#q2-zoom .up-error");
await page.locator("#q2-zoom").scrollIntoViewIfNeeded();
await step("05-not-a-video");

await page.setInputFiles("#q1-unbox input[type=file]", clip15);
await page.waitForSelector("#q1-unbox .up-live");
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await step("06-shrinking");
await page.waitForSelector("#q1-unbox .up-done", { timeout: 90000 });
await page.setInputFiles("#q3-voice input[type=file]", clip40);
await page.waitForSelector("#q3-voice .up-done", { timeout: 120000 });
await page.reload();
await page.waitForSelector(".home");
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await step("07-length-hints");

await fetch(`${dec3}/api/review/feedback`, {
  method: "POST",
  headers: { authorization: `Bearer ${process.env.MQ_REVIEW_TOKEN}`, "content-type": "application/json" },
  body: JSON.stringify({ questId: "q3-voice", stars: 4, text: "Your voice is crystal clear with the Mic Mini 2 🎙️ Trim it to ~20s next time and it's perfect." }),
});
await page.reload();
await page.waitForSelector("#q3-voice .coach");
await page.locator("#q3-voice").scrollIntoViewIfNeeded();
await step("08-coach-feedback");
await page.click(".hero-links .btn-primary").catch(() => {});
await page.evaluate(() => window.scrollTo(0, 0));
await step("09-dec3-full", { fullPage: true });

await page.goto(`${dec3}/nope`);
await step("10-not-found");
console.log(failures ? `${failures} state(s) failed` : "all states pass");
await browser.close();
process.exit(failures ? 1 : 0);
