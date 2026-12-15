// What a small screen plays. The player is never under 200×200 real px, so the stage's scale decides: everything at
// 0.45 and up (the break's small place, 800×450, is 360×203 there); below, the shrinks become cuts and the player
// keeps its on-air place; under 0.21, where even that drops under 200 px, the channel stays switched off.
import { ONAIR, type Rect } from "../break/timeline";

export type SmallMode = "full" | "cuts" | "too-small";

export const smallMode = (scale: number): SmallMode => (scale < 0.21 ? "too-small" : scale < 0.45 ? "cuts" : "full");

/** The end credits' place for the player: aside, on the left, while what's next takes the screen. */
export const CREDITS: Rect = [96, 318, 896, 504];

/** The break plays whole, or, on a small screen, cuts the player out and back in its on-air place. */
export type BreakMode = "full" | "cuts";
export const breakMode = (scale: number): BreakMode => (smallMode(scale) === "full" ? "full" : "cuts");

export const creditsRect = (mode: SmallMode): Rect => (mode === "full" ? CREDITS : ONAIR);
