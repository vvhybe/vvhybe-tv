// The way into a film, whenever the channel joins one: an eye, awake in the dark until the film is playing behind it,
// then in through its pupil. It has no length of its own: it waits.
import { behind, gaze, rise } from "./curves";
import type { Look, RGB } from "./types";

/** From the film's first moving picture to the whole of it. */
export const ENTER_S = 1.9;
const LAMP: RGB = [1.08, 1, 0.88];

/** `t` seconds since the eye opened, and `ready` since the film began to play (null while it has not). */
export function joining(t: number, ready: number | null): Look {
  const r = ready ?? 0;
  const see = rise(r, 0, 0.7);
  const dive = rise(r, 0.55, ENTER_S) ** 2.2;
  const eye = {
    of: "human" as const,
    near: 1.02 + 0.03 * Math.min(t, 8) * 0.25 + 10 * dive,
    pupil: 1 + 0.03 * Math.sin(t * 1.7) + 1.2 * see + 1.1 * dive,
    hole: see,
    into: rise(dive, 0, 0.3),
    look: gaze(t, 0.7 * (1 - dive)),
  };
  return {
    film: behind(eye, 1),
    eyes:
      dive < 1
        ? { a: eye, lids: rise(t, 0.15, 0.9), rush: 0.3 * dive * (1 - dive), dusk: 1 - dive, tone: LAMP }
        : undefined,
    finish: { bars: 0, vignette: 0.75 * (1 - dive), grain: 0.03 * (1 - dive), ca: 0.003 * (1 - dive) },
  };
}
