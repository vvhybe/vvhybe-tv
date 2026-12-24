// The children's side of the door: his night with its floor of zeros, the show that is on as a picture in the mark's
// four corners (square on the left, cut on the right), and its name in his hand.
import { CHANNEL_NAME } from "../content/names";
import { cx } from "../lib/cx";
import { showPoster } from "../player/posters";
import { Hand } from "../tv/Hand";
import { placeOf } from "./layout";
import { takeFocus, type SideProps } from "./side";

const [W, H, LEG, CUT] = [600, 338, 92, 34];
const OUT = 26; // how far the corners stand off the picture
const CORNERS = [
  `M0 ${LEG}V0H${LEG}`,
  `M${W + 2 * OUT - LEG} 0H${W + 2 * OUT - CUT}L${W + 2 * OUT} ${CUT}V${LEG}`,
  `M0 ${H + 2 * OUT - LEG}V${H + 2 * OUT}H${LEG}`,
  `M${W + 2 * OUT - LEG} ${H + 2 * OUT}H${W + 2 * OUT - CUT}L${W + 2 * OUT} ${H + 2 * OUT - CUT}V${H + 2 * OUT - LEG}`,
];

export function KidsSide({ layout, on, looked, chosen, onClick, onLook }: SideProps) {
  return (
    <a
      href="/kids/"
      data-side="kids"
      data-looked={looked || undefined}
      aria-label={CHANNEL_NAME.kids}
      onClick={onClick}
      onFocus={onLook}
      onPointerMove={takeFocus}
      className="absolute inset-0 block bg-night text-bone outline-none"
    >
      <svg aria-hidden className="absolute inset-x-0 bottom-0 h-2/5 w-full">
        <defs>
          <pattern id="door-zeros" width="48" height="48" patternUnits="userSpaceOnUse">
            <text x="24" y="34" textAnchor="middle" fontSize="28" className="fill-ink-lit/20 font-sans">
              0
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#door-zeros)" />
      </svg>
      <div
        className={cx(
          "absolute top-0 left-0 transition-[opacity,transform] duration-700 ease-tv",
          !looked && "opacity-40",
          chosen && "opacity-0",
        )}
        style={{ transform: placeOf(layout, "kids", looked ? 1 : 0.88) }}
      >
        <div
          className="absolute"
          style={{ left: -W / 2 - OUT, top: -330 - OUT, width: W + 2 * OUT, height: H + 2 * OUT }}
        >
          {on && (
            <img
              key={on.picture.video}
              ref={(img) => void (img && showPoster(img, on.picture.video))}
              alt=""
              className={cx("absolute bg-black object-cover", on.asleep && "opacity-30")}
              style={{ left: OUT, top: OUT, width: W, height: H }}
            />
          )}
          <svg
            aria-hidden
            viewBox={`0 0 ${W + 2 * OUT} ${H + 2 * OUT}`}
            className="absolute inset-0 overflow-visible fill-none stroke-ink-lit stroke-10 [stroke-linecap:round] [stroke-linejoin:round]"
          >
            {CORNERS.map((d) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                strokeDasharray="1 1"
                className={cx(
                  "transition-[stroke-dashoffset] duration-700 ease-tv",
                  looked ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:0.7]",
                )}
              />
            ))}
          </svg>
        </div>
        <h2 className="absolute top-[86px] -left-[500px] w-[1000px] text-center font-ar text-[104px] leading-[1.2] font-extrabold">
          {CHANNEL_NAME.kids}
        </h2>
        <p className="absolute top-[232px] -left-[500px] flex w-[1000px] items-baseline justify-center">
          {on?.kick && <span className="ml-5 font-ar text-[34px] font-semibold text-bone/75">{on.kick}</span>}
          {on && (on.asleep ? <Asleep words={on.name} /> : <Hand name={on.name} className="text-[60px]" />)}
        </p>
      </div>
    </a>
  );
}

const Asleep = ({ words }: { words: string }) => (
  <span className="font-ar text-[40px] font-semibold text-bone/75">{words}</span>
);
