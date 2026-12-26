// The studio: the maker's own page, never published (site/Site.tsx). Both channels as they are now; and the documentary
// channel's moments, twelve kinds of them and every trailer, to choose from with a mouse or a remote and see as they
// are aired.
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createClock, fetchTime, type Clock } from "../clock/clock";
import { cx } from "../lib/cx";
import { fullScreen } from "../tv/fullScreen";
import { isBack } from "../tv/remote";
import { Television } from "../tv/Television";
import { LISTING } from "../documentary/content/films";
import { createProgramme } from "../documentary/schedule/programme";
import { COLUMNS, momentsOf, stepTo, type Moment } from "./moments";
import { Monitors } from "./Monitors";
import { Playing } from "./Playing";
import { STUDIO } from "./words";

type Props = { flat: boolean; onBack: () => void };

const SCREEN_H = 1080;
const H2 = "mb-6 text-[32px] leading-[1.4] font-medium";

/** The server's clock, and the moments still to come, once the hour is known. */
function useStudio() {
  const [studio, setStudio] = useState<{ clock: Clock; moments: ReturnType<typeof momentsOf> } | null>(null);
  useEffect(() => {
    let gone = false;
    const clock = createClock(fetchTime, () => performance.now());
    void clock
      .sync()
      .then(() => !gone && setStudio({ clock, moments: momentsOf(createProgramme(LISTING), clock.now()) }))
      .catch(() => {}); // no network, and nothing to show without it
    return () => {
      gone = true;
    };
  }, []);
  return studio;
}

/** Ends the session; the page asked for again is the front page. */
const signOut = () => void fetch("/studio/logout", { method: "POST" }).finally(() => location.reload());

type CardProps = {
  moment: Moment;
  at: number;
  looked: boolean;
  onLook: (at: number) => void;
  onChoose: (at: number) => void;
};

// what is looked at is told by classes, not by :focus on a parent, which an old television's browser can't match
const Card = memo(function Card({ moment, at, looked, onLook, onChoose }: CardProps) {
  const { title, about, picture } = moment;
  const line = "block truncate pb-2"; // the room the dots of a last ي take
  return (
    <button
      type="button"
      data-moment={moment.id}
      data-at={at}
      onClick={() => onChoose(at)}
      onFocus={() => onLook(at)}
      onPointerMove={(e) => looked || e.currentTarget.focus()}
      className={cx("mb-6 w-[268px] flex-none cursor-pointer text-right outline-none", at % COLUMNS > 0 && "mr-8")}
    >
      <span className="relative block h-[151px] w-[268px]">
        <img
          src={picture}
          alt=""
          className={cx("h-full w-full rounded-[10px] object-cover", !looked && "opacity-60")}
        />
        {looked && <span className="absolute -inset-2 rounded-[18px] border-4 border-ember" />}
      </span>
      <b className={cx(line, "mt-4 text-[25px] leading-[1.5] font-medium", looked ? "text-sand" : "text-sand/80")}>
        {title}
      </b>
      <span className={cx(line, "-mt-1.5 text-[19px] leading-[1.5]", looked ? "text-ember" : "text-sand/60")}>
        {about}
      </span>
    </button>
  );
});

/** Puts the browser's own focus on a card, so OK chooses it, in the middle of the screen; the first row, at the top. */
function lookAt(list: HTMLElement | null, at: number) {
  const card = list?.querySelector<HTMLElement>(`[data-at="${at}"]`);
  if (!list || !card) return;
  card.focus();
  list.scrollTop = at < COLUMNS ? 0 : card.offsetTop - (SCREEN_H - card.offsetHeight) / 2;
}

export function Studio({ flat, onBack }: Props) {
  const { clock = null, moments = null } = useStudio() ?? {};
  const [looked, setLooked] = useState(0);
  const [playing, setPlaying] = useState<Moment | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const last = useRef(0); // the one looked at, to come back to

  const onLook = useCallback((at: number) => {
    last.current = at;
    setLooked(at);
  }, []);
  useLayoutEffect(() => {
    if (moments && !playing) lookAt(root.current, last.current);
  }, [moments, playing]);

  // on the window, as the door and the channels listen: a key heard lower down would still reach the door it opens
  const count = moments ? moments.kinds.length + moments.trailers.length : 0;
  useEffect(() => {
    if (playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (isBack(e)) {
        e.preventDefault();
        return onBack();
      }
      const to = stepTo(e.key, last.current, count);
      if (to === null || !count) return;
      e.preventDefault();
      lookAt(root.current, to);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [playing, count, onBack]);

  const onChoose = useCallback(
    (at: number) => {
      if (!moments) return;
      last.current = at;
      fullScreen(); // while the key still counts
      setPlaying([...moments.kinds, ...moments.trailers][at]);
    },
    [moments],
  );
  const done = useCallback(() => setPlaying(null), []);

  if (playing) return <Playing moment={playing} flat={flat} onDone={done} />;
  const row = (some: Moment[], from: number) => (
    <div className="flex flex-wrap">
      {some.map((m, i) => (
        <Card key={m.id} moment={m} at={from + i} looked={looked === from + i} onLook={onLook} onChoose={onChoose} />
      ))}
    </div>
  );
  return (
    <Television>
      <div
        ref={root}
        data-studio
        lang="ar"
        dir="rtl"
        className="absolute inset-0 [scrollbar-width:none] overflow-x-hidden overflow-y-auto bg-black font-film text-sand [&::-webkit-scrollbar]:hidden"
      >
        <header className="relative h-[486px]">
          <h1 className="absolute top-[40px] right-[76px] text-[62px] leading-[1.3] font-medium">{STUDIO.title}</h1>
          <p className="absolute top-[124px] right-[76px] text-[24px] leading-[1.5] font-light text-sand/70">
            {STUDIO.how}
          </p>
          {/* on the maker's own machine there is no login to leave (`pnpm studio`) */}
          {!/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && (
            <button
              type="button"
              onClick={signOut}
              className="absolute top-[132px] left-[76px] cursor-pointer text-[20px] text-sand/60 hover:text-sand"
            >
              {STUDIO.out}
            </button>
          )}
          <Monitors clock={clock} />
        </header>
        {moments && (
          <main className="px-[76px] pb-16">
            <h2 className={H2}>{STUDIO.moments}</h2>
            {row(moments.kinds, 0)}
            <h2 className={cx(H2, "mt-4")}>{STUDIO.all}</h2>
            {row(moments.trailers, moments.kinds.length)}
          </main>
        )}
      </div>
    </Television>
  );
}
