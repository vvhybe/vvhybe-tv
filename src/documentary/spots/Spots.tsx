// Where the channel's own films play: over the whole of a break, and under the hint about the sound.
import { memo, useEffect, useRef } from "react";
import type { SpotView } from "./player";

const LAYER = "invisible absolute inset-0 h-[1080px] w-[1920px]";

export const Spots = memo(function Spots({ onView }: { onView: (v: SpotView) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const still = useRef<HTMLImageElement>(null);
  useEffect(() => onView({ root: root.current!, video: video.current!, still: still.current! }), [onView]);
  return (
    <div ref={root} data-spot aria-hidden className={`pointer-events-none z-7 bg-black ${LAYER}`}>
      <video ref={video} muted playsInline preload="auto" className={LAYER} />
      <img ref={still} alt="" className={LAYER} />
    </div>
  );
});
