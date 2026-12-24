// The channel's opening, just before a film: an eye wakes and sees what each channel saw; then every creature's, on the
// beat and on into the silence, the last of them ours; and his mark lands. Its clock is its music's own.
import { lerp, span } from "../../lib/motion";
import type { Creature } from "../eye/creatures";
import { behind, gaze, hit, in3, jolt, lastAt, out5, rise, shotAt } from "./curves";
import type { Look, Shot } from "./types";

export const OPENING_FROM = 14.9;
export const OPENING_TO = 38.4;
const WAKES = 17.5;
const EYES_FROM = 28.53;
const LANDS = 31.51;

const EYES: { of: Creature; at: number }[] = [
  { of: "hawk", at: EYES_FROM },
  { of: "leopard", at: 28.78 },
  { of: "owl", at: 29.03 },
  { of: "lion", at: 29.28 },
  { of: "cheetah", at: 29.53 },
  { of: "wolf", at: 29.83 },
  { of: "human", at: 30.2 },
];

const GRADE = "contrast(1.18) saturate(.86) brightness(.92)";
const LOW = 0.1;

export type OpeningCut = {
  shots: readonly Shot[];
  /** when each channel's name comes, with its first picture */
  names: readonly number[];
};

export function opening(cut: OpeningCut, t: number): Look {
  if (t < WAKES || t >= OPENING_TO) return { finish: { dark: 1 } };

  if (t < cut.shots[0].from + 0.56) {
    // it wakes; then in
    const shot = cut.shots[0];
    const dive = in3(span(t, 18.7, 19.42));
    const eye = {
      of: "human" as const,
      near: 1.02 + 0.03 * span(t, 17.5, 18.8) + 9 * dive,
      pupil: lerp(1.9, 0.85, out5(span(t, 17.6, 18.3))) + 1.5 * rise(t, 18.5, 19.3),
      hole: rise(t, 18.5, 18.85),
      into: rise(dive, 0, 0.3),
      look: gaze(t, 0.7 * (1 - dive)),
    };
    const place = dive < 1 ? behind(eye, 1.05, LOW * dive) : { k: 1.05, x: 0, y: LOW };
    return {
      picture: { shot, o: 1, filter: GRADE, ...place },
      eyes:
        dive < 1
          ? { a: eye, lids: out5(span(t, WAKES, 17.95)), rush: 0.3 * dive * (1 - dive), dusk: 1 - dive }
          : undefined,
      finish: { streak: 0.7 * hit(t, WAKES, 3) + 0.4 * hit(t, 19.06, 4), flash: 0.05 * hit(t, WAKES, 8) },
    };
  }

  if (t < EYES_FROM) {
    const shot = shotAt(cut.shots, t);
    if (!shot) return { finish: { dark: 1 } };
    const named = cut.names.includes(shot.from);
    const shake = jolt(t, (named ? 1 : 0.4) * hit(t, shot.from, 7));
    return {
      picture: {
        shot,
        k: 1.05 + 0.07 * hit(t, shot.from, 8) + 0.02 * (t - shot.from),
        x: shake[0],
        y: LOW + shake[1],
        o: 1,
        filter: GRADE,
      },
      finish: {
        streak: (named ? 0.8 : 0.3) * hit(t, shot.from, 5),
        flash: (named ? 0.09 : 0.04) * hit(t, shot.from, 10),
        ca: 0.004 + 0.02 * hit(t, shot.from, 8),
      },
    };
  }

  if (t < LANDS) {
    const { of, at } = EYES[lastAt(EYES, t)];
    const ours = of === "human";
    const dive = ours ? span(t, 30.85, 31.45) ** 2.4 : 0;
    return {
      eyes: {
        a: {
          of,
          near: 1.02 + 0.05 * hit(t, at, 9) + 0.045 * (t - at) + 11 * dive,
          pupil: 0.88 + 0.5 * hit(t, at, 6) + 1.3 * rise(dive, 0, 0.5),
          into: rise(dive, 0, 0.25),
          look: ours ? gaze(t, 0.5 * (1 - dive)) : [0, 0],
        },
        rush: 0.05 * hit(t, at, 16) + 0.3 * dive,
        dusk: 1 - 0.6 * dive,
      },
      finish: { streak: 0.22 * hit(t, at, 8), dark: rise(t, 31.36, 31.46) },
    };
  }

  const age = t - LANDS;
  const blow = hit(t, LANDS, 2.2);
  return {
    iris: {
      from: [0, 0, 1.95 + 0.05 * age],
      up: [Math.sin(0.05 * age), Math.cos(0.05 * age), 0],
      pupil: 0.7 + 0.05 * hit(t, LANDS, 3),
      radius: 1.3,
      light: 0.6,
      core: 0.55,
      burst: 0.13 + 1.1 * blow,
      sclera: 0.2,
      focus: 1,
      aperture: 0.3,
    },
    solid: {
      of: "mark",
      far: 5.1 - 2.4 * hit(t, LANDS, 8) + 0.05 * age,
      yaw: 0.95 * hit(t, LANDS, 2.4) - 0.16 + 0.05 * age,
      pitch: 0.05,
      rise: 0.3,
      sweep: -1.4 + 0.75 * age,
      lit: 0.95 + 1.1 * blow,
    },
    finish: {
      bars: 0.128 * (1 - out5(span(t, LANDS, 32.1))), // the bars are thrown open by it
      flash: 0.3 * hit(t, LANDS, 6),
      streak: 1.5 * blow,
      rays: 0.22 + 0.6 * blow,
      shake: jolt(t, 1.3 * hit(t, LANDS, 4)),
      dark: rise(t, 37.4, 38.2),
    },
  };
}
