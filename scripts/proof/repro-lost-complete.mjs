// Repro: the upload completes on the server but the phone never gets the answer.
// usage: node scripts/proof/repro-lost-complete.mjs <base> <fakeBlobUrl> <clip>
import { phone, signIn } from "./lib.mjs";

const [base, fake, clip] = process.argv.slice(2);
await fetch(`${fake}/__fault`, { method: "POST", body: JSON.stringify({ loseCompleteResponse: 1 }) });
const { browser, page } = await phone();
await signIn(page, base, process.env.MQ_PASSCODE);
await page.setInputFiles("#q1-unbox input[type=file]", clip);
await page.waitForSelector("#q1-unbox .up-error, #q1-unbox .up-done", { timeout: 120000 });
console.log("after lost response:", await page.$eval("#q1-unbox .uploader", (e) => e.innerText.replace(/\s+/g, " ")));
for (let i = 1; i <= 3; i++) {
  const retry = await page.$("#q1-unbox .up-error .btn-primary");
  if (!retry) break;
  await retry.click();
  await page.waitForSelector("#q1-unbox .up-error, #q1-unbox .up-done", { timeout: 120000 });
  console.log(`retry ${i}:`, await page.$eval("#q1-unbox .uploader", (e) => e.innerText.replace(/\s+/g, " ")));
}
const stored = await (await fetch(`${fake}/?prefix=videos/q1-unbox/`, { headers: { authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` } })).json();
console.log("videos on server:", stored.blobs.map((b) => `${b.pathname} ${b.size}B`));
await page.reload();
await page.waitForSelector(".home");
const listed = await page.$$eval("#q1-unbox .uploads li", (l) => l.length);
const cls = await page.$eval("#q1-unbox", (e) => e.className);
console.log("Q1 card after reload:", cls, "| uploads listed:", listed);
await browser.close();
const recovered = stored.blobs.length === 1 && listed === 1 && cls.includes("is-done");
console.log(recovered ? "PASS: one clip stored, Retry recovered it" : "FAIL: clip lost or Retry stuck");
process.exit(recovered ? 0 : 1);
