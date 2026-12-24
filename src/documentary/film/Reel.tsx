// Where the films of a break play: under everything the cuts draw, and under the film that is on air, behind which its
// players start.
import { memo, useEffect, useRef } from "react";
import type { ReelView } from "./reel";

const BOX = "absolute flex items-center justify-center overflow-hidden bg-black";

export const Reel = memo(function Reel({ onView }: { onView: (v: ReelView) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const stills = useRef<(HTMLImageElement | null)[]>([]);
  useEffect(() => {
    const el = root.current!;
    onView({
      root: el,
      stills: stills.current.filter((img) => img !== null),
      makeBox() {
        const box = document.createElement("div");
        box.className = BOX;
        el.prepend(box);
        return box;
      },
    });
  }, [onView]);
  return (
    <div ref={root} data-reel aria-hidden className="pointer-events-none absolute inset-0 z-1 overflow-hidden">
      {[0, 1].map((i) => (
        <img
          key={i}
          ref={(img) => void (stills.current[i] = img)}
          alt=""
          className="absolute inset-0 z-0 h-[1080px] w-[1920px] object-cover"
        />
      ))}
      <div className="absolute inset-0 z-1 bg-black" />
    </div>
  );
});
