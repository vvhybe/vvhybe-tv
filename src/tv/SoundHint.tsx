// The channel comes on by itself with its sound off (a browser allows sound only after a key): this says so, at the
// foot of the screen, or its top where the foot is written on, until the first key turns the sound on.
import type { Ref } from "react";
import { WORDS } from "../content/words";
import { cx } from "../lib/cx";

export function SoundHint({ ref, top = false }: { ref: Ref<HTMLParagraphElement>; top?: boolean }) {
  return (
    <p
      ref={ref}
      data-sound-hint
      lang="ar"
      dir="rtl"
      className={cx(
        "pointer-events-none absolute left-1/2 z-8 flex -translate-x-1/2 items-center gap-4 rounded-full bg-black/65 px-8 py-3.5 font-ar text-[28px] text-bone data-gone:hidden",
        top ? "top-8" : "bottom-14",
      )}
    >
      <svg viewBox="0 0 24 24" className="size-8 flex-none" aria-hidden>
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        <path d="m16 9 5 6m0-6-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {WORDS.soundOff}
    </p>
  );
}
