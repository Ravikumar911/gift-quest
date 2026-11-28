// End-to-end check of a deployed site, then clean up the test data.
// usage: BASE=https://… MQ_PASSCODE=… MQ_REVIEW_TOKEN=… CLIP=clip.mp4 OUT=dir node scripts/proof/live.mjs
// Needs test mode (MQ_UNLOCK_ALL_UNTIL in the future) before the quests open.
import { phone, shotter, signIn } from "./lib.mjs";

const { BASE, CLIP, OUT = "live-shots" } = process.env;
const T = process.env.MQ_REVIEW_TOKEN;
const shot = shotter(OUT);
const api = (path, init = {}) =>
  fetch(`${BASE}${path}`, { ...init, headers: { authorization: `Bearer ${T}`, "content-type": "application/json", ...init.headers } });
const step = (msg) => console.log(`✔ ${msg}`);
const fail = (msg) => { console.error(`✘ ${msg}`); process.exit(1); };

const before = await (await api("/api/review/submissions")).json();
step(`review API reachable, ${before.submissions.length} existing uploads`);
const nobody = await fetch(`${BASE}/api/review/submissions`);
if (nobody.status !== 401) fail(`review API without token gave ${nobody.status}`);
step("review API without token -> 401");

const { browser, page } = await phone();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(BASE);
await page.fill("#passcode", "definitely-wrong");
await page.click("button[type=submit]");
await page.waitForSelector("#gate-error");
step("wrong passcode rejected");
await signIn(page, BASE, process.env.MQ_PASSCODE);
step("signed in with the real passcode");
const q1 = await page.$eval("#q1-unbox", (e) => e.className);
if (!q1.includes("is-open")) fail(`Q1 not open (test mode off?): ${q1}`);
await shot(page, "01-live-home");

await page.setInputFiles("#q1-unbox input[type=file]", CLIP);
await page.waitForSelector("#q1-unbox .up-live", { timeout: 30000 });
const t0 = Date.now();
await page.waitForSelector("#q1-unbox .up-done, #q1-unbox .up-error", { timeout: 180000 });
if (await page.$("#q1-unbox .up-error")) {
  await shot(page, "xx-upload-error");
  fail(`upload failed: ${await page.$eval("#q1-unbox .up-error", (e) => e.innerText)}`);
}
step(`uploaded through the UI to private Blob in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await page.waitForSelector("#q1-unbox.is-done", { timeout: 20000 });
await page.reload();
await page.waitForSelector("#q1-unbox .uploads li");
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await shot(page, "02-live-uploaded");
step(`card after reload: ${await page.$eval("#q1-unbox .uploads li", (e) => e.innerText.replace(/\s+/g, " "))}`);
step(`score: ${await page.$eval(".ring-label", (e) => e.innerText.replace(/\s+/g, " "))}`);

const list = await (await api(`/api/review/submissions?since=${encodeURIComponent(before.nextSince)}`)).json();
const sub = list.submissions.find((s) => s.questId === "q1-unbox");
if (!sub) fail("new upload not listed by the review API");
step(`review API lists it: ${sub.filename}, ${sub.sizeBytes} bytes, ${sub.durationSec}s`);
const dl = await fetch(sub.downloadUrl);
const bytes = Buffer.from(await dl.arrayBuffer());
if (!dl.ok || bytes.length !== sub.sizeBytes) fail(`signed download: ${dl.status}, ${bytes.length} bytes`);
step(`signed download works: ${dl.status} ${dl.headers.get("content-type")} ${bytes.length} bytes, host ${new URL(sub.downloadUrl).host}`);
const unsigned = await fetch(sub.downloadUrl.split("?")[0]);
step(`same URL without signature -> ${unsigned.status}`);
if (unsigned.ok) fail("private blob readable without signature!");

const fb = await api("/api/review/feedback", { method: "POST", body: JSON.stringify({ questId: "q1-unbox", stars: 5, text: "Live test from the coach API ✨ (this will be removed)", submissionId: sub.id }) });
if (fb.status !== 201) fail(`feedback POST ${fb.status}`);
await page.reload();
await page.waitForSelector("#q1-unbox .coach");
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await shot(page, "03-live-feedback");
step("coach feedback shows on the card");

await page.goto(`${BASE}/guide`);
await page.waitForURL(/\/learn$/); await page.waitForSelector("#cheats");
await page.waitForTimeout(800);
await shot(page, "04-live-academy");
step("old guide link opens the Academy");

// cleanup
const d1 = await (await api(`/api/review/submissions?id=${encodeURIComponent(sub.id)}`, { method: "DELETE" })).json();
const d2 = await (await api("/api/review/feedback?questId=q1-unbox", { method: "DELETE" })).json();
step(`cleanup deleted ${d1.deleted?.length ?? 0} upload files + ${d2.deleted?.length ?? 0} feedback records`);
const after = await (await api("/api/review/submissions")).json();
await page.goto(BASE);
await page.waitForSelector(".home");
const score = await page.$eval(".ring-label", (e) => e.innerText.replace(/\s+/g, " "));
await shot(page, "05-live-clean");
step(`after cleanup: ${after.submissions.length} uploads, score ${score}, coach panels ${await page.$$eval(".coach", (e) => e.length)}`);
if (errors.length) console.log("page errors:", errors);
await browser.close();
