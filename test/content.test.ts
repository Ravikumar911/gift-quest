import assert from "node:assert/strict";
import { test } from "node:test";
import { pack } from "../examples/osmo-4p-week/pack";
import { parseSite, type ContentPack, type SiteSettings } from "../src/lib/content";

const settings: SiteSettings = {
  title: "Test Quest", greeting: "Hi", tagline: "t", reward: "r",
  timezone: "Asia/Tokyo", locale: "en-GB", startDate: "2027-03-01",
};

test("the sample pack parses with any start date", () => {
  const site = parseSite(settings, pack);
  assert.equal(site.quests.length, 8);
  assert.equal(site.totalPoints, 110);
  assert.equal(site.quests[0].unlockLabel, "Mon 1 Mar");
  assert.equal(site.finalQuest.id, site.quests[7].id);
});

test("a quest opens at local midnight in the configured time zone", () => {
  const site = parseSite(settings, pack);
  const q1 = site.quests[0];
  assert.equal(site.isOpen(q1, new Date("2027-02-28T23:59:59+09:00")), false);
  assert.equal(site.isOpen(q1, new Date("2027-03-01T00:00:00+09:00")), true);
  const q2 = site.quests[1];
  assert.equal(site.isOpen(q2, new Date("2027-03-01T23:00:00+09:00")), false);
  assert.equal(site.isOpen(q2, new Date("2027-03-01T23:00:00+09:00"), true), true, "test mode opens everything");
});

test("day offsets survive a month boundary and a DST change", () => {
  const london = parseSite({ ...settings, timezone: "Europe/London", startDate: "2027-03-27" }, pack);
  const day3 = london.quests.find((q) => q.day === 3)!;
  assert.equal(day3.date, "2027-03-30");
  assert.equal(london.isOpen(day3, new Date("2027-03-29T23:30:00Z")), true, "00:30 BST on 30 Mar");
  assert.equal(london.isOpen(day3, new Date("2027-03-29T22:30:00Z")), false, "23:30 BST on 29 Mar");
});

test("lookups only accept ids the pack defines", () => {
  const site = parseSite(settings, pack);
  assert.equal(site.quest(site.quests[2].id)?.n, 3);
  assert.equal(site.quest("not-a-quest"), undefined);
  assert.equal(site.lesson(site.academy.lessons[0].slug)?.n, 1);
});

test("a broken pack fails with every problem listed", () => {
  const [a, b] = pack.quests;
  const broken: ContentPack = {
    ...pack,
    quests: [{ ...a, id: "Bad Id", day: 2 }, { ...b, id: "Bad Id", day: 1, quiz: [{ q: "?", options: ["x", "y"], answer: 5, why: "" }] }],
    milestones: [{ id: "m", emoji: "", name: "", quests: ["missing"] }],
  };
  assert.throws(() => parseSite({ ...settings, timezone: "Mars/Olympus", startDate: "2027-02-30" }, broken), (e: Error) => {
    for (const bit of ["time zone", "startDate", "duplicate quest id", "lowercase", "unlocks before", "out of range", "unknown quest"]) {
      assert.ok(e.message.includes(bit), `missing "${bit}" in:\n${e.message}`);
    }
    return true;
  });
});
