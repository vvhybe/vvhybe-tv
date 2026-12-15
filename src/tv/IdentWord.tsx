// What the idents lay over the stage: the paper the draw ident's ballpoint draws the mark on, the channel's word
// with its live dot, and the fade out.
import { memo, useEffect, useRef } from "react";
import { MARK_H, MARK_STROKES, MARK_W } from "../mark/mark";

export type IdentView = {
  root: HTMLElement;
  paper: HTMLElement;
  strokes: SVGPathElement[];
  word: HTMLElement;
  fade: HTMLElement;
};

const strokePath = (s: readonly (readonly [number, number])[]) => `M${s.map((p) => p.join(" ")).join(" L")}`;

export const IdentWord = memo(function IdentWord({ onView }: { onView: (view: IdentView) => void }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = root.current!;
    onView({
      root: r,
      paper: r.querySelector("[data-paper]")!,
      strokes: [...r.querySelectorAll("path")],
      word: r.querySelector("[data-word]")!,
      fade: r.querySelector("[data-fade]")!,
    });
  }, [onView]);
  return (
    <div
      ref={root}
      data-ident
      aria-hidden
      className="pointer-events-none invisible absolute inset-0 z-5 data-on:visible"
    >
      <div data-paper className="absolute inset-0 bg-paper opacity-0">
        <svg
          viewBox={`0 0 ${MARK_W} ${MARK_H}`}
          className="absolute top-1/2 left-1/2 h-[560px] -translate-1/2 overflow-visible"
        >
          {MARK_STROKES.map((s, i) => (
            <path
              key={i}
              d={strokePath(s)}
              className="fill-none stroke-ink [stroke-linecap:round] [stroke-linejoin:round]"
            />
          ))}
        </svg>
      </div>
      <div
        data-word
        className="absolute inset-x-0 top-[862px] translate-y-[18px] text-center font-display text-[76px] leading-none font-semibold tracking-[.01em] text-bone opacity-0 transition-[opacity,translate] duration-[600ms,900ms] ease-tv data-on:translate-y-0 data-on:opacity-100"
      >
        vvhybe
        <i className="ml-1.5 inline-block size-4 animate-live rounded-full bg-ink-lit" />
      </div>
      <div
        data-fade
        className="absolute inset-0 bg-night opacity-0 transition-opacity duration-500 data-on:opacity-100"
      />
    </div>
  );
});
