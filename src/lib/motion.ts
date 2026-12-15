/** Small motion helpers, shared by everything that moves on a clock. */
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Where t is between a and b, from 0 to 1, held at either end. */
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export const ease = {
  out3: (x: number) => 1 - (1 - x) ** 3,
  inOut: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2),
};
