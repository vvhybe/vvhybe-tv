// The way into a film, whenever the channel joins one: the mark, in silver in the dark, until the film is playing behind
// it; then in through its upper bowl, as in the channel's own films. It has no length of its own: it waits.
import { rise } from "./curves";
import type { Look } from "./types";

/** From the film's first moving picture to the whole of it. */
export const ENTER_S = 1.9;

/** `t` seconds since the mark came up, and `ready` since the film began to play (null while it has not). */
export function joining(t: number, ready: number | null): Look {
  const r = ready ?? 0;
  const dive = rise(r, 0.55, ENTER_S) ** 2.2;
  return {
    lens:
      dive < 1
        ? {
            near: 1 + 0.004 * Math.min(t, 12) + 17 * dive,
            into: rise(dive, 0, 0.3),
            open: rise(r, 0, 0.7),
            o: rise(t, 0.15, 0.9),
          }
        : undefined,
    finish: { bars: 0, vignette: 0.4 * (1 - dive), grain: 0.03 * (1 - dive), ca: 0 },
  };
}
