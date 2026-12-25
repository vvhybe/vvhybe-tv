// The page of the channel's moments: six kinds of them, and every trailer, to choose from with a remote, a mouse or a
// finger, and see as they are aired. The eye watches over it from the top.
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createClock, fetchTime } from "../../clock/clock";
import { cx } from "../../lib/cx";
import { smallFrameUrl } from "../../player/posters";
import { fullScreen } from "../../tv/fullScreen";
import { isBack } from "../../tv/remote";
import { Television } from "../../tv/Television";
import { LISTING } from "../content/films";
import { MOMENTS } from "../content/words";
import { createProgramme } from "../schedule/programme";
import { COLUMNS, momentsOf, stepTo, type Moment } from "./moments";
import { Playing } from "./Playing";

type Props = { flat: boolean; onBack: () => void };

const SCREEN_H = 1080;

/** The moments still to come, once the hour is known. */
function useMoments() {
  const [moments, setMoments] = useState<ReturnType<typeof momentsOf> | null>(null);
  useEffect(() => {
    let gone = false;
    const clock = createClock(fetchTime, () => performance.now());
    void clock
      .sync()
      .then(() => !gone && setMoments(momentsOf(createProgramme(LISTING), clock.now())))
      .catch(() => {}); // no network, and nothing to show without it
    return () => {
      gone = true;
    };
  }, []);
  return moments;
}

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
          src={picture ? smallFrameUrl(picture.video, picture.frame) : "/eyes/human.webp"}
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

export function Moments({ flat, onBack }: Props) {
  const moments = useMoments();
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
        data-moments
        lang="ar"
        dir="rtl"
        className="absolute inset-0 [scrollbar-width:none] overflow-x-hidden overflow-y-auto bg-black font-film text-sand [&::-webkit-scrollbar]:hidden"
      >
        <header className="relative h-[430px] overflow-hidden">
          <img src="/eyes/open.webp" alt="" className="absolute -top-[250px] -left-[330px] h-[1080px] w-[1920px]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,#000,transparent_70%)]" />
          <h1 className="absolute right-[76px] bottom-[96px] text-[72px] leading-[1.3] font-medium">{MOMENTS.title}</h1>
          <p className="absolute right-[76px] bottom-[42px] text-[28px] leading-[1.5] font-light text-sand/75">
            {MOMENTS.how}
          </p>
        </header>
        {moments && (
          <main className="px-[76px] pt-2 pb-16">
            {row(moments.kinds, 0)}
            <h2 className="mt-4 mb-8 text-[38px] leading-[1.4] font-medium">{MOMENTS.all}</h2>
            {row(moments.trailers, moments.kinds.length)}
          </main>
        )}
      </div>
    </Television>
  );
}
