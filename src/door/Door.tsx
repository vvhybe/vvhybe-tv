// The door: what the site opens on. Two channels, each in its own dress and showing what is on now: the children's in
// his ink, a show's picture in the mark's corners; the documentaries with the film that is on in the channel's plate. The
// arrows, a mouse or a finger look at one, OK opens it. That same key is what lets the channel's sound start and the
// screen fill, so nothing is asked twice. Only transforms and opacity move: a weak television keeps up.
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { DOOR } from "../content/names";
import { cx } from "../lib/cx";
import { MARK_H, MARK_PATH, MARK_W } from "../mark/mark";
import type { ChannelName } from "../site/route";
import { fullScreen } from "../tv/fullScreen";
import { isBack } from "../tv/remote";
import { DocumentarySide } from "./DocumentarySide";
import { KidsSide } from "./KidsSide";
import { doorLayout, SLANT, towards } from "./layout";
import { useNowOn, useWindow } from "./useDoor";
import { useVoice } from "./useVoice";

/** How long the chosen channel takes to fill the screen. */
export const OPENS_MS = 700;

type Props = {
  /** the channel looked at first: the one just left, or the children's */
  first: ChannelName;
  /** a channel is looked at: its code can start loading */
  onLook: (channel: ChannelName) => void;
  onOpen: (channel: ChannelName) => void;
};

/** Puts the browser's own focus on a side, so OK opens it as it opens any link. */
const step = (door: HTMLElement | null, channel: ChannelName) =>
  door?.querySelector<HTMLAnchorElement>(`[data-side="${channel}"]`)?.focus({ preventScroll: true });

export function Door({ first, onLook, onOpen }: Props) {
  const [focus, setFocus] = useState(first);
  const [chosen, setChosen] = useState<ChannelName | null>(null);
  const win = useWindow();
  const on = useNowOn();
  const { say, hush } = useVoice(on);
  const root = useRef<HTMLElement>(null);
  const layout = doorLayout(win.tall, { focus, chosen });
  const { w, h, tall, seam } = layout;
  const scale = Math.min(win.w / w, win.h / h);

  const look = useCallback(
    (channel: ChannelName) => {
      setFocus(channel);
      onLook(channel);
    },
    [onLook],
  );

  useEffect(() => {
    step(root.current, first);
    onLook(first);
  }, [first, onLook]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isBack(e)) return history.back();
      const channel = towards(e.key);
      if (!channel) return;
      e.preventDefault();
      step(root.current, channel);
      say(channel);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [say]);

  const choose = (channel: ChannelName) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab, as any link
    e.preventDefault();
    if (chosen) return;
    fullScreen(); // while the key still counts
    hush(); // the channel speaks for itself
    look(channel);
    setChosen(channel);
    setTimeout(() => onOpen(channel), OPENS_MS);
  };
  const side = (channel: ChannelName) => ({
    layout,
    on: on?.[channel] ?? null,
    looked: focus === channel,
    chosen: chosen === channel,
    onClick: choose(channel),
    onLook: () => chosen === null && look(channel),
  });

  // the children's side slides over the documentaries', what is in it held still
  const [x, y] = tall ? [0, seam - h] : [seam, 0];
  const skew = tall ? `skewY(${-SLANT}deg)` : `skewX(${-SLANT}deg)`;
  const unskew = tall ? `skewY(${SLANT}deg)` : `skewX(${SLANT}deg)`;
  return (
    <main
      ref={root}
      data-door
      lang="ar"
      dir="rtl"
      className="absolute origin-top-left overflow-hidden bg-black"
      style={{
        width: w,
        height: h,
        left: (win.w - w * scale) / 2,
        top: (win.h - h * scale) / 2,
        transform: `scale(${scale})`,
      }}
    >
      <DocumentarySide {...side("documentary")} />
      <div
        className="absolute inset-0 overflow-hidden transition-transform duration-700 ease-tv"
        style={{ transform: `translate(${x}px, ${y}px) ${skew}` }}
      >
        <div
          className="absolute inset-0 transition-transform duration-700 ease-tv"
          style={{ transform: `${unskew} translate(${-x}px, ${-y}px)` }}
        >
          <KidsSide {...side("kids")} />
        </div>
        <div className={cx("absolute bg-bone/70", tall ? "inset-x-0 bottom-0 h-0.5" : "inset-y-0 left-0 w-0.5")} />
      </div>
      <div
        className={cx(
          "absolute top-0 left-0 transition-[opacity,transform] duration-700 ease-tv",
          chosen && "opacity-0",
        )}
        style={{ transform: tall ? `translate(${w / 2}px, ${seam}px)` : `translate(${seam}px, ${h / 2}px)` }}
      >
        <svg
          viewBox={`0 0 ${MARK_W} ${MARK_H}`}
          role="img"
          aria-label="vvhybe tv"
          className="absolute -top-[74px] -left-[74px] size-37 rounded-full border-2 border-bone/70 bg-black p-9"
        >
          <path d={MARK_PATH} fill="#d8dade" />
        </svg>
      </div>
      <a
        href="/about/"
        className={cx(
          "absolute bottom-9 left-1/2 -translate-x-1/2 px-4 py-2 font-ar text-[24px] text-bone/55 hover:text-bone focus-visible:text-bone focus-visible:outline-2 focus-visible:outline-bone",
          chosen && "invisible",
        )}
      >
        {DOOR.about}
      </a>
    </main>
  );
}
