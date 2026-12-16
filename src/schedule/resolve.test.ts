import { describe, expect, it } from "vitest";
import { airing, identFor, nextOpening, phaseAt, standIns, upcoming } from "./resolve";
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
