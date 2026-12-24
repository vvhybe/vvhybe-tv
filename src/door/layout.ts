// The door's picture: two channels either side of a slanting seam, side by side on a wide screen, one over the other
// on a tall one. The seam leans away from the channel that is looked at, and off the screen when it is chosen.
import type { ChannelName } from "../site/route";

export type DoorState = { focus: ChannelName; chosen: ChannelName | null };

/** The seam's slant, in degrees. */
export const SLANT = 7;
const LEAN = 0.09; // of the screen, towards the channel not looked at
const OFF = 0.12; // past the edge, so the slant clears the corners

export type DoorLayout = {
  w: number;
  h: number;
  tall: boolean;
  /** where the seam crosses the middle, along the axis it moves on */
  seam: number;
  /** the middle of each channel's side */
  middle: Record<ChannelName, number>;
};

/** The children's side is on the right, where Arabic starts, or on top. */
export function doorLayout(tall: boolean, { focus, chosen }: DoorState): DoorLayout {
  const [w, h] = tall ? [1080, 1920] : [1920, 1080];
  const size = tall ? h : w;
  const kidsFirst = tall ? 1 : -1; // which way the seam moves to give the children's side more room
  const lean = (c: ChannelName) => (c === "kids" ? kidsFirst : -kidsFirst);
  const seam = chosen ? (lean(chosen) > 0 ? size * (1 + OFF) : size * -OFF) : size * (0.5 + LEAN * lean(focus));
  // what is chosen comes to the middle of the screen; what is not stays where it was, going dark
  const at = Math.min(size, Math.max(0, seam));
  const [before, after] = [at / 2, (at + size) / 2];
  const middle = tall ? { kids: before, documentary: after } : { kids: after, documentary: before };
  return { w, h, tall, seam, middle };
}

/** The transform that puts a side's own middle where the layout has it. */
export const placeOf = ({ w, h, tall, middle }: DoorLayout, channel: ChannelName, scale: number) =>
  `translate(${tall ? w / 2 : middle[channel]}px, ${tall ? middle[channel] : h / 2}px) scale(${scale})`;

/** The channel an arrow points at: right or up to the children's, left or down to the documentaries. */
export const towards = (key: string): ChannelName | null =>
  key === "ArrowRight" || key === "ArrowUp"
    ? "kids"
    : key === "ArrowLeft" || key === "ArrowDown"
      ? "documentary"
      : null;
