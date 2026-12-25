// The channel's own short films: its opening, four idents, each at a place of its own, and the bumpers that leave a film
// and enter one. They are drawn and mixed once (onair/) and served whole, their sound with them, in public/onair.
export const SPOT_S = {
  opening: 26.8,
  desert: 10.4,
  ruin: 10.4,
  sky: 10.4,
  earth: 10.4,
  leave: 8.2,
  enter: 8.2,
} as const;

export type Spot = keyof typeof SPOT_S;
export const SPOTS = Object.keys(SPOT_S) as Spot[];

/** Its film; `light`, at half the frames a second, for a television that is not promised to play more. */
export const spotUrl = (spot: Spot, light = false) => `/onair/${light ? "light/" : ""}${spot}.mp4`;
/** What stands for it where it can't play, and on the page of the moments. */
export const stillUrl = (spot: Spot) => `/onair/${spot}.jpg`;
