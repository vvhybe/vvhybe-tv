// The documentaries' side of the door: an eye in the dark with the film that is on in its pupil. The eye is a still,
// baked from the channel's own (public/eyes/open.webp, its pupil cut out), so any television can show it; looked at,
// it comes nearer; chosen, the screen goes in through the pupil.
import { CHANNEL_NAME } from "../content/names";
import { cx } from "../lib/cx";
import { showFrame } from "../player/posters";
import { placeOf } from "./layout";
import { takeFocus, type SideProps } from "./side";

/** Where the pupil's middle is from the iris's in the still, and how wide the picture behind it is. */
const PUPIL = { x: 18, y: -38, d: 410 };
const RISE = 150; // the eye sits above the middle, its channel's name under it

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
              ? "scale-[4.6] duration-700"
              : looked
                ? "scale-100 duration-1000"
                : "scale-[0.84] opacity-45 duration-700",
          )}
          style={{ left: PUPIL.x, top: PUPIL.y - RISE }}
        >
          <div
            className="absolute overflow-hidden rounded-full bg-black"
            style={{ left: -PUPIL.d / 2, top: -PUPIL.d / 2, width: PUPIL.d, height: PUPIL.d }}
          >
            {on && (
              <img
                key={on.picture.video}
                ref={(img) => void (img && showFrame(img, on.picture.video, on.picture.frame ?? 2))}
                alt=""
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <img
            src="/eyes/open.webp"
            alt=""
            className="absolute h-[1080px] w-[1920px] max-w-none"
            style={{ left: -960 - PUPIL.x, top: -540 - PUPIL.y }}
          />
        </div>
        <div
          className={cx(
            "absolute top-[60px] -left-[1400px] h-[1400px] w-[2800px] bg-linear-to-b from-transparent via-black via-20% to-black transition-opacity duration-300",
            chosen && "opacity-0",
          )}
        />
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
