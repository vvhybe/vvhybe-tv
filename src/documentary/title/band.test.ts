import { describe, expect, it } from "vitest";
import { TRAILERS, type HardTrailer, type QuietTrailer } from "../content/trailers";
import { hard, HARD_S } from "../cut/hard";
import { quiet, QUIET_TO } from "../cut/quiet";
import type { SolidLook } from "../cut/types";
import { BAND } from "./band";

/** Half of the tallest name there is, in the scene's units (letters.ts holds every name to it). */
const HALF = 0.43;

/** Where a name's top and foot are on the stage, in pixels, seen as solid.ts's camera sees it. */
function edges({ far, rise }: SolidLook) {
  const unit = 540 / (0.42 * far);
  return [540 - (rise + HALF) * unit, 540 - (rise - HALF) * unit];
}
/** Every moment of a cut that has a name in it. */
function* named(look: (t: number) => { solid?: SolidLook }, from: number, to: number) {
  for (let t = from; t < to; t += 1 / 60) {
    const { solid } = look(t);
    if (solid) yield { t, solid };
  }
}
const tone = <T>(t: string) => TRAILERS.find((x) => x.tone === t) as T;

describe("the band a name is drawn on", () => {
  it("holds the whole of every name, but for the two frames in which one slams", () => {
    const h = tone<HardTrailer>("hard");
    const q = tone<QuietTrailer>("quiet");
    const out = [
      ...named((t) => hard({ ...h, shots: [] }, t), 20.42 + 2 / 60, HARD_S),
      ...named((t) => quiet({ ...q, shots: [] }, t), 69, QUIET_TO),
    ].filter(({ solid }) => {
      const [top, foot] = edges(solid);
      return top < BAND.top || foot > BAND.top + BAND.height;
    });
    expect(out.map(({ t }) => t.toFixed(2))).toEqual([]);
  });
});
