// Switched off: the dark floor, the mark standing on it (the stage, behind), and the words that ask for a key.
// The first key switches it on the way a tube television comes on: a dot, a line, then the white screen, which
// gives way to whatever the clock says is on.
import { memo, useEffect, useRef } from "react";
import { WORDS } from "../content/words";

export type SwitchOnView = { root: HTMLElement; words: HTMLElement; tube: HTMLElement; beam: HTMLElement };

export const SwitchOn = memo(function SwitchOn({ onView }: { onView: (view: SwitchOnView) => void }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = root.current!;
    onView({
      root: r,
      words: r.querySelector("[data-words]")!,
      tube: r.querySelector("[data-tube]")!,
      beam: r.querySelector("[data-beam]")!,
    });
  }, [onView]);
  return (
    <div ref={root} data-off className="pointer-events-none invisible absolute inset-0 z-7 data-on:visible">
      <p
        data-words
        lang="ar"
        dir="rtl"
        className="invisible absolute inset-x-0 top-[880px] text-center font-ar text-[56px] font-semibold text-bone data-on:visible"
      >
        {WORDS.switchedOff}
      </p>
      <div data-tube className="invisible absolute inset-0 bg-black data-on:visible">
        <div data-beam className="absolute top-1/2 left-1/2 -translate-1/2 rounded-full bg-white" />
      </div>
    </div>
  );
});
