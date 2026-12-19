import { describe, expect, it } from "vitest";
import { airing, identFor, nextOpening, phaseAt, SIGNAL_S, standIns, upcoming } from "./resolve";
import type { Schedule } from "./types";

// Monday 2026-12-14 is channel day 20436 (days since 1970-01-01, a Thursday)
const MON = Date.UTC(2026, 11, 14);
const at = (day: number, hhmm: string, s = 0) => {
  const [h, m] = hhmm.split(":").map(Number);
  return MON + day * 86_400_000 + (h * 3600 + m * 60 + s) * 1000;
};

const ep = (video: string, end: number, label = "الحلقة") => ({ video, label, start: 0, end });
const S: Schedule = {
  shows: [
    {
      id: "a",
      name: "ألف",
      from: "سبيستون",
      face: { poster: "pa", clip: { video: "ca", start: 0 } },
      episodes: [ep("a0", 1320, "الحلقة الأولى"), ep("a1", 1320, "الحلقة الثانية"), ep("a2", 1320, "الحلقة الثالثة")],
      anchor: { date: "2026-12-14", episode: 0 },
    },
    {
      id: "b",
      name: "باء",
      from: "سبيستون",
      face: { poster: "pb", clip: { video: "cb", start: 0 } },
      episodes: [ep("b0", 400)],
      anchor: { date: "2026-12-14", episode: 0 },
    },
  ],
  week: [1, 2, 3, 4, 5, 6, 7].flatMap((day) => [
    { day: day as 1, time: "16:00", show: "a" },
    { day: day as 1, time: "16:30", show: "b" },
    { day: day as 1, time: "16:40", show: "a" },
  ]),
  promos: [],
  hours: [{ days: [1, 2, 3, 4, 5, 6, 7], from: "16:00", to: "17:10" }],
};

describe("a slot's running order", () => {
  it("runs signal, on air, break, on air, the last minute, the credits, then an ident", () => {
    const a = airing(S, at(0, "16:00", 10))!;
    expect(a.plan.map((p) => p.phase)).toEqual(["signal", "onair", "break", "onair", "next", "credits", "ident"]);
    const len = (i: number) => a.plan[i].to - a.plan[i].from;
    expect(len(0)).toBeCloseTo(2.7);
    expect(len(1)).toBeCloseTo(660); // to the middle of a 22-minute episode
    expect(len(2)).toBeCloseTo(46.08);
    expect(len(4)).toBeCloseTo(60);
    expect(len(5)).toBeCloseTo(40);
  });

  it("has no break in an episode under eight minutes", () => {
    const a = airing(S, at(0, "16:30", 10))!;
    expect(a.plan.map((p) => p.phase)).toEqual(["signal", "onair", "next", "credits", "ident"]);
  });

  it("joins a break at its second, with the episode held at its break point", () => {
    const p = phaseAt(S, at(0, "16:00", 2.7 + 660 + 3));
    expect(p.phase).toBe("break");
    expect(p.t).toBeCloseTo(3);
    expect(p.videoAt).toBeCloseTo(660);
  });

  it("tells where an episode is when joined on air", () => {
    const p = phaseAt(S, at(0, "16:00", 102.7));
    expect(p.phase).toBe("onair");
    expect(p.videoAt).toBeCloseTo(100);
  });
});

describe("the week, written once", () => {
  it("moves a series on, one episode an airing, from its anchor", () => {
    expect(airing(S, at(0, "16:00", 5))!.index).toBe(0);
    expect(airing(S, at(0, "16:40", 5))!.index).toBe(1);
    expect(airing(S, at(1, "16:00", 5))!.index).toBe(2);
  });

  it("starts again from the first episode once they run out", () => {
    expect(airing(S, at(1, "16:40", 5))!.index).toBe(0);
  });

  it("fills a gap before the next slot, and sleeps outside its hours", () => {
    expect(phaseAt(S, at(0, "16:29", 0)).phase).toBe("gap");
    expect(phaseAt(S, at(0, "17:30", 0)).phase).toBe("asleep");
    expect(phaseAt(S, at(0, "09:00", 0)).phase).toBe("asleep");
  });

  it("knows the next opening, today or tomorrow", () => {
    expect(nextOpening(S, at(0, "09:00"))).toEqual({ time: "16:00", when: "today" });
    expect(nextOpening(S, at(0, "17:30"))).toEqual({ time: "16:00", when: "tomorrow" });
  });

  it("lists what comes next, across midnight", () => {
    const next = upcoming(S, at(0, "16:41"), 3);
    expect(next.map((u) => [u.show.id, u.at, u.when])).toEqual([
      ["a", "16:00", "tomorrow"],
      ["b", "16:30", "tomorrow"],
      ["a", "16:40", "tomorrow"],
    ]);
    expect(upcoming(S, at(0, "16:05"), 2).map((u) => [u.at, u.when])).toEqual([
      ["16:30", "today"],
      ["16:40", "today"],
    ]);
  });

  it("chooses the same ident on every television, never the same twice running", () => {
    const names: string[] = [];
    for (let d = 0; d < 9; d++)
      for (const t of ["16:00", "16:30", "16:40"]) names.push(identFor(S, airing(S, at(d, t, 5))!));
    expect(names.every((n, i) => i === 0 || n !== names[i - 1])).toBe(true);
    expect(identFor(S, airing(S, at(2, "16:30", 5))!)).toBe(identFor(S, airing(S, at(2, "16:30", 99))!));
  });
});

