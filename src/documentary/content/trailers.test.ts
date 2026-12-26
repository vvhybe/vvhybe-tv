import { describe, expect, it } from "vitest";
import { hard, HARD_S, HARD_SLOTS } from "../cut/hard";
import { quiet, QUIET_FROM, QUIET_SLOTS, QUIET_TO } from "../cut/quiet";
import type { Look, Shot, Slot } from "../cut/types";
import { TRAILERS, type HardTrailer } from "./trailers";

const shotsOf = (slots: readonly Slot[]) =>
  slots.map(({ from, to }): Shot => ({ video: "x", at: 0, from, to, still: 1 }));
const look = TRAILERS.find((t): t is HardTrailer => t.tone === "hard")!;
const HARD = { ...look, shots: shotsOf(HARD_SLOTS) };
const QUIET = { shots: shotsOf(QUIET_SLOTS) };

function* moments(cut: (t: number) => Look, from: number, to: number) {
  for (let t = from; t < to; t += 1 / 30) yield { t, look: cut(t) };
}
const all = [...moments((t) => hard(HARD, t), 0, HARD_S), ...moments((t) => quiet(QUIET, t), QUIET_FROM, QUIET_TO)];

describe("the trailers", () => {
  it("never leave an edge of the screen bare, but for the bars of the hard one", () => {
    const bare = all.filter(({ look: { pictures, finish } }) =>
      pictures?.some(({ k, x, y }) => {
        const bar = finish.bars ?? 0.128;
        return k / 2 - Math.abs(x) < 0.5 || k / 2 - Math.abs(y) < 0.5 - bar;
      }),
    );
    expect(bare.map(({ t }) => t.toFixed(2))).toEqual([]);
  });

  it("have the film on, but for the dark before a blow", () => {
    const dark = all.filter(({ look: { pictures } }) => !pictures).map(({ t }) => t);
    expect(dark.every((t) => (t > 2.1 && t < 4.4) || (t > 19.6 && t < 20.5))).toBe(true);
  });

  it("never dissolve more than two pictures at once", () => {
    expect(Math.max(...all.map(({ look: { pictures } }) => pictures?.length ?? 0))).toBe(2);
  });
});
