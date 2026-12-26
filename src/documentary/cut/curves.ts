// The movements every cut is made of.
import { span } from "../../lib/motion";
import type { Shot, XY } from "./types";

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

export const shotAt = (shots: readonly Shot[], t: number) => shots.find((s) => t >= s.from && t < s.to);