describe("episodes that can't play", () => {
  it("are stood in for by their show's next one that can, and every other airing keeps its own", () => {
    const s = standIns(S, new Set(["a0"]));
    expect(airing(s, at(0, "16:00", 5))!.episode.video).toBe("a1"); // a0's airing
    expect(airing(s, at(0, "16:40", 5))!.episode.video).toBe("a1");
    expect(airing(s, at(1, "16:00", 5))!.episode.video).toBe("a2");
    expect(airing(s, at(0, "16:30", 5))!.episode.video).toBe("b0");
  });

  it("wrap round to the show's first that can", () => {
    expect(airing(standIns(S, new Set(["a2"])), at(1, "16:00", 5))!.episode.video).toBe("a0");
  });

  it("leave a show none of whose episodes can play as it is", () => {
    expect(airing(standIns(S, new Set(["b0"])), at(0, "16:30", 5))!.episode.video).toBe("b0");
  });
});

describe("a gap between slots", () => {
  // b's shorts: two that fit the seven minutes after a's 16:00 airing, one that fits nothing
  const withShorts = (...shorts: ReturnType<typeof ep>[]): Schedule => ({
    ...S,
    shows: S.shows.map((show) => (show.id === "b" ? { ...show, shorts } : show)),
  });
  const S2 = withShorts(ep("s1", 240, "مقطع"), ep("s2", 150, "مقطع"), ep("s3", 600, "مقطع"));
  const endOf = (a: { start: number; plan: { to: number }[] }) => a.start + a.plan.at(-1)!.to * 1000;

  it("over a minute and a half, plays the longest short that fits, of the shows either side of it", () => {
    const ph = phaseAt(S2, at(0, "16:24"));
    expect(ph.airing?.show.id).toBe("b");
    expect(ph.airing?.episode.video).toBe("s1");
    expect(airing(S2, at(0, "16:24"))).toEqual(ph.airing); // the same short, whoever asks
  });

  it("leaves the next slot's card a moment before it starts", () => {
    const short = phaseAt(S2, at(0, "16:24")).airing!;
    expect(at(0, "16:30") - endOf(short)).toBeGreaterThanOrEqual(20_000);
    expect(phaseAt(S2, at(0, "16:30") - 10_000).phase).toBe("gap");
  });

  it("stays a gap when no short fits", () => {
    expect(phaseAt(withShorts(ep("s3", 600)), at(0, "16:24")).phase).toBe("gap");
  });

  it("isn't filled once the day's last slot is over", () => {
    expect(phaseAt(S2, at(0, "17:05")).phase).toBe("gap"); // open till 17:10, the next slot tomorrow
  });

  it("goes to another short when one can't play", () => {
    expect(phaseAt(standIns(S2, new Set(["s1"])), at(0, "16:24")).airing?.episode.video).toBe("s2");
  });

  it("isn't the same short in the same gap two days running, when two take turns", () => {
    const S3 = withShorts(ep("s1", 240), ep("s4", 230));
    const monday = phaseAt(S3, at(0, "16:24")).airing?.episode.video;
    const tuesday = phaseAt(S3, at(1, "16:24")).airing?.episode.video;
    expect([monday, tuesday].sort()).toEqual(["s1", "s4"]);
  });

  it("fills a long gap with shorts one after another, till what's left is a moment", () => {
    const S3 = withShorts(ep("s1", 240), ep("s4", 100));
    const first = phaseAt(S3, at(0, "16:24")).airing!;
    expect(first.episode.video).toBe("s1");
    const second = phaseAt(S3, endOf(first) + 5000).airing!;
    expect(second.episode.video).toBe("s4");
    expect(second.start).toBe(endOf(first));
    expect(at(0, "16:30") - endOf(second)).toBeGreaterThanOrEqual(20_000);
  });

  it("doesn't air a short twice in a day while another fits", () => {
    const S3 = withShorts(ep("s2", 150), ep("s5", 140), ep("s6", 145));
    for (const day of [0, 1]) {
      const aired = new Map<number, string>(); // each short's start, and what it was
      for (let t = at(day, "16:00"); t < at(day, "17:10"); t += 5000) {
        const a = phaseAt(S3, t).airing;
        if (a && a.show.shorts?.includes(a.episode as never) === false && a.episode.video.startsWith("s"))
          aired.set(a.start, a.episode.video);
      }
      expect(aired.size).toBe(3);
      expect(new Set(aired.values()).size).toBe(3);
    }
  });

  // c airs at 17:00, within three hours of the gap after a's 16:00
  const withC = (s: Schedule, cShorts: ReturnType<typeof ep>[]): Schedule => ({
    ...s,
    shows: [...s.shows, { ...S.shows[1], id: "c", name: "جيم", episodes: [ep("c0", 300)], shorts: cShorts }],
    week: [...s.week, ...[1, 2, 3, 4, 5, 6, 7].map((day) => ({ day: day as 1, time: "17:00", show: "c" }))],
  });

  it("takes a short of a show on within three hours, when the shows either side have none", () => {
    expect(phaseAt(withC(S, [ep("c1", 200)]), at(0, "16:24")).airing?.episode.video).toBe("c1");
  });

  it("fills the rest of a show's half hour with its own shorts first, then the next show's", () => {
    const S3: Schedule = {
      ...S,
      shows: S.shows.map((show) =>
        show.id === "a" ? { ...show, shorts: [ep("x1", 100)] } : { ...show, shorts: [ep("y1", 200)] },
      ),
    };
    const own = phaseAt(S3, at(0, "16:24")).airing!;
    expect(own.episode.video).toBe("x1");
    expect(phaseAt(S3, endOf(own) + 5000).airing?.episode.video).toBe("y1");
  });

  it("prefers the shows either side of the gap", () => {
    expect(phaseAt(withC(S2, [ep("c1", 300)]), at(0, "16:24")).airing?.episode.video).toBe("s1");
  });
});

