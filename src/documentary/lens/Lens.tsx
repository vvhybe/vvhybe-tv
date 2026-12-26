// The layer of the lens (lens.ts), over the film: the dark, the bowl's shutter, the mark, and the dark round it, which goes on
// as far as the still ever stands from the middle.
import { memo, useEffect, useRef } from "react";
import { BOWL, type LensView } from "./lens";

export const Lens = memo(function Lens({ onView }: { onView: (v: LensView) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const shut = useRef<HTMLDivElement>(null);
  useEffect(() => onView({ root: root.current!, shut: shut.current! }), [onView]);
  return (
    <div
      ref={root}
      data-lens
      className="pointer-events-none invisible absolute inset-0 z-3 h-[1080px] w-[1920px] will-change-[transform,opacity]"
    >
      <div
        ref={shut}
        className="absolute bg-black will-change-[opacity]"
        style={{ left: 960 + BOWL.x - BOWL.w / 2, top: 540 + BOWL.y - BOWL.h / 2, width: BOWL.w, height: BOWL.h }}
      />
      <img src="/lens/mark.webp" alt="" className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 [box-shadow:0_0_0_350px_#000]" />
    </div>
  );
});
