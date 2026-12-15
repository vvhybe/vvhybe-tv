import { describe, expect, it } from "vitest";
import { PIECES } from "../mark/pieces";
import { foldLines, LINE_W } from "./lines";
import { cornersOf, FRAME, type Fold } from "./timeline";

const same = (p: readonly [number, number]): [number, number] => [p[0], p[1]];
const fold = (v: number, more: Partial<Fold> = {}): Fold => ({
  m: v,
  s: v,
  go: v,
  flat: v,
  fill: 0,
  opacity: 1,
  noMiddle: false,
  ...more,
});

describe("the mark as lines", () => {
  it("is the mark itself when folded up", () => {
    const l = foldLines(FRAME, fold(0), same, 184);
    for (const k of Object.keys(PIECES) as (keyof typeof PIECES)[]) expect(l.pts[k]).toEqual(PIECES[k].map(same));
    expect(l.color).toBe("rgb(74,124,255)");
  });

  it("is four corners round the frame and a line across its middle when open", () => {
    const l = foldLines(FRAME, fold(1), same, 184);
    const c = cornersOf(FRAME);
    expect(l.pts.tl).toEqual(c.tl);
    expect(l.pts.br).toEqual(c.br);
    const [x, y, w, h] = FRAME;
    expect(l.pts.y).toEqual([
      [x, y + h / 2],
      [x + w / 2, y + h / 2],
      [x + w, y + h / 2],
    ]);
    expect(l.color).toBe("rgb(236,235,230)");
  });

  it("thickens from a line to the mark's own stroke", () => {
    expect(foldLines(FRAME, fold(1), same, 184).width).toBe(LINE_W);
    expect(foldLines(FRAME, fold(0, { fill: 1 }), same, 184).width).toBe(184);
  });
});
