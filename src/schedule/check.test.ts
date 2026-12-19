import { describe, expect, it } from "vitest";
import { checkStatic, checkVideos, factsFrom, LABEL_MAX, type Problem, type VideoFacts, videoIds } from "./check";
import type { Schedule } from "./types";

const NOW = Date.UTC(2026, 11, 15, 12);
const ep = (video: string, end = 1320) => ({ video, label: "الحلقة الأولى", start: 0, end });
const show = (id: string, episodes = [ep(`${id}0`), ep(`${id}1`)]) => ({
  id,
  name: id,
  from: "سبيستون",
  face: { poster: `${id}-poster`, clip: { video: `${id}-clip`, start: 10 } },
  episodes,
  anchor: { date: "2026-12-14", episode: 0 },
});
// one airing a week each, so two episodes last a fortnight: give them sixty to stay quiet
const long = (id: string) =>
  show(
    id,
    Array.from({ length: 60 }, (_, i) => ep(`${id}${i}`)),
  );
const base = (): Schedule => ({
  shows: [long("a"), long("b")],
  week: [
    { day: 1, time: "16:00", show: "a" },
    { day: 1, time: "16:30", show: "b" },
  ],
  promos: [{ show: "a", kick: "موعدكم مع", days: "كل اثنين", at: "الساعة 16:00" }],
  hours: [{ days: [1, 2, 3, 4, 5, 6, 7], from: "16:00", to: "20:00" }],
});
const fails = (p: Problem[]) => p.filter((x) => x.level === "fail");

describe("the static check", () => {
  it("passes a sound week", () => {
    expect(checkStatic(base(), NOW)).toEqual([]);
  });

  it("fails an episode without a label", () => {
    const s = base();
    s.shows[0].episodes[3].label = " ";
    expect(fails(checkStatic(s, NOW))).toHaveLength(1);
  });

  it("fails a label longer than the end credits can carry, counting letters, not bytes", () => {
    const s = base();
    s.shows[0].episodes[3].label = "ب".repeat(LABEL_MAX);
    expect(checkStatic(s, NOW)).toEqual([]);
    s.shows[0].episodes[3].label = "ب".repeat(LABEL_MAX + 1);
    expect(fails(checkStatic(s, NOW))).toEqual([
      expect.objectContaining({ where: expect.stringMatching(/episode 4/), what: expect.stringMatching(/long/) }),
    ]);
  });

  it("fails a short without a label, as it fails an episode", () => {
    const s = base();
    s.shows[1] = { ...s.shows[1], shorts: [{ ...ep("bs", 200), label: " " }] };
    expect(fails(checkStatic(s, NOW))).toEqual([expect.objectContaining({ where: expect.stringMatching(/bs/) })]);
  });

  it("fails a slot whose intro runs it into the next", () => {
    const s = base();
    s.shows[0] = { ...s.shows[0], intro: { video: "ai", start: 0, end: 600 } }; // 22 min, and 10 more of intro
    expect(fails(checkStatic(s, NOW))).toEqual([expect.objectContaining({ what: expect.stringMatching(/runs into/) })]);
  });

  it("fails a slot that runs into the next", () => {
    const s = base();
    s.week[1].time = "16:20"; // a 22-minute episode from 16:00
    expect(fails(checkStatic(s, NOW))[0].what).toMatch(/runs into/);
  });

  it("fails two slots at the same time", () => {
    const s = base();
    s.week[1].time = "16:00";
    expect(fails(checkStatic(s, NOW))).toHaveLength(1);
  });

  it("fails a slot that runs into next week's first", () => {
    const s = base();
    s.week[1] = { day: 7, time: "23:50", show: "b" };
    s.week[0].time = "00:05";
    expect(fails(checkStatic(s, NOW))).toHaveLength(1);
  });

  it("fails a promo for a show the week doesn't air", () => {
    const s = base();
    s.shows.push(long("c"));
    s.promos.push({ show: "c", kick: "موعدكم مع", days: "كل يوم", at: "الساعة 17:00" });
    expect(fails(checkStatic(s, NOW))[0].where).toMatch(/c/);
  });

  it("fails a slot for a show with no episodes, or none at all", () => {
    const s = base();
    s.shows[1].episodes = [];
    s.week.push({ day: 2, time: "16:00", show: "z" });
    expect(fails(checkStatic(s, NOW))).toHaveLength(2);
  });

  it("warns when a show runs out within four weeks, and not before", () => {
    const s = base();
    s.shows[0] = show("a"); // two episodes, one airing a week: the 3rd airing, on 28 December, reruns
    const warns = checkStatic(s, NOW).filter((x) => x.level === "warn");
    expect(warns).toHaveLength(1);
    expect(warns[0].what).toMatch(/2026-12-28/);
    s.shows[0] = show(
      "a",
      Array.from({ length: 6 }, (_, i) => ep(`a${i}`)),
    ); // its 7th airing, on 25 January, is past the four weeks
    expect(checkStatic(s, NOW)).toEqual([]);
  });
});