describe("a show's intro", () => {
  // a plays half a minute of its intro's video, from 5 s in, after its signal and before each episode
  const SI: Schedule = {
    ...S,
    shows: S.shows.map((show) => (show.id === "a" ? { ...show, intro: { video: "ia", start: 5, end: 35 } } : show)),
  };
  const a = airing(SI, at(0, "16:00", 1))!;
  const after = (sec: number) => phaseAt(SI, a.start + sec * 1000);

  it("plays after the signal, from its own start", () => {
    expect(after(SIGNAL_S + 10)).toMatchObject({ phase: "intro", videoAt: 15 });
  });

  it("then the episode, from the episode's start", () => {
    expect(after(SIGNAL_S + 30 + 1).phase).toBe("onair");
    expect(after(SIGNAL_S + 30 + 1).videoAt).toBeCloseTo(a.episode.start + 1);
  });

  it("makes the airing longer by its length, and leaves the episode whole", () => {
    const plain = airing(S, at(0, "16:00", 1))!;
    expect(a.plan.at(-1)!.to - plain.plan.at(-1)!.to).toBeCloseTo(30);
    const onair = (x: typeof a) => x.plan.filter((p) => p.phase !== "signal" && p.phase !== "intro");
    expect(onair(a).map((p) => p.to - p.from)).toEqual(onair(plain).map((p) => p.to - p.from));
  });

  it("goes when it can't play, and the episode follows the signal", () => {
    expect(phaseAt(standIns(SI, new Set(["ia"])), a.start + (SIGNAL_S + 10) * 1000).phase).toBe("onair");
  });
});

