// The film's name, which everyone knows by now: a gentle reminder, not a label. It comes into focus out of the mark a
// little after the film begins, right to left as Arabic is written, stays a while, and goes back into the mark; then
// again about every ten minutes.
import { ease, span } from "../../lib/motion";
import { out5, rise } from "../cut/curves";

const FIRST_S = 2.6;
const EVERY_S = 600;
const COME = 1.7;
const GO = 7.2;
const GONE = 8.7;

/** Seconds into a reminder, `t` seconds after the film came on; null between two. */
export function reminderAt(t: number): number | null {
  const r = t < FIRST_S ? -1 : (t - FIRST_S) % EVERY_S;
  return r >= 0 && r < GONE ? r : null;
}

export type Reminder = {
  /** how far the mark has turned to the name it is about to say */
  turned: number;
  /** the shade under the name */
  shade: number;
  /** how much of the name has come */
  told: number;
  /** where the focus has reached, in hundredths of the way from the mark */
  focus: number;
  /** how far the name still is from its place, in pixels */
  off: number;
};

export function reminder(r: number): Reminder {
  const told = r < GO ? rise(r, 0.25, COME) : 1 - rise(r, GO, GONE - 0.1);
  return {
    told,
    turned: Math.sin(Math.PI * span(r, 0, 2.2)) ** 2,
    shade: ease.inOut(span(r, 0.1, 1.2)) * (1 - ease.inOut(span(r, GO + 0.3, GONE))),
    focus: -34 + 168 * told,
    off: 16 * (1 - out5(span(r, 0.2, 2.6))) - 0.9 * r,
  };
}
