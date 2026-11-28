// Step 3 proof: review API (auth, since, signed downloads, feedback) + coach panel.
// usage: node scripts/proof/step3.mjs <base> <outDir> <clip>   (env MQ_REVIEW_TOKEN, MQ_PASSCODE)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { phone, shotter, signIn } from "./lib.mjs";

const [base, out, clip] = process.argv.slice(2);
const shot = shotter(out);
const T = process.env.MQ_REVIEW_TOKEN;
const api = (path, init = {}, token = T) =>
  fetch(`${base}${path}`, { ...init, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), "content-type": "application/json", ...init.headers } });

let r = await api("/api/review/submissions", {}, null);
console.log("GET no token        ->", r.status);
r = await api("/api/review/submissions", {}, "wrong-token-wrong-token-1234");
console.log("GET wrong token     ->", r.status);
r = await api("/api/review/submissions?since=yesterday");
console.log("GET bad since       ->", r.status, (await r.json()).error);

r = await api("/api/review/submissions");
const all = await r.json();
console.log("GET all             ->", r.status, all.submissions.length, "submissions, nextSince", all.nextSince);
const first = all.submissions[0];
console.log("  sample:", JSON.stringify({ ...first, downloadUrl: first.downloadUrl.replace(/(delegation|signature)=[^&]+/g, "$1=…") }));

// signed download works; the same URL without its signature does not
const dl = await fetch(first.downloadUrl);
if (!dl.ok) throw new Error(`download failed ${dl.status} ${await dl.text()}`);
const bytes = Buffer.from(await dl.arrayBuffer());
writeFileSync("/tmp/review-dl.mp4", bytes);
const probe = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height", "-of", "csv=p=0", "/tmp/review-dl.mp4"]).toString().trim();
console.log("download signed URL ->", dl.status, dl.headers.get("content-type"), bytes.length, "bytes,", probe);
const u = new URL(first.downloadUrl);
u.searchParams.delete("vercel-blob-signature");
u.searchParams.delete("vercel-blob-delegation");
console.log("download unsigned   ->", (await fetch(u)).status);

r = await api(`/api/review/submissions?since=${encodeURIComponent(all.nextSince)}`);
console.log("GET since=nextSince ->", r.status, (await r.json()).submissions.length, "new");

r = await api("/api/review/feedback", { method: "POST", body: JSON.stringify({ questId: "q9", stars: 7, text: "" }) });
console.log("POST invalid        ->", r.status, JSON.stringify((await r.json()).details));
r = await api("/api/review/feedback", { method: "POST", body: JSON.stringify({ questId: "q1-unbox", stars: 4, text: "hi" }) }, null);
console.log("POST no token       ->", r.status);

const fb = [
  ["q1-unbox", 4, "Lovely first clip! Steady hands 👏 Next time hold the opening shot 2 seconds longer before you move."],
  ["q4-first-clip", 5, "BOSS cleared! The wide → close-up cut is chef's kiss. Try a whip-pan between shots next time for extra energy."],
  ["q8-temple-story", 5, "Your tower tilt is silky smooth and the carving push-in tells a story. You earned that reward 🎁"],
];
for (const [questId, stars, text] of fb) {
  r = await api("/api/review/feedback", { method: "POST", body: JSON.stringify({ questId, stars, text, submissionId: all.submissions.find((s) => s.questId === questId)?.id }) });
  const j = await r.json();
  console.log("POST feedback       ->", r.status, j.questId, `${j.stars}★`, j.createdAt);
}
// newer feedback for a quest replaces the older one on the card
await api("/api/review/feedback", { method: "POST", body: JSON.stringify({ questId: "q2-zoom", stars: 2, text: "first draft" }) });
await api("/api/review/feedback", { method: "POST", body: JSON.stringify({ questId: "q2-zoom", stars: 3, text: "Good zoom! Keep the subject centred when you switch to 3x so it doesn't jump." }) });

const { browser, page } = await phone();
await signIn(page, base, process.env.MQ_PASSCODE);
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await shot(page, "01-coach-q1-q2");
console.log("q2 card shows:", await page.$eval("#q2-zoom .coach", (e) => e.innerText.replace(/\s+/g, " ")));
await page.locator("#q4-first-clip .coach").scrollIntoViewIfNeeded();
await shot(page, "02-coach-boss");
await page.locator("#q7-track").scrollIntoViewIfNeeded();
await shot(page, "03-coach-waiting-and-final");

// a new upload shows up for the reviewer via ?since=
await page.setInputFiles("#q6-carving input[type=file]", clip);
await page.waitForSelector("#q6-carving .up-done", { timeout: 90000 });
r = await api(`/api/review/submissions?since=${encodeURIComponent(all.nextSince)}`);
const fresh = await r.json();
console.log("after new upload    ->", fresh.submissions.length, "new:", fresh.submissions.map((s) => `${s.questId}/${s.filename}`).join(", "));
await browser.close();
