// A pointer that lies still over a channel is hidden, and is back as soon as it moves: on a television it is huge, there
// is nowhere to put it away, and there is nothing in a channel to point at. styles.css has what the mark does.
import { useEffect } from "react";

export const REST_MS = 2500;
const RESTS = "data-pointer-rests";

export function hideAtRest(
  root: Pick<Element, "toggleAttribute"> = document.documentElement,
  page: EventTarget = window,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let at = "";
  const wake = () => {
    root.toggleAttribute(RESTS, false);
    clearTimeout(timer);
    timer = setTimeout(() => root.toggleAttribute(RESTS, true), REST_MS);
  };
  const moved = (e: Event) => {
    const { screenX, screenY } = e as PointerEvent;
    // a browser tells of a move whenever the page changes under a pointer that lies still, and a channel always changes
    if (at === (at = `${screenX},${screenY}`)) return;
    wake();
  };
  page.addEventListener("pointermove", moved);
  page.addEventListener("pointerdown", wake);
  wake();
  return () => {
    clearTimeout(timer);
    page.removeEventListener("pointermove", moved);
    page.removeEventListener("pointerdown", wake);
    root.toggleAttribute(RESTS, false);
  };
}

/** For as long as a channel is on the screen. */
export const usePointerAtRest = () => useEffect(() => hideAtRest(), []);
