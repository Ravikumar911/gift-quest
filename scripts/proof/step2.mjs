// Step 2 proof: scoreboard, locked/open/done states, badges, confetti, reward.
// usage: node scripts/proof/step2.mjs <nov26> <dec3> <dec10> <outDir> <clip>
import { phone, shotter, signIn } from "./lib.mjs";

const [nov26, dec3, dec10, out, clip] = process.argv.slice(2);
const shot = shotter(out);
const { browser, page } = await phone();

async function upload(questId, confettiShot) {
  await page.setInputFiles(`#${questId} input[type=file]`, clip);
  await page.waitForSelector(`#${questId} .up-done`, { timeout: 90000 });
  if (confettiShot) {
    await page.waitForTimeout(350);
    await shot(page, confettiShot);
  }
  await page.waitForSelector(`#${questId}.is-done`, { timeout: 15000 });
}
const score = () => page.$eval(".score", (e) => e.innerText.replace(/\s+/g, " "));
const states = () => page.$$eval(".quest", (els) => els.map((e) => e.className.match(/is-(locked|open|done)/)[1]).join(","));

await signIn(page, nov26, process.env.MQ_PASSCODE);
await shot(page, "01-nov26-fresh");
console.log("nov26:", await score(), "|", await states());

await page.goto(dec3);
await page.waitForSelector(".home");
for (const q of ["q1-unbox", "q2-zoom", "q3-voice"]) await upload(q);
await page.evaluate(() => window.scrollTo(0, 0));
await shot(page, "02-dec3-three-done");
console.log("dec3 before boss:", await score(), "|", await states());
await page.locator("#q4-first-clip").scrollIntoViewIfNeeded();
await upload("q4-first-clip", "03-dec3-boss-confetti");
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(2500);
await shot(page, "04-dec3-week1-badge");
console.log("dec3 after boss:", await score(), "|", await states());

await page.goto(dec10);
await page.waitForSelector(".home");
for (const q of ["q5-gopuram", "q6-carving", "q7-track"]) await upload(q);
await page.locator("#q8-temple-story").scrollIntoViewIfNeeded();
await upload("q8-temple-story", "05-dec10-final-boss-confetti");
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(2500);
await shot(page, "06-dec10-reward-unlocked");
await shot(page, "07-dec10-full", { fullPage: true });
console.log("dec10:", await score(), "|", await states());
await browser.close();
