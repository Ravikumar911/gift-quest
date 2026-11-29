// Live: upload a clip with sound through the phone UI, let the coach bot measure it,
// post a bot note, check it shows on the quest card, then delete everything.
import { phone, shotter, signIn } from "./lib.mjs";
import { execFileSync } from "node:child_process";
const { BASE, CLIP, OUT = "coach-shots" } = process.env;
const T = process.env.MQ_REVIEW_TOKEN;
const shot = shotter(OUT);
const api = (p, i = {}) => fetch(`${BASE}${p}`, { ...i, headers: { authorization: `Bearer ${T}`, "content-type": "application/json" } });
const step = (m) => console.log(`✔ ${m}`);
const fail = (m) => { console.error(`✘ ${m}`); process.exit(1); };
const { browser, page } = await phone();
await signIn(page, BASE, process.env.MQ_PASSCODE);
await page.setInputFiles("#q1-unbox input[type=file]", CLIP);
await page.waitForSelector("#q1-unbox .up-done, #q1-unbox .up-error", { timeout: 180000 });
if (await page.$("#q1-unbox .up-error")) fail("upload failed: " + (await page.$eval("#q1-unbox .up-error", (e) => e.innerText)));
step("clip with sound uploaded through the phone UI");
const run = (args, extra = {}) => execFileSync("node", ["../review.mjs", ...args], { env: { ...process.env, ...extra }, encoding: "utf8" });
const pend = JSON.parse(run(["pending"])).pending;
const mine = pend.find((p) => p.questId === "q1-unbox");
if (!mine) fail("coach bot did not list the new clip: " + JSON.stringify(pend));
step("coach bot measured it: " + JSON.stringify(mine.measured ?? mine).slice(0, 400));
const txt = JSON.stringify(mine);
if (!/"audio"/.test(txt) || /"hasAudio":false|"audio":null/.test(txt)) fail("no sound in uploaded clip");
step("sound survived the upload");
const id = mine.submissionId ?? mine.id ?? mine.submission?.id;
console.log(run(["post", "q1-unbox", "4", id], { FEEDBACK_TEXT: "Live coach-bot test (will be removed)" }).trim());
await page.reload();
await page.waitForSelector("#q1-unbox .coach");
const title = await page.$eval("#q1-unbox .coach-title", (e) => e.innerText);
await page.locator("#q1-unbox").scrollIntoViewIfNeeded();
await shot(page, "01-bot-note");
if (!title.includes("Coach bot")) fail("card title: " + title);
step("the quest card shows: " + title);
const again = JSON.parse(run(["pending"])).pending.find((p) => p.questId === "q1-unbox");
if (again) fail("clip still pending after feedback");
step("clip no longer pending after the note");
for (const p of ["/quest/q1-unbox", "/warmup", "/learn", "/learn/" + (process.env.LESSON || "")].filter((x) => !x.endsWith("/"))) {
  const r = await page.goto(BASE + p); await page.waitForTimeout(600);
  step(`${p} -> ${r.status()}`); await shot(page, "02" + p.replaceAll("/", "-"));
}
const list = (await (await api("/api/review/submissions")).json()).submissions.filter((s) => s.questId === "q1-unbox");
for (const s of list) await api(`/api/review/submissions?id=${encodeURIComponent(s.id)}`, { method: "DELETE" });
await api("/api/review/feedback?questId=q1-unbox", { method: "DELETE" });
const left = (await (await api("/api/review/submissions")).json()).submissions.length;
step(`cleanup done, uploads left: ${left}`);
await browser.close();
if (left) fail("test data left behind");
