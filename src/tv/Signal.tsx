// The signal: static in the player's on-air place, a bright band rolling through it, while the episode loads; the
// picture appears once it plays. Drawn small and scaled up, pixelated, like the mockup.
import { memo, useEffect, useRef } from "react";
import { ONAIR } from "../break/timeline";

export const SNOW_W = 384;
export const SNOW_H = 216;

export const Signal = memo(function Signal({ onView }: { onView: (canvas: HTMLCanvasElement) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => onView(canvas.current!), [onView]);
  const [left, top, width, height] = ONAIR;
  return (
    <canvas
      ref={canvas}
      data-signal
      width={SNOW_W}
      height={SNOW_H}
      aria-hidden
      className="invisible absolute z-2 [image-rendering:pixelated] data-on:visible"
      style={{ left, top, width, height }}
    />
  );
});
