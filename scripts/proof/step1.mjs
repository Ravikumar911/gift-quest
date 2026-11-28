// Step 1 proof: guarded token route, direct multipart upload with progress,
// transient part failures absorbed, pause/offline + resume, records saved.
// usage: node scripts/proof/step1.mjs <base> <fakeBlobUrl> <outDir> <smallClip> <bigClip>
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { phone, shotter, signIn } from "./lib.mjs";

const [base, fake, out, small, big] = process.argv.slice(2);
const shot = shotter(out);
const fault = (f) => fetch(`${fake}/__fault`, { method: "POST", body: JSON.stringify(f) });
const tokenEvent = (questId, pathname) => JSON.stringify({
  type: "blob.generate-client-token",
  payload: { pathname, clientPayload: JSON.stringify({ questId }), multipart: true },
});

// 1. token route without a cookie
let r = await fetch(`${base}/api/upload`, { method: "POST", headers: { "content-type": "application/json" }, body: tokenEvent("q1-unbox", "videos/q1-unbox/a.mp4") });
console.log("token route, no cookie ->", r.status, (await r.json()).error);

const { browser, context, page } = await phone();
await signIn(page, base, process.env.MQ_PASSCODE);

// 2. token route with cookie: locked quest, bad path, ok
const call = (q, p) => page.evaluate(async ([body]) => {
  const res = await fetch("/api/upload", { method: "POST", headers: { "content-type": "application/json" }, body });
  const j = await res.json();
  return `${res.status} ${j.error ?? (j.clientToken ? "clientToken issued" : "")}`;
}, [tokenEvent(q, p)]);
console.log("locked quest q4   ->", await call("q4-first-clip", "videos/q4-first-clip/a-abcdefghijkl.mp4"));
console.log("wrong prefix      ->", await call("q1-unbox", "videos/q2-zoom/a-abcdefghijkl.mp4"));
console.log("no random part    ->", await call("q1-unbox", "videos/q1-unbox/a.mp4"));
console.log("path traversal    ->", await call("q1-unbox", "videos/q1-unbox/../x.mp4"));
console.log("open quest q1     ->", await call("q1-unbox", "videos/q1-unbox/a-abcdefghijkl.mp4"));

const cdp = await context.newCDPSession(page);
const throttle = (bps) => cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 20, downloadThroughput: -1, uploadThroughput: bps });

// 3. small clip to Q1 (shrink screenshot on the way)
await page.setInputFiles("#q1-unbox input[type=file]", small);
await page.waitForSelector("#q1-unbox .up-live:has-text('Shrinking')", { timeout: 20000 });
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await shot(page, "00-q1-shrinking");
await page.waitForSelector("#q1-unbox .up-done", { timeout: 60000 });
await page.waitForSelector("#q1-unbox .uploads li");
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await shot(page, "01-q1-uploaded");

// 4. big clip to Q2, throttled, with 2 injected part failures
await fault({ failParts: 2 });
await throttle(160 * 1024);
await page.setInputFiles("#q2-zoom input[type=file]", big);
await page.waitForSelector("#q2-zoom .up-live:has-text('Uploading')", { timeout: 60000 });
await page.waitForFunction(() => {
  const el = document.querySelector("#q2-zoom [role=progressbar]");
  return el && Number(el.getAttribute("aria-valuenow")) >= 35;
}, null, { timeout: 60000 });
await page.locator("#q2-zoom").scrollIntoViewIfNeeded();
await shot(page, "02-q2-progress");
await page.waitForSelector("#q2-zoom .up-done", { timeout: 120000 });
await shot(page, "03-q2-done");

// 5. Q3: the server stops answering mid-part; the stall watchdog notices,
//    shows "Reconnecting…", and the part is re-sent automatically.
await fault({ stallParts: 1 });
await throttle(-1);
await page.setInputFiles("#q3-voice input[type=file]", big);
await page.waitForSelector("#q3-voice .up-live:has-text('Reconnecting')", { timeout: 90000 });
await page.locator("#q3-voice").scrollIntoViewIfNeeded();
await shot(page, "04-q3-stalled-reconnecting");
await page.waitForSelector("#q3-voice .up-done", { timeout: 90000 });
await page.waitForSelector("#q3-voice .uploads li");
console.log("q3 recovered from a stalled part");

// 6. Q1 second take: pause mid-upload, then Retry continues the same upload
await throttle(100 * 1024);
await page.click("#q1-unbox .up-done .link-btn"); // "Upload another take" opens the picker
await page.setInputFiles("#q1-unbox input[type=file]", big);
await page.waitForSelector("#q1-unbox .up-live:has-text('Uploading')", { timeout: 60000 });
await page.waitForFunction(() => Number(document.querySelector("#q1-unbox [role=progressbar]")?.getAttribute("aria-valuenow")) >= 30, null, { timeout: 60000 });
await page.click("#q1-unbox .up-live .link-btn"); // Pause
await page.waitForSelector("#q1-unbox .up-error");
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await shot(page, "05-q1-paused-retry");
await throttle(-1);
await page.click("#q1-unbox .up-error .btn-primary"); // Retry
await page.waitForSelector("#q1-unbox .up-done", { timeout: 90000 });
await shot(page, "06-q1-retried-done");
console.log("pause + retry ok");

await page.reload();
await page.waitForSelector(".home");
await shot(page, "07-after-reload", { fullPage: true });
const listed = await page.$$eval(".uploads li", (els) => els.map((e) => e.textContent.trim()));
console.log("listed after reload:", listed);

// 7. what landed in the store: 360p, small, private
const probe = (f) => execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height:format=duration", "-of", "csv=p=0", f]).toString().trim().replace(/\n/g, " ");
const store = process.env.FAKE_BLOB_DIR || ".fake-blob";
const meta = JSON.parse(readFileSync(`${store}/meta.json`, "utf8"));
for (const f of [small, big]) console.log("source", f.split("/").pop(), (statSync(f).size / 1e6).toFixed(1), "MB", probe(f));
for (const m of Object.values(meta).filter((m) => m.pathname.startsWith("videos/"))) {
  console.log("stored", m.pathname, (m.size / 1e6).toFixed(2), "MB", m.contentType, m.access, "|", probe(`${store}/objects/${m.pathname}`));
}
console.log("records", Object.keys(meta).filter((k) => k.startsWith("submissions/")));
await browser.close();
