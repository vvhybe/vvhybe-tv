import { describe, expect, it } from "vitest";
import { hard, HARD_SLOTS } from "../cut/hard";
import { quiet, QUIET_SLOTS } from "../cut/quiet";
import type { Shot } from "../cut/types";
import { LISTING } from "./films";
import { TRAILERS, type Trailer } from "./trailers";

const shotsOf = (t: Trailer) =>
  (t.tone === "hard" ? HARD_SLOTS : QUIET_SLOTS).map(([from, to], i): Shot => ({
    video: t.video,
    at: t.seconds[i],
    from,
    to,
    still: 1,
  }));

/** The picture out of which the first eye comes, when it is nearest: where a point of it is on the screen, 0 to 1. */
function nearest(t: Trailer) {
  const shots = shotsOf(t);
  const picture = (t.tone === "hard" ? hard({ ...t, shots }, 19.6) : quiet({ ...t, shots }, 48.3)).picture!;
  return (x: number, y: number) => ({
    x: 0.5 + (x - 0.5) * picture.k + picture.x,
    y: 0.5 + (y - 0.5) * picture.k + picture.y,
  });
}

describe("the trailers", () => {
  it.each(TRAILERS.map((t) => [t.name.text, t] as const))("%s has a shot for every place, all of its film", (_, t) => {
    const film = LISTING.films.find((f) => f.video === t.video)!;
    expect(t.seconds).toHaveLength((t.tone === "hard" ? HARD_SLOTS : QUIET_SLOTS).length);
    for (const s of t.seconds) {
      expect(s).toBeGreaterThanOrEqual(film.start);
      expect(s).toBeLessThan(film.end);
    }
  });

  it.each(TRAILERS.map((t) => [t.name.text, t] as const))("%s brings its eye to the middle, no edge bare", (_, t) => {
    const point = t.tone === "hard" ? t.match : t.first;
    const at = nearest(t);
    expect(at(point.x, point.y).x).toBeCloseTo(0.5, 2);
    expect(at(point.x, point.y).y).toBeCloseTo(0.5, 2);
    const bar = t.tone === "hard" ? 0.1 : 0; // the hard one has black bars, above and below
    expect(at(0, 0).x).toBeLessThanOrEqual(0.001);
    expect(at(1, 1).x).toBeGreaterThanOrEqual(0.999);
    expect(at(0, 0).y).toBeLessThanOrEqual(bar);
    expect(at(1, 1).y).toBeGreaterThanOrEqual(1 - bar);
  });
});
