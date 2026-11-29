/**
 * The shape of a gift: personal settings plus a content pack, parsed once into
 * the `Site` the app reads. Pure: no env, no clock, no server-only, so it can be
 * checked from a plain script.
 */

export type Video = { id: string; title: string; by: string; start?: number; note?: string };
export type Question = { q: string; options: string[]; answer: number; why: string };
export type ChecklistStep = { id: string; label: string; how: string };

export type QuestLesson = { title: string; vibe: string; steps: string[]; tips?: string[]; videos: Video[] };

export type QuestInput = {
  /** URL-safe and stable: it is in links, Blob paths and saved progress. */
  id: string;
  /** Unlock day as an offset from `startDate` (0 = the first day). Never goes down. */
  day: number;
  name: string;
  points: number;
  boss: boolean;
  emoji: string;
  brief: string;
  /** Soft clip-length hint in seconds; never blocks an upload. */
  length?: { min?: number; max?: number };
  lesson: QuestLesson;
  quiz: Question[];
};

export type AcademyLessonInput = {
  slug: string;
  emoji: string;
  title: string;
  why: string;
  steps: string[];
  tryIt: string;
  quiz: Question[];
  video?: Video;
};

export type LevelInput = { id: string; emoji: string; name: string; tagline: string; lessons: AcademyLessonInput[] };

/** Everything about what to learn. Swap the whole pack for a different camera or theme. */
export type ContentPack = {
  /** Home heading, e.g. "Your camera quests". */
  heading: string;
  /** One line for the page description meta tag. */
  description: string;
  /** What a perfect quiz makes you, e.g. "Camera Pro". */
  quizRank: string;
  quests: QuestInput[];
  /** Extra badges, earned when every listed quest is done. */
  milestones: { id: string; emoji: string; name: string; quests: string[] }[];
  /** A checklist before the first quest. Shown on the home screen until the first quest's day ends. */
  warmup: { title: string; intro: string; doneText: string; doneShort: string; steps: ChecklistStep[] };
  academy: {
    name: string;
    intro: string;
    cheatSheet: { title: string; hint: string; items: { label: string; how: string }[] };
    levels: LevelInput[];
    moreVideos: Video[];
    officialVideos?: { href: string; text: string };
  };
};

export type LocalDate = string & { readonly __brand: "LocalDate" };
export type QuestId = string & { readonly __brand: "QuestId" };

/** The personal part of a gift. A fork edits these in src/config/site.ts. */
export type SiteSettings = {
  title: string;
  greeting: string;
  tagline: string;
  reward: string;
  /** IANA time zone the quests unlock in, e.g. "Europe/London". */
  timezone: string;
  /** Locale for date labels, e.g. "en-GB". */
  locale: string;
  /** YYYY-MM-DD: the day the first quest (day 0) unlocks. */
  startDate: string;
};

export type Quest = Omit<QuestInput, "id"> & { id: QuestId; n: number; date: LocalDate; unlockLabel: string };
export type AcademyLesson = AcademyLessonInput & { n: number; level: { id: string; emoji: string; name: string } };
export type Level = Omit<LevelInput, "lessons"> & { n: number; lessons: AcademyLesson[] };

export type Site = SiteSettings &
  Omit<ContentPack, "quests" | "milestones" | "academy"> & {
    quests: Quest[];
    milestones: { id: string; emoji: string; name: string; quests: QuestId[] }[];
    academy: Omit<ContentPack["academy"], "levels"> & { levels: Level[]; lessons: AcademyLesson[] };
    totalPoints: number;
    quizStarsTotal: number;
    /** Finishing this quest unlocks the reward. */
    finalQuest: Quest;
    quest(raw: string): Quest | undefined;
    lesson(slug: string): AcademyLesson | undefined;
    /** The calendar date at `now` in the gift's time zone. */
    today(now: Date): LocalDate;
    isOpen(q: Quest, now: Date, unlockAll?: boolean): boolean;
    /** e.g. "30 Nov, 11:30 am" in the gift's time zone. */
    formatTime(iso: string): string;
  };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

function addDays(ymd: string, days: number): LocalDate {
  const [, y, m, d] = YMD.exec(ymd)!;
  return new Date(Date.UTC(+y, +m - 1, +d + days)).toISOString().slice(0, 10) as LocalDate;
}

