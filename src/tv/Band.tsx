// The band: the channel's own strip, lying on the picture's top as a television's does, over a fade that keeps it
// legible on any picture. On the left the bug (the live silver mark), the live dot, and the show's name alone (in the
// last minute, what's next over its time, with its picture); on the right the day and the clock in the channel's time;
// along its foot, the last minute counted in zeros turning to ones. Sized to be read across a living room, and spaced
// with margins, not gap, which a 2018 television's browser doesn't know in a row.
import { memo, useEffect, useRef } from "react";
import { MARK_H, MARK_PATH, MARK_W } from "../mark/mark";

export type BandView = {
  root: HTMLElement;
  /** the bug: a canvas for the silver mark, or, on the flat tier, its drawing */
  bug: HTMLCanvasElement | SVGSVGElement;
  name: HTMLElement;
  line: HTMLElement;
  day: HTMLElement;
  time: HTMLElement;
  picture: HTMLImageElement;
  count: HTMLElement;
  ones: HTMLElement;
  zeros: HTMLElement;
};

const one = <E extends Element>(root: Element, attr: string) => root.querySelector(`[${attr}]`) as E;

export const Band = memo(function Band({ flat, onView }: { flat: boolean; onView: (view: BandView) => void }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const r = root.current!;
    onView({
      root: r,
      bug: one(r, "data-bug"),
      ...Object.fromEntries(
        ["name", "line", "day", "time", "ones", "zeros", "count"].map((k) => [k, one(r, `data-${k}`)]),
      ),
      picture: one(r, "data-next-pic"),
    } as BandView);
  }, [onView]);
  return (
    <header
      ref={root}
      data-band
      className="invisible absolute top-12 right-24 left-24 z-3 flex h-[118px] items-center justify-between opacity-0 transition-[opacity,visibility] duration-400 [text-shadow:0_1px_3px_rgb(0_0_0/75%),0_2px_14px_rgb(0_0_0/45%)] before:pointer-events-none before:absolute before:-inset-x-24 before:-top-12 before:-z-1 before:h-[250px] before:bg-linear-to-b before:from-black/45 before:via-black/15 before:to-transparent data-on:visible data-on:opacity-100"
    >
      <div className="flex min-w-0 items-center">
        {flat ? (
          <svg
            data-bug
            viewBox={`0 0 ${MARK_W} ${MARK_H}`}
            className="mr-6 -ml-3.5 h-[118px] w-[90px] p-4 drop-shadow-[0_1px_4px_rgb(0_0_0/60%)]"
            role="img"
            aria-label="vvhybe"
          >
            <path d={MARK_PATH} fill="#b9bbc2" />
          </svg>
        ) : (
          <canvas
            data-bug
            className="mr-6 -ml-3.5 block h-[118px] w-[90px] drop-shadow-[0_1px_4px_rgb(0_0_0/60%)]"
            role="img"
            aria-label="vvhybe"
          />
        )}
        <span aria-hidden className="mr-6 size-4 flex-none animate-live rounded-full bg-ink-lit" />
        <img data-next-pic alt="" className="mr-6 hidden h-[100px] w-[178px] flex-none object-cover data-on:block" />
        <div lang="ar" dir="rtl" className="flex flex-col items-end font-ar leading-[1.15]">
          <span data-name className="text-[54px] font-semibold text-bone" />
          <span data-line className="text-[27px] text-bone/85" />
        </div>
      </div>
      <div className="flex items-baseline">
        <span data-day lang="ar" className="mr-5 font-ar text-[28px] text-bone/85" />
        <span data-time className="font-display text-[50px] font-medium text-bone tabular-nums" />
      </div>
      <div
        data-count
        aria-hidden
        className="absolute inset-x-0 -bottom-1 h-4 overflow-hidden text-[15px] leading-4 font-medium tracking-[1.5px] whitespace-nowrap opacity-0 transition-opacity duration-400 [direction:rtl] [unicode-bidi:bidi-override] data-on:opacity-100"
      >
        <span data-ones className="text-ink-lit" />
        <span data-zeros className="text-edge" />
      </div>
    </header>
  );
});
