// The quiet trailer, for the living world and what is far away: nothing strikes. Long looks at the film, each dissolving
// into the next, and its name in the evening light. Its clock is the music's own: it begins 43 seconds into "The Great
// Sea".
import { ease } from "../../lib/motion";
import { rise } from "./curves";
import type { Grade, Look, Picture, RGB, Shot, Slot } from "./types";

export const QUIET_FROM = 43.3;
export const QUIET_TO = 76.6;

/** Where its shots go, on its clock: eight picked for it, and the glimpse there is of every film, for a longer look. */
export const QUIET_SLOTS: readonly Slot[] = [
  { from: QUIET_FROM, to: 46.6, of: 0 },
  { from: 45.6, to: 49.6, of: 1 },
  { from: 48.5, to: 55, of: "glimpse", later: 4 },
  { from: 54, to: 60.4, of: 2 },
  { from: 59.3, to: 62.9, of: 3 },
  { from: 61.9, to: 65.7, of: 4 },
  { from: 64.7, to: 67.9, of: 5 },
  { from: 66.9, to: 69.9, of: 6 },
  { from: 68.9, to: QUIET_TO, of: 7 },
];

export type QuietCut = { shots: readonly Shot[] };

/** The haze of a warm day over the first of it, nearly none later, and the evening behind the name. */
const DAY: Grade = { veil: [0.62, 0.42, 0.2], by: 0.12 };
const LATER: Grade = { veil: [0.62, 0.42, 0.2], by: 0.03 };
const DUSK: RGB = [0.012, 0.008, 0.004];

export function quiet({ shots }: QuietCut, t: number): Look {
  const still = (shot: Shot): Picture => ({ shot, k: 1.03 + 0.011 * (t - shot.from), x: 0, y: 0, o: 1 });
  const [under, over] = shots.filter((s) => t >= s.from && t < s.to);
  const pictures = under && [still(under)];
  if (over) pictures.push({ ...still(over), o: rise(t, over.from, under.to) });

  const day = 1 - rise(t, 48.5, 55);
  const finish: Look["finish"] = {
    ...(pictures && { veil: DAY.veil, by: LATER.by + (DAY.by - LATER.by) * day }),
    bars: 0,
    vignette: 0.16,
    grain: 0.008,
    ca: 0,
    bloom: 0.16,
    dark: 1 - rise(t, 43.35, 44.8) + rise(t, QUIET_TO - 0.9, QUIET_TO - 0.05),
  };
  if (t <= 69) return { pictures, finish };

  const age = t - 69.25;
  const up = rise(t, 69.2, 71.6);
  if (t > 69.6) Object.assign(finish, { veil: DUSK, by: 0.42 * rise(t, 69.6, 71.5) });
  finish.rays = 0.1 * up;
  return {
    pictures,
    solid: {
      far: 4.7 - 0.05 * age,
      yaw: -0.1 + 0.03 * age,
      pitch: 0.04,
      rise: 0.13,
      sweep: -1.7 + 0.55 * age,
      lit: 0.25 + 0.85 * up,
      seen: ease.inOut(rise(t, 69.2, 70.6)) * (1 - rise(t, QUIET_TO - 1.3, QUIET_TO - 0.5)),
    },
    finish,
  };
}