/** Parses settings + pack into a Site, or throws one error listing every problem. */
export function parseSite(settings: SiteSettings, pack: ContentPack): Site {
  const problems: string[] = [];
  const check = (ok: unknown, msg: string) => { if (!ok) problems.push(msg); };
  const unique = (ids: string[], what: string) => {
    const seen = new Set<string>();
    for (const id of ids) { check(!seen.has(id), `duplicate ${what} "${id}"`); seen.add(id); }
  };
  const questions = (qs: Question[], where: string) =>
    qs.forEach((q, i) => {
      check(q.options.length >= 2, `${where} question ${i + 1} needs at least 2 options`);
      check(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${where} question ${i + 1} has an answer out of range`);
    });

  try { new Intl.DateTimeFormat(settings.locale, { timeZone: settings.timezone }); }
  catch { problems.push(`unknown locale "${settings.locale}" or time zone "${settings.timezone}"`); }
  const ymd = YMD.exec(settings.startDate);
  check(ymd && addDays(settings.startDate, 0) === settings.startDate, `startDate "${settings.startDate}" is not a real YYYY-MM-DD date`);

  check(pack.quests.length > 0, "the pack needs at least one quest");
  unique(pack.quests.map((q) => q.id), "quest id");
  pack.quests.forEach((q, i) => {
    check(SLUG.test(q.id), `quest id "${q.id}" must be lowercase letters, digits and dashes`);
    check(Number.isInteger(q.day) && q.day >= 0, `quest "${q.id}" day must be a whole number ≥ 0`);
    check(i === 0 || q.day >= pack.quests[i - 1].day, `quest "${q.id}" unlocks before the quest above it`);
    check(q.points >= 0, `quest "${q.id}" has negative points`);
    questions(q.quiz, `quest "${q.id}"`);
  });
  const ids = new Set(pack.quests.map((q) => q.id));
  pack.milestones.forEach((m) => m.quests.forEach((id) => check(ids.has(id), `milestone "${m.id}" lists unknown quest "${id}"`)));
  unique(pack.milestones.map((m) => m.id), "milestone id");
  unique(pack.warmup.steps.map((s) => s.id), "warm-up step id");
  const allLessons = pack.academy.levels.flatMap((lv) => lv.lessons);
  unique(allLessons.map((l) => l.slug), "lesson slug");
  allLessons.forEach((l) => { check(SLUG.test(l.slug), `lesson slug "${l.slug}" must be URL-safe`); questions(l.quiz, `lesson "${l.slug}"`); });

  if (problems.length) throw new Error(`Invalid site config:\n- ${problems.join("\n- ")}`);

  const label = new Intl.DateTimeFormat(settings.locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const quests: Quest[] = pack.quests.map((q, i) => {
    const date = addDays(settings.startDate, q.day);
    return { ...q, id: q.id as QuestId, n: i + 1, date, unlockLabel: label.format(new Date(`${date}T12:00:00Z`)) };
  });
  let n = 0;
  const levels: Level[] = pack.academy.levels.map((lv, li) => ({
    ...lv,
    n: li + 1,
    lessons: lv.lessons.map((l) => ({ ...l, n: ++n, level: { id: lv.id, emoji: lv.emoji, name: lv.name } })),
  }));
  const lessons = levels.flatMap((lv) => lv.lessons);
  const byId = new Map(quests.map((q) => [q.id as string, q]));
  const bySlug = new Map(lessons.map((l) => [l.slug, l]));
  const dateFmt = new Intl.DateTimeFormat("en-CA", { timeZone: settings.timezone });
  const timeFmt = new Intl.DateTimeFormat(settings.locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: settings.timezone });
  const today = (now: Date) => dateFmt.format(now) as LocalDate;

  return {
    ...settings,
    ...pack,
    quests,
    milestones: pack.milestones.map((m) => ({ ...m, quests: m.quests as QuestId[] })),
    academy: { ...pack.academy, levels, lessons },
    totalPoints: quests.reduce((s, q) => s + q.points, 0),
    quizStarsTotal: quests.reduce((s, q) => s + q.quiz.length, 0),
    finalQuest: quests[quests.length - 1],
    quest: (raw) => byId.get(raw),
    lesson: (slug) => bySlug.get(slug),
    today,
    isOpen: (q, now, unlockAll = false) => unlockAll || today(now) >= q.date,
    formatTime: (iso) => timeFmt.format(new Date(iso)),
  };
}
