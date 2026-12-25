// On air: the silver mark in the corner, always, and the film's name now and then (reminder.ts). Drawn flat, for a
// television that can do no more, the mark is a drawing, and the name fades in where it would come into focus.
import { memo, useEffect, useRef } from "react";
import { MARK_H, MARK_PATH, MARK_W } from "../../mark/mark";
import { createBug, type Bug } from "../../stage/bug";
import { WHITE, type Box } from "../../stage/studio";
import type { Film } from "../schedule/types";
import { reminder, reminderAt } from "./reminder";

export type AirView = {
  /** `t` seconds since the film came on, `seen` how much of it all shows; null, none of it */
  draw(on: { film: Film; t: number; seen: number } | null, scale: number): void;
  dispose(): void;
};

/** The channel's own light on the silver: lamplight from behind. */
const LAMPS: Box[] = [...WHITE, [14, 14, [-9, -2, -7], 2.2, 0xffa64d], [7, 2.5, [8, -6, 5], 0.7, 0xffb26b]];

const veil = (el: HTMLElement, stops: string) => {
  const v = `linear-gradient(to left, ${stops})`;
  el.style.setProperty("-webkit-mask-image", v);
  el.style.maskImage = v;
};

type Parts = { root: HTMLElement; canvas: HTMLCanvasElement | null; shade: HTMLElement; call: HTMLElement };

function createAir({ root, canvas, shade, call }: Parts): AirView {
  const copies = Array.from(call.children) as HTMLElement[];
  let bug: Bug | null = null;
  let gone = false;
  if (canvas)
    void createBug(canvas, LAMPS).then((b) => {
      if (gone) b.dispose();
      else bug = b;
    });
  let named = "";
  return {
    draw(on, scale) {
      root.style.visibility = on && on.seen > 0 ? "visible" : "hidden";
      if (!on || on.seen <= 0) return;
      const { film, t, seen } = on;
      const r = reminderAt(t);
      const now = r === null ? null : reminder(r);
      root.style.opacity = seen.toFixed(3);
      bug?.resize(scale);
      bug?.frame(t, now?.turned);
      if (named !== film.video) {
        named = film.video;
        for (const copy of copies) {
          copy.children[0].textContent = film.title;
          copy.children[1].textContent = film.series ?? film.from;
        }
      }
      call.style.visibility = now ? "inherit" : "hidden";
      shade.style.opacity = now ? now.shade.toFixed(3) : "0";
      if (!now) return;
      const { told, focus, off } = now;
      const [sharp, soft] = copies;
      if (soft) {
        veil(sharp, `#000 ${focus - 14}%, transparent ${focus + 8}%`);
        veil(soft, `transparent ${focus - 14}%, #000 ${focus + 6}%, transparent ${focus + 32}%`);
      } else call.style.opacity = told.toFixed(3);
      call.style.transform = `translateX(${off.toFixed(2)}px)`;
    },
    dispose() {
      gone = true;
      bug?.dispose();
    },
  };
}

const COPY = "flex h-full flex-col justify-center py-7 pr-[30px] pl-[90px]";
const Name = () => (
  <>
    <b className="block text-[58px] leading-[1.25] font-medium" />
    <span className="block text-[31px] leading-[1.4] opacity-90" />
  </>
);

type Props = { flat: boolean; onView: (v: AirView) => void };

export const Air = memo(function Air({ flat, onView }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const call = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const air = createAir({ root: root.current!, canvas: canvas.current, shade: shade.current!, call: call.current! });
    onView(air);
    return () => air.dispose();
  }, [flat, onView]);
  const mark =
    "absolute top-[50px] right-[84px] h-[118px] w-[90px] drop-shadow-[0_1px_4px_rgb(0_0_0/.55)] will-change-transform";
  return (
    <div ref={root} data-air className="pointer-events-none invisible absolute inset-0 z-8 will-change-[opacity]">
      <div
        ref={shade}
        className="absolute top-0 right-0 h-[420px] w-[1500px] bg-[radial-gradient(ellipse_100%_100%_at_100%_0,rgb(0_0_0/.62),rgb(0_0_0/.3)_45%,transparent_72%)] opacity-0 will-change-[opacity]"
      />
      {flat ? (
        <svg viewBox={`0 0 ${MARK_W} ${MARK_H}`} className={`${mark} p-3`} aria-hidden>
          <path d={MARK_PATH} fill="#d9dade" />
        </svg>
      ) : (
        <canvas ref={canvas} className={mark} />
      )}
      <div
        ref={call}
        data-reminder
        lang="ar"
        dir="rtl"
        className="absolute top-[22px] right-[176px] h-[174px] font-film whitespace-nowrap text-sand will-change-[transform,opacity] [text-shadow:0_2px_10px_rgb(0_0_0/.6)]"
      >
        <div className={COPY}>
          <Name />
        </div>
        {!flat && (
          <div aria-hidden className={`${COPY} absolute inset-0 blur-[9px]`}>
            <Name />
          </div>
        )}
      </div>
    </div>
  );
});
