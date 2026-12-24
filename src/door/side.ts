import type { MouseEventHandler, PointerEvent } from "react";
import type { DoorLayout } from "./layout";
import type { NowOn } from "./nowOn";

/** What the door tells each of its two sides. */
export type SideProps = {
  layout: DoorLayout;
  on: NowOn | null;
  /** it has the browser's focus: the arrows, the mouse or a finger are on it, and OK opens it */
  looked: boolean;
  chosen: boolean;
  onClick: MouseEventHandler;
  onLook: () => void;
};

/** A mouse that moves takes the focus where it goes; one left lying on the screen when the door opens doesn't. */
export const takeFocus = (e: PointerEvent<HTMLElement>) => {
  if ((e.movementX || e.movementY) && document.activeElement !== e.currentTarget)
    e.currentTarget.focus({ preventScroll: true });
};