describe("a fun fact between slots", () => {
  const fact = (video: string, end: number) => ep(video, end, "هل تعلم؟");
  // f is no slot's show: its shorts are the channel's fun facts
  const withFacts = (facts: ReturnType<typeof ep>[], s: Schedule = S): Schedule => ({
    ...s,
    shows: [
      ...s.shows,
      {
        id: "f",
        name: "هل تعلم؟",
        from: "قناة",
        face: { poster: "pf", clip: { video: "cf", start: 0 } },
        episodes: [],
        shorts: facts,
        anchor: { date: "2026-12-14", episode: 0 },
      },
    ],
    facts: ["f"],
  });
  const withShorts = (s: Schedule, ...shorts: ReturnType<typeof ep>[]): Schedule => ({
    ...s,
    shows: s.shows.map((show) => (show.id === "b" ? { ...show, shorts } : show)),
  });
  const endOf = (a: { start: number; plan: { to: number }[] }) => a.start + a.plan.at(-1)!.to * 1000;
  // what airs in the gap after the slot on at `t`, in order, till the next slot
  const gapAfter = (s: Schedule, t: number) => {
    const out = [];
    for (let a = airing(s, t)!, next; (next = airing(s, endOf(a) + 1000)) && next.slot.time !== a.slot.time; a = next) {
      if (s.week.some((x) => x.day === next!.slot.day && x.time === next!.slot.time && x.show === next!.show.id)) break;
      out.push(next);
    }
    return out;
  };

  it("plays first in a gap, before the shows' own shorts", () => {
    const s = withShorts(withFacts([fact("f1", 60)]), ep("s1", 240, "مقطع"));
    expect(gapAfter(s, at(0, "16:00", 1)).map((a) => a.episode.video)).toEqual(["f1", "s1"]);
  });

  it("plays once in a gap, however long", () => {
    const s = withFacts([fact("f1", 60), fact("f2", 50)]);
    const gap = gapAfter(s, at(0, "16:00", 1)).map((a) => a.episode.video);
    expect(gap).toHaveLength(1);
    expect(["f1", "f2"]).toContain(gap[0]);
  });

  it("fits a gap of a minute and a half or less, where no short goes", () => {
    // b's 400 s from 16:00 leave 71 s before a's 16:08
    const tight: Schedule = {
      ...S,
      week: [1, 2, 3, 4, 5, 6, 7].flatMap((day) => [
        { day: day as 1, time: "16:00", show: "b" },
        { day: day as 1, time: "16:08", show: "a" },
      ]),
    };
    const shortOnly = withShorts(tight, ep("s1", 30, "مقطع"));
    const s = withFacts([fact("f1", 30)], shortOnly);
    expect(gapAfter(s, at(0, "16:00", 1)).map((a) => a.episode.video)).toEqual(["f1"]);
    expect(gapAfter(shortOnly, at(0, "16:00", 1))).toEqual([]);
    expect(at(0, "16:08") - endOf(gapAfter(s, at(0, "16:00", 1))[0])).toBeGreaterThanOrEqual(20_000);
  });

  it("has no last minute: it is the fact's, start to end", () => {
    const [f] = gapAfter(withFacts([fact("f1", 60)]), at(0, "16:00", 1));
    expect(f.plan.map((p) => p.phase)).toEqual(["signal", "onair", "ident"]);
    expect(f.show.name).toBe("هل تعلم؟");
  });

  it("doesn't play twice in a day while another fits", () => {
    const s = withFacts([fact("f1", 60), fact("f2", 60), fact("f3", 60)]);
    const day = [gapAfter(s, at(0, "16:00", 1))[0], gapAfter(s, at(0, "16:30", 1))[0]];
    expect(new Set(day.map((a) => a.episode.video)).size).toBe(2);
  });

  it("is another the next day in the same gap", () => {
    const s = withFacts([fact("f1", 60), fact("f2", 60), fact("f3", 60), fact("f4", 60)]);
    const monday = gapAfter(s, at(0, "16:00", 1))[0].episode.video;
    const tuesday = gapAfter(s, at(1, "16:00", 1))[0].episode.video;
    expect(tuesday).not.toBe(monday);
  });

  it("takes turns between the shows that lend facts", () => {
    const one = withFacts([fact("f1", 60), fact("f2", 60)]);
    const g = { ...one.shows.at(-1)!, id: "g", from: "قناة أخرى", shorts: [fact("g1", 60), fact("g2", 60)] };
    const two: Schedule = { ...one, shows: [...one.shows, g], facts: ["f", "g"] };
    const day = [gapAfter(two, at(0, "16:00", 1))[0], gapAfter(two, at(0, "16:30", 1))[0]];
    expect(new Set(day.map((a) => a.show.id))).toEqual(new Set(["f", "g"]));
  });

  it("goes to another when one can't play", () => {
    const s = standIns(withFacts([fact("f1", 60), fact("f2", 50)]), new Set(["f1"]));
    expect(gapAfter(s, at(0, "16:00", 1))[0].episode.video).toBe("f2");
  });
});
