// A screen too small for YouTube's player to stay 200 px across: the channel stays switched off and says so.
import { memo, useEffect, useRef } from "react";
import { WORDS } from "../content/words";

export const TooSmall = memo(function TooSmall({ onView }: { onView: (el: HTMLElement) => void }) {
  const root = useRef<HTMLParagraphElement>(null);
  useEffect(() => onView(root.current!), [onView]);
  return (
    <div className="pointer-events-none absolute inset-0 z-8 grid place-items-center">
      <p
        ref={root}
        data-too-small
        lang="ar"
        dir="rtl"
        className="invisible px-24 text-center font-ar text-[120px] leading-[1.3] font-bold text-bone data-on:visible"
      >
        {WORDS.tooSmall}
      </p>
    </div>
  );
});
