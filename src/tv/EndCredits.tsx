// The end credits: the show fades out, and on the left the next show's own seconds play in its place; on the right,
// what's next takes the screen: «التالي», its picture, its name handwritten, its episode and its time, and smaller,
// the two after it.
import { memo, useEffect, useRef } from "react";
import { WORDS } from "../content/words";
import { Hand } from "./Hand";

type Then = { picture: HTMLImageElement; name: HTMLElement; at: HTMLElement };
export type CreditsView = {
  root: HTMLElement;
  picture: HTMLImageElement;
  name: HTMLElement;
  line: HTMLElement;
  then: Then[];
};

export const EndCredits = memo(function EndCredits({ onView }: { onView: (view: CreditsView) => void }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const r = root.current!;
    onView({
      root: r,
      picture: r.querySelector("[data-pic]")!,
      name: r.querySelector("[data-hand]")!,
      line: r.querySelector("[data-e]")!,
      then: [...r.querySelectorAll("[data-then]")].map((t) => ({
        picture: t.querySelector("img")!,
        name: t.querySelector("b")!,
        at: t.querySelector("em")!,
      })),
    });
  }, [onView]);
  return (
    <section
      ref={root}
      data-credits
      lang="ar"
      dir="rtl"
      className="absolute top-[230px] right-24 left-[1088px] z-2 flex h-[680px] -translate-x-6 flex-col items-start justify-center gap-1 font-ar opacity-0 transition-[opacity,translate] duration-[400ms,800ms] ease-tv data-on:translate-x-0 data-on:opacity-100 data-on:delay-350"
    >
      <span className="text-[40px] font-bold text-ink-lit">{WORDS.next}</span>
      <img data-pic alt="" className="mt-2.5 mb-3.5 block h-[270px] w-[480px] object-cover" />
      <Hand name="" className="text-[88px] leading-[1.25]" />
      <span data-e className="text-[28px] text-dim" />
      <div className="mt-[26px] flex gap-8">
        {[0, 1].map((i) => (
          <span key={i} data-then className="flex items-center gap-3.5">
            <img alt="" className="block h-[81px] w-36 object-cover" />
            <span>
              <b className="block text-[26px] leading-[1.2] font-bold text-bone" />
              <em className="block text-[20px] text-dim not-italic" />
            </span>
          </span>
        ))}
      </div>
    </section>
  );
});
