// One of the channel's moments, played: the channel itself, on a clock that stands where the moment begins. It runs a
// few seconds under a cover first, without sound, as its films are fetched; and goes back to the others when it is over.
import { useEffect, useState } from "react";
import { cx } from "../lib/cx";
import { REST_MS } from "../tv/pointer";
import { isBack } from "../tv/remote";
import { Documentary } from "../documentary/Documentary";
import { runFrom, type Moment } from "./moments";
import { STUDIO } from "./words";

/** What the films of a cut take to be ready, as they are on the air. */
const COVER_MS = 8000;
const LOOK_MS = 100;

type Props = { moment: Moment; flat: boolean; onDone: () => void };

export function Playing({ moment, flat, onDone }: Props) {
  const [run] = useState(() => runFrom(moment.from - COVER_MS));
  const [begun, setBegun] = useState(false); // the clock runs: the cover's line with it
  const [shown, setShown] = useState(false);
  const [pointed, setPointed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      if (run.reached(moment.to)) return onDone();
      setBegun(run.reached(moment.from - COVER_MS));
      setShown(run.reached(moment.from));
    }, LOOK_MS);
    return () => clearInterval(timer);
  }, [run, moment, onDone]);

  // the channel answers a remote only once it is made: the way back is there from the first
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isBack(e)) return;
      e.preventDefault();
      onDone();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onDone]);

  // the way back for a mouse, gone when the pointer goes; a remote has its own key
  useEffect(() => {
    if (!pointed) return;
    const timer = setTimeout(() => setPointed(0), REST_MS);
    return () => clearTimeout(timer);
  }, [pointed]);

  return (
    <div className="absolute inset-0" onPointerMove={(e) => setPointed(e.timeStamp)}>
      <Documentary flat={flat} awake={shown} clock={run.clock} onBack={onDone} />
      {/* its words go at once, and then the black, so they never lie over the picture */}
      <div
        data-cover
        lang="ar"
        dir="rtl"
        className={cx(
          "absolute inset-0 z-20 flex flex-col items-center justify-center bg-black text-center font-film text-sand transition-opacity duration-300",
          shown && "pointer-events-none opacity-0",
        )}
      >
        <div className={cx("flex flex-col items-center", shown && "invisible")}>
          <h1 className="text-[4vw] leading-[1.4] font-medium">{moment.title}</h1>
          <p className="text-[1.6vw] leading-[1.8] font-light text-sand/70">{STUDIO.ready}</p>
          <div className="mt-[2vw] h-0.5 w-[24vw] bg-sand/15">
            <div
              className="h-full origin-right bg-ember transition-transform ease-linear"
              style={{ transform: `scaleX(${begun ? 1 : 0})`, transitionDuration: `${COVER_MS}ms` }}
            />
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onDone}
        tabIndex={-1}
        className={cx(
          "absolute top-8 left-8 z-30 cursor-pointer rounded-full bg-black/70 px-7 py-3 font-film text-[20px] text-sand transition-opacity duration-300 hover:bg-black",
          !pointed && "pointer-events-none opacity-0",
        )}
      >
        {STUDIO.back}
      </button>
    </div>
  );
}
