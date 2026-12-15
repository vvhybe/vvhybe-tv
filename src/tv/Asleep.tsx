// Outside the hours on air: the mark asleep on its dark floor (the stage, behind), and when the channel wakes.
import { memo, useEffect, useRef } from "react";

export type AsleepView = { root: HTMLElement; words: HTMLElement };

export const Asleep = memo(function Asleep({ onView }: { onView: (view: AsleepView) => void }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => onView({ root: root.current!, words: root.current!.querySelector("[data-words]")! }), [onView]);
  return (
    <div ref={root} data-asleep className="pointer-events-none invisible absolute inset-0 z-6 data-on:visible">
      <p
        data-words
        lang="ar"
        dir="rtl"
        className="absolute inset-x-0 top-[170px] text-center font-ar text-[64px] font-semibold text-dim"
      />
    </div>
  );
});
