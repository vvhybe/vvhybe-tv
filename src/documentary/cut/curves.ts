// The movements every cut is made of.
import { lerp, span } from "../../lib/motion";
import { CREATURES, IRIS } from "../eye/creatures";
import type { EyeLook, Place, Shot, XY } from "./types";

export const smooth = (x: number) => x * x * (3 - 2 * x);
export const out5 = (x: number) => 1 - (1 - x) ** 5;
export const in3 = (x: number) => x ** 3;
/** Eased from 0 to 1 while t goes from a to b. */
export const rise = (t: number, a: number, b: number) => smooth(span(t, a, b));
/** A blow at `at`, and its fall. */
export const hit = (t: number, at: number, fall = 5) => (t < at ? 0 : Math.exp(-(t - at) * fall));

/** The same number for the same n, anywhere between 0 and 1. */
export const chance = (n: number) => {
  const x = Math.sin(n * 91.7) * 43758.5453;
  return x - Math.floor(x);
};

/** The camera shaken, `k` strong, thirty times a second. */
export const jolt = (t: number, k: number): XY => {
  if (k < 0.01) return [0, 0];
  const n = Math.floor(t * 30);
  return [(chance(n) - 0.5) * 0.022 * k, (chance(n + 7) - 0.5) * 0.03 * k];
};

/** Where an eye looks: it never holds still, it leaps a little and rests. */
export function gaze(t: number, k = 1): XY {
  const n = Math.floor(t * 1.7);
  const leap = rise(t * 1.7 - n, 0, 0.09);
  const at = (i: number, s: number) => (chance(i * 3 + s) - 0.5) * 0.05;
  return [k * lerp(at(n - 1, 1), at(n, 1), leap), k * lerp(at(n - 1, 2), at(n, 2), leap)];
}

/** A picture placed behind the pupil it is seen through: as large as that needs, and never larger than `whole`. */
export function behind(e: EyeLook, whole: number, low = 0): Place {
  const [x, y, , tall] = CREATURES[e.of].pupil;
  const off = IRIS * e.near * (1 - (e.into ?? 0));
  const k = (2.35 * tall * e.pupil * IRIS * e.near) / 1080;
  return { k: Math.min(whole, Math.max(0.3, k)), x: (off * x) / 1920, y: (off * y) / 1080 + low };
}

export const shotAt = (shots: readonly Shot[], t: number) => shots.find((s) => t >= s.from && t < s.to);
/** The last of a list of moments that has come. */
export const lastAt = <T extends { at: number }>(list: readonly T[], t: number) => {
  let i = 0;
  while (i + 1 < list.length && list[i + 1].at <= t) i++;
  return i;
};
