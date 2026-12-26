// The quiet trailer, for the living world and what is far away: nothing strikes. A small creature; the eyes of others,
// each growing out of the pupil of the one before; a human's, and the film inside it; its name in the evening light.
// Its clock is the music's own: it begins 43 seconds into "The Great Sea".
import { ease, lerp } from "../../lib/motion";
import type { Creature } from "../eye/creatures";
import { behind, gaze, lastAt, rise } from "./curves";
import type { EyeLook, Grade, Look, Picture, Place, RGB, Shot } from "./types";

export const QUIET_FROM = 43.3;
export const QUIET_TO = 76.6;

export const QUIET_SLOTS: readonly (readonly [number, number])[] = [
  [43.3, 46.6],
  [45.6, 49.6],
  [54, 60.4],
  [59.3, 62.9],
  [61.9, 65.7],
  [64.7, 67.9],
  [66.9, 69.9],
  [68.9, QUIET_TO],
];

export type QuietCut = {
  shots: readonly Shot[];
  /** in the second shot, the creature's eye: where it is, 0 to 1, and how large to make it */
  first: Place;
  /** the eye that grows out of it: the nearest to its own */
  kin: Exclude<Creature, "human">;
};

const COME = [47.35, 48.7, 49.85, 51.0, 52.1, 53.25];
const OURS = 54.45;
const LIVING: Exclude<Creature, "human">[] = ["lion", "hawk", "leopard", "owl", "cheetah", "wolf"];
const EVENING: RGB = [1.05, 1, 0.92];
/** The haze of a warm day over the first of it, nearly none later, and the evening behind the name. */
const DAY: Grade = { veil: [0.62, 0.42, 0.2], by: 0.12 };
const LATER: Grade = { veil: [0.62, 0.42, 0.2], by: 0.03 };
const DUSK: RGB = [0.012, 0.008, 0.004];

/** The six creatures, the film's own kin first, and then us. */
function eyesOf(kin: QuietCut["kin"]) {
  const from = LIVING.indexOf(kin);
  const order = COME.map((at, i) => ({ of: LIVING[(from + i) % LIVING.length] as Creature, at }));
  return [...order, { of: "human" as Creature, at: OURS }];
}

export function quiet(cut: QuietCut, t: number): Look {
  const finish: Look["finish"] = {
    bars: 0,
    vignette: 0.16,
    grain: 0.008,
    ca: 0,
    bloom: 0.16,
    dark: 1 - rise(t, 43.35, 44.8) + rise(t, QUIET_TO - 0.9, QUIET_TO - 0.05),
  };
  const look: Look = { finish };

  const [under, over] = cut.shots.filter((s) => t >= s.from && t < s.to);
  const still = (shot: Shot): Picture => ({
    shot,
    k: 1.03 + 0.011 * (t - shot.from),
    x: 0,
    y: 0,
    o: 1,
  });
  if (under) {
    look.picture = still(under);
    Object.assign(finish, t < 52 ? DAY : LATER);
  }
  if (over) look.over = { ...still(over), o: rise(t, over.from, under.to) };

  if (look.picture && t > 45.6 && t < 50) {
    // towards the creature's eye, which is the first of them
    const u = rise(t, 46.1, 48.3);
    const { x, y, k } = cut.first;
    Object.assign(look.picture, { k: lerp(look.picture.k, k, u), x: (0.5 - x) * k * u, y: (0.5 - y) * k * u });
  }

  if (t > COME[0] && t < 59.7) {
    const eyes = eyesOf(cut.kin);
    const i = lastAt(eyes, t);
    const { of, at } = eyes[i];
    const grown = rise(t, at, at + (i ? 0.95 : 1.15));
    const dive = rise(t, 57, 59.7) ** 2.6; // through the last of them
    const near = 1.02 + 0.011 * (t - COME[0]) + 10 * dive;
    const look2 = gaze(t * 0.5, 0.6 * (1 - dive));
    // it comes out of the dark, and the light finds it
    const pupil = (n: number) =>
      0.9 + 0.4 * Math.exp(-Math.max(0, t - eyes[n].at - 0.25) * 2.2) + 0.02 * Math.sin(t * 1.9);
    const now: EyeLook = { of, near, look: look2, pupil: pupil(i) };
    if (of === "human") {
      now.pupil += 1.05 * rise(t, 55.5, 57.2) + 0.5 * dive;
      now.hole = rise(t, 55.6, 56.9);
      now.into = rise(dive, 0, 0.3);
    }
    const before: EyeLook | null = i ? { of: eyes[i - 1].of, near, look: look2, pupil: pupil(i - 1) } : null;
    const through = (now.hole ?? 0) > 0.99 && dive > 0.985;
    if (!through)
      look.eyes = {
        a: grown === 1 ? now : before,
        b: grown < 1 ? now : null,
        edge: 0.05 + 4.1 * grown ** 1.35,
        rush: 0.26 * dive * (1 - dive),
        dusk: 1 - dive,
        tone: EVENING,
      };
    if (look.picture && t >= 54) Object.assign(look.picture, behind(now, 1.06));
  }

  if (t > 69) {
    const age = t - 69.25;
    const up = rise(t, 69.2, 71.6);
    if (t > 69.6) Object.assign(finish, { veil: DUSK, by: 0.42 * rise(t, 69.6, 71.5) });
    look.solid = {
      far: 4.7 - 0.05 * age,
      yaw: -0.1 + 0.03 * age,
      pitch: 0.04,
      rise: 0.13,
      sweep: -1.7 + 0.55 * age,
      lit: 0.25 + 0.85 * up,
      seen: ease.inOut(rise(t, 69.2, 70.6)) * (1 - rise(t, QUIET_TO - 1.3, QUIET_TO - 0.5)),
    };
    finish.rays = 0.1 * up;
  }
  return look;
}
