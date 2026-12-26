// The documentary channel: every layer mounted once, the players, the sound and the clock made, and the director run
// each frame. It comes on as the children's channel does: by itself, its sound off until the first key, unless it was
// chosen at the door. What it draws over its films, and how many films it runs at once in a break, follow what this
// television carries.
import { useEffect, useRef, useState } from "react";
import { createClock, fetchTime, keepInSync, type Clock } from "../clock/clock";
import { EpisodePlayer } from "../player/episode";
import { Picture } from "../player/Picture";
import { loadYouTube, youTubeMaker } from "../player/youtube";
import { isOld, kept, pickTier, stageMeter, webgl, type Tier } from "../stage/tier";
import { keepAwake } from "../tv/awake";
import { fullScreen } from "../tv/fullScreen";
import { usePointerAtRest } from "../tv/pointer";
import { ANY_KEY, isBack } from "../tv/remote";
import { SoundHint } from "../tv/SoundHint";
import { Television, useStageScale } from "../tv/Television";
import { TooSmall } from "../tv/TooSmall";
import { Air, type AirView } from "./air/Air";
import { LISTING } from "./content/films";
import { createDirector } from "./director";
import type { Cuts } from "./draw/cuts";
import { createFlat, type FlatView } from "./draw/flat";
import { keepUp } from "./draw/keepUp";
import { DrawnStage, FlatStage } from "./draw/Stage";
import { createDrawn, type Canvases } from "./draw/webgl";
import { createReel, type ReelView } from "./film/reel";
import { Reel } from "./film/Reel";
import { Lens } from "./lens/Lens";
import type { LensView } from "./lens/lens";
import { Plates, type PlatesView } from "./plate/Plates";
import { probe } from "./probe";
import { createProgramme } from "./schedule/programme";
import { createScreen } from "./screen";
import { createSound } from "./sound/engine";
import { createSpotPlayer, type SpotView } from "./spots/player";
import { Spots } from "./spots/Spots";
import { Words, type WordsView } from "./words/Words";

type Props = {
  flat: boolean;
  /** a key has been pressed already: its sound may come on */
  awake: boolean;
  onBack: () => void;
  /** another time than the server's */
  clock?: Clock;
};
type Views = {
  reel: ReelView;
  drawn: Canvases;
  flat: FlatView;
  plates: PlatesView;
  lens: LensView;
  words: WordsView;
  air: AirView;
  spots: SpotView;
  tooSmall: HTMLElement;
};

/**
 * How many films run at once in a break: each is a whole player of YouTube's. Three keep every shot of a quiet trailer
 * running, and all of a hard one's but the shortest; a fourth and a fifth cost half the frame rate.
 */
const PLAYERS: Record<Tier, number> = { full: 3, lite: 2, flat: 0 };
const TIER_KEY = "vvhybe-tv:documentary-tier";

/** What this television is drawn for at first. An old one is never tried with more: trying alone holds it up. */
const firstTier = (): Tier => (isOld(navigator.userAgent) ? "flat" : (kept(TIER_KEY).get() ?? pickTier(webgl())));

/** Every weight the words are written in, asked for before the first of them. */
const loadFont = () =>
  Promise.all(
    [300, 400, 500, 800].map((w) => document.fonts.load(`${w} 80px "Alexandria Variable"`, "فيلم 22:00")),
  ).catch(() => {});