const ok = (id: string, duration = 2000): VideoFacts => ({
  id,
  public: true,
  embeddable: true,
  ageRestricted: false,
  madeForKids: true,
  duration,
  blockedIn: [],
});

describe("the video check", () => {
  const one = (): Schedule => ({
    ...base(),
    shows: [show("a")],
    week: [{ day: 1, time: "16:00", show: "a" }],
    promos: [],
  });
  const all = () => ["a0", "a1", "a-poster", "a-clip"].map((id) => ok(id));

  it("passes videos YouTube would play", () => {
    expect(checkVideos(one(), all())).toEqual([]);
  });

  it.each([
    ["not public", { public: false }],
    ["not embeddable", { embeddable: false }],
    ["age-restricted", { ageRestricted: true }],
    ["not made for kids", { madeForKids: false }],
    ["blocked in Morocco", { blockedIn: ["DZ", "MA"] }],
    ["cut past its end", { duration: 1000 }],
  ])("fails an episode that is %s", (_, change) => {
    const v = all().map((x) => (x.id === "a1" ? { ...x, ...change } : x));
    const p = checkVideos(one(), v);
    expect(fails(p)).toHaveLength(1);
    expect(p[0].where).toMatch(/a1/);
  });

  it("fails a short YouTube won't play here, as it fails an episode", () => {
    const s = { ...one(), shows: [{ ...show("a"), shorts: [ep("as", 200)] }] };
    const v = [...all(), { ...ok("as"), embeddable: false }];
    expect(fails(checkVideos(s, v))).toEqual([expect.objectContaining({ where: expect.stringMatching(/as/) })]);
  });

  it("fails an intro YouTube won't play here, as it fails an episode", () => {
    const s = { ...one(), shows: [{ ...show("a"), intro: { video: "ai", start: 0, end: 30 } }] };
    const v = [...all(), { ...ok("ai"), embeddable: false }];
    expect(fails(checkVideos(s, v))).toEqual([expect.objectContaining({ where: expect.stringMatching(/intro/) })]);
  });

  it("fails a clip whose five seconds fall past its end, and a video YouTube no longer has", () => {
    const v = all()
      .filter((x) => x.id !== "a-poster")
      .map((x) => (x.id === "a-clip" ? { ...x, duration: 12 } : x));
    expect(fails(checkVideos(one(), v))).toHaveLength(2);
  });
});

describe("YouTube's answer, as facts", () => {
  it("reads the length, the rating and the regions", () => {
    const f = factsFrom({
      id: "x",
      status: { privacyStatus: "public", embeddable: true, madeForKids: true },
      contentDetails: { duration: "PT28M38S", regionRestriction: { blocked: ["MA"] } },
    });
    expect(f).toEqual({ ...ok("x", 1718), blockedIn: ["MA"] });
    expect(factsFrom({ id: "y", contentDetails: { duration: "PT1H2M3S" } }).duration).toBe(3723);
  });

  it("counts a region left off an allow-list as blocked, and reads an age restriction", () => {
    const f = factsFrom({
      id: "z",
      status: { privacyStatus: "unlisted" },
      contentDetails: { regionRestriction: { allowed: ["FR"] }, contentRating: { ytRating: "ytAgeRestricted" } },
    });
    expect([f.public, f.ageRestricted, f.blockedIn]).toEqual([false, true, ["MA"]]);
  });
});

describe("the fun facts", () => {
  const withFacts = (...facts: string[]): Schedule => ({
    ...base(),
    shows: [...base().shows, show("f", [])],
    facts,
  });

  it("are checked on YouTube, though no slot names their show", () => {
    const s = withFacts("f");
    s.shows[2].shorts = [ep("f1", 60)];
    expect(videoIds(s)).toContain("f1");
  });

  it("must name a show the schedule has", () => {
    expect(fails(checkStatic(withFacts("f", "zz"), NOW))).toHaveLength(1);
  });
});
