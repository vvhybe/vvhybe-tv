// The idents' timing, which the stage draws and the sound cues: pure numbers, apart from three.js.
import type { Ident } from "../schedule/types";

/** The drop: the mark falls from 6.5 units onto the floor and bounces, each landing a little lower. */
export const DROP = (() => {
  const g = 22; // units/s²
  const e = 0.42; // what a bounce keeps of the speed
  const h = 6.5; // where it falls from
  const t0 = 0.35; // when it lets go
  const v0 = g * Math.sqrt((2 * h) / g) * e;
  const hits: number[] = [];
  for (let i = 0, at = t0 + Math.sqrt((2 * h) / g), v = v0; i < 4; i++, v *= e) {
    hits.push(at);
    at += (2 * v) / g;
  }
  /** the mark's height above the floor at t */
  const y = (t: number) => {
    if (t < t0) return h;
    if (t < hits[0]) return h - 0.5 * g * (t - t0) ** 2;
    for (let i = 0, v = v0; i < hits.length - 1; i++, v *= e)
      if (t < hits[i + 1]) return Math.max(0, v * (t - hits[i]) - 0.5 * g * (t - hits[i]) ** 2);
    return 0;
  };
  return { hits, y };
})();

/** When each ident's word shows, in seconds from its start. */
export const IDENT_WORD: Record<Ident, number> = { drop: 2.9, spin: 3.3, draw: 4.6 };

/** When each ident starts to leave, in seconds from its start. */
export const IDENT_OUT: Record<Ident, number> = { drop: 5.6, spin: 5.6, draw: 6.0 };
