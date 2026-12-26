// The documentaries' side of the door: the film that is on, in the channel's plate, in the dark. Looked at, it comes
// nearer; chosen, it fills the screen.
import { CHANNEL_NAME } from "../content/names";
import { Plate } from "../documentary/plate/Plate";
import { cx } from "../lib/cx";
import { showFrame } from "../player/posters";
import { placeOf } from "./layout";
import { takeFocus, type SideProps } from "./side";

const [W, H] = [800, 450];
const RISE = 132; // the plate stands above the middle, its channel's name under it

export function DocumentarySide({ layout, on, looked, chosen, onClick, onLook }: SideProps) {
  return (
    <a
      href="/documentary/"
      data-side="documentary"
      data-looked={looked || undefined}
      aria-label={CHANNEL_NAME.documentary}
      onClick={onClick}
      onFocus={onLook}
      onPointerMove={takeFocus}
      className="absolute inset-0 block bg-black text-sand outline-none"
    >
      <div
        className="absolute top-0 left-0 transition-transform duration-700 ease-tv"
        style={{ transform: placeOf(layout, "documentary", 1) }}
      >
        <div
          className={cx(
            "absolute transition-[opacity,transform] ease-tv",
            chosen
              ? "scale-[3.3] duration-700"
              : looked
                ? "scale-100 duration-1000"
                : "scale-[0.84] opacity-45 duration-700",
          )}
          style={{ left: -W / 2, top: -H / 2 - RISE, width: W, height: H }}
        >
          {on && (
            <img
              key={on.picture.video}
              ref={(img) => void (img && showFrame(img, on.picture.video, on.picture.frame ?? 2))}
              alt=""
              className="absolute inset-0 h-full w-full bg-black object-cover"
            />
          )}
          <Plate />
        </div>
        <div className={cx("transition-opacity duration-300", !looked && "opacity-45", chosen && "opacity-0")}>
          <h2 className="absolute top-[232px] -left-[520px] w-[1040px] text-center font-film text-[80px] leading-[1.3] font-medium">
            {CHANNEL_NAME.documentary}
          </h2>
          <p className="absolute top-[352px] -left-[430px] w-[860px] text-center font-film text-[34px] leading-[1.45]">
            {/* a space of its own, or the last letter of one reaches for the first of the other */}
            {on?.kick && <span className="ml-2 text-ember">{on.kick}</span>} {on?.name}
          </p>
        </div>
      </div>
    </a>
  );
}
