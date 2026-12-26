import { describe, expect, it } from "vitest";
import { pieceAt, planBreak } from "../documentary/break/plan";
import { LISTING } from "../documentary/content/films";
import { TRAILERS } from "../documentary/content/trailers";
import { TOLD_OF } from "../documentary/director";
import { createProgramme } from "../documentary/schedule/programme";
import { SPOTS } from "../documentary/spots/spots";
import { COLUMNS, momentsOf, runFrom, stepTo } from "./moments";

const programme = createProgramme(LISTING);
const now = Date.UTC(2026, 11, 25, 12);
const { kinds, trailers } = momentsOf(programme, now);
const on = (at: number) => {
  const showing = programme.at(at);
  const pieces = planBreak(showing.ends, showing.until, programme.after(showing.start, TOLD_OF));
  return { showing, piece: pieceAt(pieces, at) };
};
const kind = (id: string) => kinds.find((m) => m.id === id)!;

describe("the channel's moments", () => {
  it("are taken from the running order, all of them still to come", () => {
    expect(kinds.map((m) => m.id)).toEqual([
      ...["break", "opening", "hard", "quiet", "next", "now"],
      ...["desert", "ruin", "sky", "earth", "leave", "enter"],
    ]);
    expect(kinds.length % COLUMNS).toBe(0); // whole rows, or the remote goes astray
    for (const m of [...kinds, ...trailers]) {
      expect(m.from).toBeGreaterThan(now);
      expect(m.to - m.from).toBeGreaterThan(8_000);
    }
  });

  it("begin and end with what they are named for", () => {
    for (const spot of SPOTS.filter((s) => s !== "leave"))
      expect(on(kind(spot).from).piece).toMatchObject({ kind: "spot", spot });
    expect(on(kind("next").from).piece?.kind).toBe("between");
    for (const tone of ["hard", "quiet"]) {
      const { piece } = on(kind(tone).from);
      expect(piece?.kind === "trailer" && piece.trailer.tone).toBe(tone);
      expect(kind(tone).to).toBe(piece!.to);
    }
  });

  it("show a whole break from the end of one film to the beginning of the next", () => {
    const { from, to } = kind("break");
    const { showing } = on(from);
    expect(from).toBeLessThan(showing.ends);
    expect(showing.ends - from).toBeGreaterThan(8_000);
    expect(to).toBeGreaterThan(showing.until + 5_000);
  });

  it("show the way out of a film after the last of that film: with less of it, the break would begin at once", () => {
    const { from, to } = kind("leave");
    const { showing } = on(from);
    expect(from).toBe(kind("break").from);
    expect(on(showing.ends).piece).toMatchObject({ kind: "spot", spot: "leave", to });
  });

  it("show a film as it begins, until its name has been told", () => {
    const { from, to } = kind("now");
    const { showing } = on(to);
    expect(from).toBeLessThan(showing.start);
    expect(to - showing.start).toBeGreaterThan(12_000);
  });

  it("have every film's trailer, each under its film's own name", () => {
    expect(trailers.map((m) => m.id).sort()).toEqual(TRAILERS.map((t) => t.video).sort());
    for (const m of trailers) {
      const { piece } = on(m.from);
      expect(piece?.kind === "trailer" && piece.trailer.video).toBe(m.id);
      expect(m.title).toBe(LISTING.films.find((f) => f.video === m.id)!.title);
    }
  });
});

describe("a moment's clock", () => {
  it("waits to be asked, then runs", () => {
    let t = 500;
    const run = runFrom(10_000, () => t);
    t = 4000; // the players are still being fetched
    expect(run.reached(10_000)).toBe(false);
    expect(run.clock.now()).toBe(10_000);
    t = 5500;
    expect(run.clock.now()).toBe(11_500);
    expect(run.reached(11_500)).toBe(true);
    expect(run.reached(11_600)).toBe(false);
  });
});

describe("the remote among the moments", () => {
  it("goes as Arabic is read, and stays among them", () => {
    expect(stepTo("ArrowLeft", 0, 10)).toBe(1);
    expect(stepTo("ArrowRight", 0, 10)).toBe(0);
    expect(stepTo("ArrowDown", 1, 10)).toBe(1 + COLUMNS);
    expect(stepTo("ArrowDown", 5, 10)).toBe(9); // the last row is short
    expect(stepTo("ArrowUp", 1 + COLUMNS, 10)).toBe(1);
    expect(stepTo("ArrowUp", 2, 10)).toBe(2);
    expect(stepTo("Enter", 2, 10)).toBeNull();
  });
});
