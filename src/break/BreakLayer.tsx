// The break's DOM, rendered once: the white a screen dies to, the four pictures, the clips' player, his lines, what
// is said on the right, «عدنا», his star, and the fade back. startBreak fills it in and applyBreak moves it, frame by
// frame. Pictures are YouTube's own, whole; nothing is ever laid on a picture or a player.
import { memo, useEffect, useRef, type ReactNode } from "react";
import { WORDS } from "../content/words";
import type { Piece } from "../mark/pieces";
import { Hand } from "../tv/Hand";
import { CARD_KEYS, FRAME, type CardKey } from "./timeline";
import { starPath } from "./star";
import type { Cut } from "../player/clip";

export const PIECE_NAMES: Piece[] = ["tl", "tr", "bl", "br", "y", "slash", "stem"];
type SayKey = "back" | CardKey;

export type BreakView = {
  white: HTMLElement;
  pics: Record<CardKey, HTMLImageElement>;
  clipHost: HTMLElement;
  lines: SVGSVGElement;
  paths: Record<Piece, SVGPathElement>;
  say: Record<SayKey, HTMLElement>;
  again: HTMLElement;
  star: SVGSVGElement;
  fade: HTMLElement;
  /** what this break plays, set by startBreak */
  run: { cuts: Record<CardKey, Cut>; cued: CardKey | null } | null;
};

const all = <K extends string, E extends Element>(root: Element, attr: string, keys: readonly K[]) =>
  Object.fromEntries(keys.map((k) => [k, root.querySelector(`[${attr}="${k}"]`) as E])) as Record<K, E>;

function viewOf(root: HTMLElement): BreakView {
  const one = <E extends Element>(sel: string) => root.querySelector(sel) as E;
  return {
    white: one("[data-white]"),
    pics: all(root, "data-pic", CARD_KEYS),
    clipHost: one("[data-clip]"),
    lines: one("[data-lines]"),
    paths: all(root, "data-piece", PIECE_NAMES),
    say: all(root, "data-say", ["back", ...CARD_KEYS] as SayKey[]),
    again: one("[data-again]"),
    star: one("[data-star]"),
    fade: one("[data-fade]"),
    run: null,
  };
}

const shown = "opacity-0 data-on:opacity-100 transition-[opacity,translate] duration-300 ease-tv";

function Say({ k, children }: { k: SayKey; children: ReactNode }) {
  return (
    <div
      data-say={k}
      className={`absolute top-[130px] right-[120px] flex h-[540px] w-[660px] translate-y-4 flex-col items-start justify-center data-on:translate-y-0 ${shown}`}
    >
      {children}
    </div>
  );
}

const Kick = ({ text }: { text?: string }) => (
  <span data-k className="text-[64px] leading-[1.15] font-extrabold">
    {text}
  </span>
);
const Line = ({ at }: { at: "t" | "d" }) => (
  <span {...{ [`data-${at}`]: "" }} className="text-[46px] leading-[1.3] font-semibold" />
);
const From = () => <i data-c className="mt-3 text-[28px] font-medium text-dim not-italic" />;
const Name = () => <Hand name="" className="mt-0.5 mb-1.5 block pt-[.04em] pb-[.14em] text-[124px]" />;

export const BreakLayer = memo(function BreakLayer({ onView }: { onView: (view: BreakView) => void }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => onView(viewOf(root.current!)), [onView]);
  const [x, y, w, h] = FRAME;
  return (
    <div ref={root} data-break lang="ar" dir="rtl" className="pointer-events-none absolute inset-0 font-ar text-bone">
      <div data-white className="invisible absolute bg-bone" />
      {CARD_KEYS.map((k) => (
        <img
          key={k}
          data-pic={k}
          alt=""
          className="invisible absolute bg-black object-cover"
          style={{ left: x, top: y, width: w, height: h }}
        />
      ))}
      <div
        data-clip
        className="pointer-events-none invisible absolute flex items-center justify-center overflow-hidden"
      />
      <svg
        data-lines
        viewBox="0 0 1920 1080"
        aria-hidden="true"
        className="invisible absolute top-0 left-0 h-[1080px] w-[1920px] overflow-visible fill-none [stroke-linecap:round] [stroke-linejoin:round]"
      >
        {PIECE_NAMES.map((n) => (
          <path key={n} data-piece={n} />
        ))}
      </svg>
      <Say k="back">
        <b data-k className="text-[104px] leading-[1.15] font-extrabold whitespace-nowrap">
          {WORDS.backSoon}
        </b>
      </Say>
      {(["next", "la", "lb"] as const).map((k) => (
        <Say key={k} k={k}>
          <Kick text={k === "next" ? WORDS.next : WORDS.later} />
          <Name />
          <Line at="t" />
          <From />
        </Say>
      ))}
      <Say k="promo">
        <Kick />
        <Name />
        <Line at="d" />
        <Line at="t" />
        <From />
      </Say>
      <svg
        data-star
        viewBox="-24 -24 48 48"
        aria-hidden="true"
        className="absolute top-1 left-[984px] size-24 overflow-visible opacity-0 transition-opacity duration-300"
      >
        <path
          pathLength={1}
          strokeDasharray="1 1"
          d={starPath()}
          className="fill-none stroke-ink-lit [stroke-width:2.4] [stroke-linecap:round] [stroke-linejoin:round]"
        />
      </svg>
      <div
        data-again
        className={`absolute inset-x-0 top-[150px] translate-y-6 text-center text-[150px] leading-[1.2] font-extrabold data-on:translate-y-0 ${shown}`}
      >
        {WORDS.back}
      </div>
      <div data-fade className="absolute inset-0 bg-night opacity-0" />
    </div>
  );
});
