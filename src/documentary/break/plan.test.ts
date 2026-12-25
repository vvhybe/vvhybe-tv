import { describe, expect, it } from "vitest";
import { TRAILERS } from "../content/trailers";
import { CARD_S } from "../cut/between";
import type { Film, Showing, Subject } from "../schedule/types";
import { SPOT_S } from "../spots/spots";
import { clockIn, lengthOf, pieceAt, planBreak } from "./plan";

const MIN = 60_000;
const film = (video: string): Film => ({
  video,
  title: video,
  from: "قناة",
  subject: "wild",
  start: 0,
  end: 2400,
  frame: 2,
  glimpse: 60,
});
const showing = (video: string, start: number): Showing => ({
  film: film(video),
  start,
  ends: start + 40 * MIN,
  until: start + 45 * MIN,
});
const [quiet] = TRAILERS.filter((t) => t.tone === "quiet");
const [hard, hard2] = TRAILERS.filter((t) => t.tone === "hard");
const order = (...videos: string[]) => videos.map((v, i) => showing(v, 5 * MIN + i * 45 * MIN));
/** The first of them opens a part of the day. */
const opening = (all: Showing[]) => all.map((s, i): Showing => (i ? s : { ...s, opens: true }));
const kinds = (pieces: ReturnType<typeof planBreak>) => pieces.map((p) => (p.kind === "spot" ? p.spot : p.kind));

describe("planBreak", () => {
  const FULL = order("x", quiet.video, hard.video, hard2.video);
  it.each([
    ["enter", FULL],
    ["opening", opening(FULL)],
  ] as const)("fills the whole of it, piece after piece, from the way out of a film to %s", (closing, coming) => {
    for (const seconds of [100, 137, 180, 251, 399]) {
      const pieces = planBreak(0, seconds * 1000, [...coming]);
      expect(pieces[0].from).toBe(0);
      for (let i = 1; i < pieces.length; i++) expect(pieces[i].from).toBeCloseTo(pieces[i - 1].to, 3);
      const last = pieces[pieces.length - 1];
      expect([kinds(pieces)[0], kinds(pieces).at(-1)]).toEqual(["leave", closing]);
      expect(last.to).toBeCloseTo(seconds * 1000, 3);
      expect((last.to - last.from) / 1000).toBeCloseTo(SPOT_S[closing], 3);
    }
  });

  it("follows every trailer with what is next, which is always told first", () => {
    const pieces = planBreak(0, 180_000, order("x", quiet.video, hard.video, "y"));
    expect(kinds(pieces)).toEqual(["leave", "trailer", "between", "desert", "trailer", "between", "enter"]);
    for (const p of pieces) if (p.kind === "between") expect(p.films[0].film.video).toBe("x");
  });

  it("tells more of the order the longer it has, and shows no trailer it has no room for", () => {
    const short = planBreak(0, 100_000, order(quiet.video, hard.video, hard2.video));
    const long = planBreak(0, 390_000, order(quiet.video, hard.video, hard2.video, "y", "z"));
    expect(short.filter((p) => p.kind === "trailer")).toHaveLength(1);
    expect(long.filter((p) => p.kind === "trailer")).toHaveLength(3);
    const told = long.flatMap((p) => (p.kind === "between" ? p.films.map((f) => f.film.video) : []));
    expect(new Set(told).size).toBe(5);
    for (const p of long)
      if (p.kind === "between") expect((p.to - p.from) / 1000 / p.films.length).toBeGreaterThanOrEqual(CARD_S - 0.001);
  });

  it("gives a trailer the whole of its cut, and its hour from the running order", () => {
    const pieces = planBreak(0, 200_000, order("x", hard.video));
    const t = pieces.find((p) => p.kind === "trailer")!;
    expect((t.to - t.from) / 1000).toBeCloseTo(lengthOf(hard), 3);
    expect(t.kind === "trailer" && t.of.start).toBe(50 * MIN);
  });

  it("begins with another trailer each hour, but always with the next film's own where it has one", () => {
    const firsts = (next: string) =>
      [0, 1].map((h) => {
        const from = h * 60 * MIN;
        const coming = order(next, hard.video, hard2.video, quiet.video).map((s) => ({ ...s, start: s.start + from }));
        const t = planBreak(from, from + 5 * MIN, coming).find((p) => p.kind === "trailer")!;
        return t.trailer.video;
      });
    expect(new Set(firsts("x")).size).toBe(2);
    const own = TRAILERS.find((t) => ![quiet, hard, hard2].includes(t))!.video;
    expect(firsts(own)).toEqual([own, own]);
  });

  it("tells of crime by night only", () => {
    const told = (hour: number) => {
      const coming = order("x", "y", hard.video);
      coming[2].film.subject = "crime";
      return planBreak(hour * 60 * MIN, hour * 60 * MIN + 5 * MIN, coming)
        .flatMap((p) => (p.kind === "between" ? p.films : p.kind === "trailer" ? [p.of] : []))
        .some((s) => s.film.subject === "crime");
    };
    expect([10, 19, 20, 23, 3].map(told)).toEqual([false, false, true, true, true]);
  });

  it("has only what is next to tell where nothing coming has a trailer, and nothing at all in a few seconds", () => {
    expect(kinds(planBreak(0, 200_000, order("x", "y", "z")))).toEqual(["leave", "between", "enter"]);
    expect(kinds(planBreak(0, 30_000, order("x", "y")))).toEqual(["leave", "between", "enter"]);
    expect(kinds(planBreak(0, 30_000, opening(order("x", "y"))))).toEqual(["opening"]);
    expect(planBreak(0, 20_000, opening(order("x", "y")))).toEqual([]);
    expect(planBreak(0, 6_000, order("x", "y"))).toEqual([]);
  });

  it("stands in the middle of a long break at a place the next film belongs to, never beside its own films", () => {
    const at = (subject: Subject, seconds: number) => {
      const coming = order("x", quiet.video, hard.video, hard2.video);
      coming[0].film.subject = subject;
      const all = kinds(planBreak(0, seconds * 1000, coming));
      return all.filter((k) => ["desert", "ruin", "sky", "earth"].includes(k));
    };
    expect((["wild", "science", "ancient", "world"] as const).map((s) => at(s, 300))).toEqual([
      ["desert"],
      ["sky"],
      ["ruin"],
      ["earth"],
    ]);
    expect(at("wild", 120)).toEqual([]);
    for (const seconds of [150, 200, 260, 390]) {
      const all = kinds(planBreak(0, seconds * 1000, order("x", quiet.video, hard.video, hard2.video)));
      const own = all.map((k) => k in SPOT_S);
      for (let i = 1; i < own.length; i++) expect(own[i] && own[i - 1], all.join()).toBe(false);
    }
  });

  it("says where in it a television joins", () => {
    const pieces = planBreak(0, 200_000, order("x", quiet.video));
    const p = pieceAt(pieces, 18_200)!;
    expect(p.kind).toBe("trailer");
    expect(clockIn(p, 18_200)).toBeCloseTo(p.clock + 10, 3);
    expect(pieceAt(pieces, 200_000)).toBeNull();
  });
});