function Rig({ flat: forcedFlat, awake, onBack, clock: given }: Props) {
  const scale = useStageScale();
  const scaleNow = useRef(scale);
  useEffect(() => {
    scaleNow.current = scale;
  }, [scale]);
  const [first] = useState<Tier>(() => (forcedFlat ? "flat" : firstTier()));
  const [flat, setFlat] = useState(first === "flat");
  const woken = useRef(awake); // a key has turned the sound on; it stays on if all of it is made again, flat
  const wake = useRef(() => {});
  useEffect(() => {
    if (!awake) return;
    woken.current = true;
    wake.current();
  }, [awake]);
  const leaving = useRef(onBack);
  useEffect(() => {
    leaving.current = onBack;
  }, [onBack]);
  const playerHost = useRef<HTMLDivElement>(null);
  const soundHint = useRef<HTMLParagraphElement>(null);
  // each view hands itself over once, before this component's own effect runs (children's effects run first)
  const [views] = useState(() => ({}) as Views);
  const [take] = useState(() => {
    const keep =
      <K extends keyof Views>(k: K) =>
      (v: Views[K]) => {
        views[k] = v;
      };
    return {
      reel: keep("reel"),
      drawn: keep("drawn"),
      flat: keep("flat"),
      plates: keep("plates"),
      lens: keep("lens"),
      words: keep("words"),
      air: keep("air"),
      spots: keep("spots"),
      tooSmall: keep("tooSmall"),
    };
  });

  useEffect(() => {
    let raf = 0;
    let gone = false;
    let tier: Tier = flat ? "flat" : first;
    let cuts: Cuts | null = null;
    const undo: (() => void)[] = [];
    const host = playerHost.current!;

    /** Too slow, or its drawing taken away: all of it again, flat. */
    const goFlat = (keep: boolean) => {
      if (gone) return;
      if (keep) kept(TIER_KEY).set("flat");
      setFlat(true);
    };

    void (async () => {
      // development mounts everything twice: a canvas whose drawing was let go of can't be drawn on again
      await Promise.resolve();
      if (gone) return;
      const { clock: asked, quality } = probe();
      const clock = given ?? asked ?? createClock(fetchTime, () => performance.now());
      const [made, , YT] = await Promise.all([
        flat ? createFlat(views.flat) : createDrawn(views.drawn, () => goFlat(false), quality),
        clock.sync(),
        loadYouTube(),
        loadFont(),
      ]);
      if (gone) return made?.dispose();
      if (!made) return goFlat(true);
      cuts = made;
      undo.push(keepInSync(clock));
      const make = youTubeMaker(YT);
      const episode = new EpisodePlayer(host, make);
      const reel = createReel(views.reel, make, () => PLAYERS[tier]);
      undo.push(() => reel.close());
      const sound = createSound();
      undo.push(() => sound.close());
      const spots = createSpotPlayer(views.spots, flat);
      undo.push(() => spots.stop());
      const screen = createScreen({
        cuts,
        reel,
        words: views.words,
        air: views.air,
        tooSmall: views.tooSmall,
        plates: views.plates,
        lens: views.lens,
        scale: () => scaleNow.current,
        now: () => clock.now(),
      });
      const director = createDirector({
        clock,
        programme: createProgramme(LISTING),
        episode,
        reel,
        sound,
        spots,
        screen,
        scale: () => scaleNow.current,
        online: () => navigator.onLine,
        back: () => leaving.current(),
      });
      undo.push(keepAwake());
      const heard = () => {
        woken.current = true;
        soundHint.current?.setAttribute("data-gone", ""); // the sound is on
      };
      wake.current = () => {
        director.key(ANY_KEY);
        heard();
      };
      if (woken.current) wake.current();
      const onKey = (e: KeyboardEvent) => {
        if (isBack(e)) e.preventDefault(); // the channel goes back itself, once
        director.key(e);
        if (isBack(e)) return;
        heard();
        fullScreen();
      };
      const onTouch = () => onKey(ANY_KEY); // a click or a touch, as any key
      addEventListener("keydown", onKey);
      addEventListener("pointerdown", onTouch);
      undo.push(() => removeEventListener("keydown", onKey));
      undo.push(() => removeEventListener("pointerdown", onTouch));

      const meter = stageMeter();
      const measured = keepUp({
        lighten: () => made.lighten(),
        fewer: () => (tier = "lite"),
        flat: () => goFlat(true),
      });
      const frame = () => {
        raf = requestAnimationFrame(frame);
        director.frame();
        document.body.dataset.ready = "";
        const fps = tier === "flat" || quality ? null : meter(performance.now() / 1000, screen.drawing());
        if (fps !== null) measured(fps);
      };
      frame();
    })();

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      for (const u of undo) u();
      cuts?.dispose();
      host.replaceChildren();
      views.words.set(null);
      delete document.body.dataset.ready;
    };
  }, [first, flat, views, given]);

  return (
    <>
      <Reel onView={take.reel} />
      <Picture ref={playerHost} moves />
      <Plates onView={take.plates} />
      <Lens onView={take.lens} />
      {flat ? <FlatStage onView={take.flat} /> : <DrawnStage onView={take.drawn} />}
      <Words plain={flat} onView={take.words} />
      <Air flat={flat} onView={take.air} />
      <Spots onView={take.spots} />
      <TooSmall onView={take.tooSmall} />
      <SoundHint ref={soundHint} top />
    </>
  );
}

export function Documentary(props: Props) {
  usePointerAtRest();
  return (
    // what it shares with the children's channel is written in this channel's own face
    <div className="contents [--font-ar:var(--font-film)]">
      <Television>
        <Rig {...props} />
      </Television>
    </div>
  );
}
