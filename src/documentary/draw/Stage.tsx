// The layers the cuts are drawn on, over the films: three canvases, or the flat drawing's few elements. Those are for the
// oldest televisions, so their gradient and shadow are written out whole, with none of the variables Tailwind's own use.
import { memo, useEffect, useRef } from "react";
import { MARK_H, MARK_PATH, MARK_W } from "../../mark/mark";
import type { FlatView } from "./flat";
import type { Canvases } from "./webgl";

const LAYER = "pointer-events-none invisible absolute inset-0 h-[1080px] w-[1920px]";

export const DrawnStage = memo(function DrawnStage({ onView }: { onView: (v: Canvases) => void }) {
  const eyes = useRef<HTMLCanvasElement>(null);
  const finish = useRef<HTMLCanvasElement>(null);
  const solid = useRef<HTMLCanvasElement>(null);
  useEffect(() => onView({ eyes: eyes.current!, finish: finish.current!, solid: solid.current! }), [onView]);
  return (
    <>
      <canvas ref={eyes} data-eyes className={`${LAYER} z-3`} />
      <canvas ref={finish} data-finish className={`${LAYER} z-4`} />
      <canvas ref={solid} data-solid className={`${LAYER} z-6`} />
    </>
  );
});

/** Where the pupil is in the still of the eye, and how wide (public/eyes/open.webp). */
const PUPIL = { x: 978, y: 502, d: 416 };

export const FlatStage = memo(function FlatStage({ onView }: { onView: (v: FlatView) => void }) {
  const eye = useRef<HTMLDivElement>(null);
  const pupil = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const mark = useRef<SVGSVGElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      onView({
        eye: eye.current!,
        pupil: pupil.current!,
        title: title.current!,
        mark: mark.current!,
        bars: [top.current!, foot.current!],
        dark: dark.current!,
      }),
    [onView],
  );
  return (
    <>
      <div ref={eye} data-eyes className={`${LAYER} z-3`}>
        <div
          ref={pupil}
          className="absolute rounded-full bg-black"
          style={{ left: PUPIL.x - PUPIL.d / 2, top: PUPIL.y - PUPIL.d / 2, width: PUPIL.d, height: PUPIL.d }}
        />
        <img src="/eyes/open.webp" alt="" className="absolute inset-0 h-full w-full" />
        {/* the dark round it goes on, wherever it stands */}
        <div className="absolute inset-0 [box-shadow:0_0_0_1200px_#000]" />
      </div>
      <div ref={top} className="pointer-events-none invisible absolute inset-x-0 top-0 z-4 h-[140px] bg-black" />
      <div ref={foot} className="pointer-events-none invisible absolute inset-x-0 bottom-0 z-4 h-[140px] bg-black" />
      <div ref={dark} className={`${LAYER} z-5 bg-black`} />
      <p
        ref={title}
        lang="ar"
        dir="rtl"
        className="pointer-events-none invisible absolute inset-x-20 top-[390px] z-6 [background-image:linear-gradient(#fff0cf,#f0b659_50%,#8a4f16)] bg-clip-text text-center font-film text-[210px] leading-[1.4] whitespace-nowrap text-transparent"
      />
      <svg
        ref={mark}
        viewBox={`0 0 ${MARK_W} ${MARK_H}`}
        className="pointer-events-none invisible absolute top-[190px] left-[780px] z-6 h-[600px] w-[360px]"
        aria-hidden
      >
        <path d={MARK_PATH} fill="#d9dade" />
      </svg>
    </>
  );
});
