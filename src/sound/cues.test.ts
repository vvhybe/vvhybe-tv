import { describe, expect, it } from "vitest";
import { DROP, IDENT_WORD } from "../stage/identTimes";
import { breakCues, identCues, musicLevelAt, SFX } from "./cues";

const at = (cues: { t: number; sfx: string }[], sfx: string) => cues.filter((c) => c.sfx === sfx).map((c) => c.t);

describe("the break's cues", () => {
  const cues = breakCues();

  it("has twenty-two, in order", () => {
    expect(cues).toHaveLength(22);
    expect(cues.map((c) => c.t)).toEqual([...cues.map((c) => c.t)].sort((a, b) => a - b));
  });

  it("falls on the spec's times", () => {
    const near = (xs: number[], ys: number[]) => xs.forEach((x, i) => expect(x).toBeCloseTo(ys[i], 2));
    near(at(cues, "click"), [1.44, 43.43]);
    near(at(cues, "close"), [2.514, 13.07, 21.71, 30.35, 38.99]);
    near(at(cues, "land"), [2.88, 13.68, 22.32, 30.96, 39.6]);
    near(at(cues, "open"), [5.76, 14.4, 23.04, 31.68, 42.48]);
    near(at(cues, "write"), [6.81, 15.45, 24.09, 32.73]);
    near(at(cues, "star"), [33.68]);
  });

  it("sets each effect's level as measured against the music", () => {
    const k = (sfx: string) => [...new Set(cues.filter((c) => c.sfx === sfx).map((c) => c.k))];
    expect([k("click"), k("open"), k("close"), k("write"), k("star")]).toEqual([[0.8], [0.6], [0.4], [0.45], [0.7]]);
    expect(k("land")).toEqual([0.7, 0.6]);
  });
});

describe("the idents' cues", () => {
  it("ends each on the sonic logo, its last note on the word", () => {
    for (const name of ["drop", "spin", "draw"] as const)
      expect(at(identCues(name), "logo")).toEqual([IDENT_WORD[name] - 1.89]);
  });

  it("lands the drop three times, quieter each bounce", () => {
    const lands = identCues("drop").filter((c) => c.sfx === "land");
    expect(lands.map((c) => c.t)).toEqual(DROP.hits.slice(0, 3));
    expect(lands.map((c) => c.k)).toEqual([0.8, 0.4, 0.8 / 3]);
    expect(identCues("spin").filter((c) => c.sfx === "land")).toEqual([]);
  });

  it("knows the drop's bounces and when each ident's word shows", () => {
    expect(DROP.hits).toHaveLength(4);
    expect(DROP.hits.every((h, i) => i === 0 || h > DROP.hits[i - 1])).toBe(true);
    expect(DROP.y(0)).toBe(6.5);
    expect(DROP.y(DROP.hits[0])).toBeCloseTo(0, 6);
    expect(IDENT_WORD).toEqual({ drop: 2.9, spin: 3.3, draw: 4.6 });
  });
});

describe("the music's level", () => {
  it("comes up over the first second, dips under each show, and is gone before the show comes back", () => {
    expect(musicLevelAt(0.5, false)).toBeCloseTo(0.15);
    expect(musicLevelAt(10, false)).toBeCloseTo(0.3);
    expect(musicLevelAt(10, true)).toBeCloseTo(0.06);
    expect(musicLevelAt(41.76, false)).toBeCloseTo(0.3);
    expect(musicLevelAt((41.76 + 43.43) / 2, false)).toBeCloseTo(0.15);
    expect(musicLevelAt(43.43, false)).toBeCloseTo(0, 9);
  });
});

describe("the files", () => {
  it("are recordings served by the channel, one per role", () => {
    expect(Object.keys(SFX).sort()).toEqual(["click", "close", "land", "logo", "open", "star", "write"]);
    expect(Object.values(SFX).every((src) => src === null || /^\/sfx\/[a-z-]+\.wav$/.test(src))).toBe(true);
  });
});
