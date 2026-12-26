// The mark as a lens: a still of it in silver (public/lens/mark.webp, made by onair/lens.py), its upper bowl cut open. It is
// only moved, scaled and faded, so any television can go in through it.
import type { LensLook } from "../cut/types";
import { clamp01 } from "../../lib/motion";

/** Where the bowl's middle is in the still, from the still's own; and how large the bowl is, in the stage's pixels. */
export const BOWL = { x: 9, y: -228, w: 140, h: 214 };
/** Nearer than this, all of the screen is inside the bowl, and what is left of the metal goes. */
const INSIDE = 13;

export type LensView = {
  root: HTMLElement;
  /** what fills the bowl until it opens */
  shut: HTMLElement;
};

/** Where the still stands: the bowl's middle keeps its place as it comes nearer, or goes to the middle of the screen. */
export function placeOf({ near, into }: Pick<LensLook, "near" | "into">) {
  const to = (at: number) => at * (1 - into) - at * near;
  return { x: to(BOWL.x), y: to(BOWL.y), k: near };
}

export function drawLens({ root, shut }: LensView, look: LensLook | undefined) {
  const o = look ? look.o * clamp01((INSIDE + 3 - look.near) / 3) : 0;
  const seen = o > 0.002 ? "visible" : "hidden";
  if (root.style.visibility !== seen) root.style.visibility = seen;
  if (!look || !o) return;
  const { x, y, k } = placeOf(look);
  root.style.opacity = o.toFixed(3);
  root.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(4)})`;
  shut.style.opacity = (1 - look.open).toFixed(3);
}
