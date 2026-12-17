// The channel: every layer mounted once, the stage, the players, the sound and the clock made, and the director
// run each frame. It comes on by itself, its sound off until the first key or touch, which also asks for the whole
// screen (as every later one does, if it was left). Its frame rate, measured while the stage is drawn, tells how much
// 3D this television carries (tier.ts): it steps down, to fewer pixels or the flat drawing, and keeps that.
import { useEffect, useRef, useState } from "react";
import { BreakLayer, type BreakView } from "../break/BreakLayer";
import { createClock, fetchTime, keepInSync } from "../clock/clock";
import { keepAwake } from "../tv/awake";
import { isBack } from "../tv/remote";
import { SCHEDULE } from "../content/schedule";
import { ClipPlayer } from "../player/clip";
import { EpisodePlayer } from "../player/episode";
import { Picture } from "../player/Picture";
import { loadYouTube, youTubeMaker } from "../player/youtube";
import { createSound } from "../sound/engine";
import { createBug, type Bug } from "../stage/bug";
import { createFlatStage } from "../stage/flat";
import { createStage, type Stage } from "../stage/stage";
import { lowest, pickTier, stageMeter, tierFor, tierStore, type Tier } from "../stage/tier";
import { Asleep } from "../tv/Asleep";
import { Band } from "../tv/Band";
import { EndCredits } from "../tv/EndCredits";
import { IdentWord } from "../tv/IdentWord";
import { Signal } from "../tv/Signal";
import { SoundHint } from "../tv/SoundHint";
import { SwitchOn } from "../tv/SwitchOn";
import { Television, useStageScale } from "../tv/Television";
import { TooSmall } from "../tv/TooSmall";
import { createDirector } from "./director";
import { createScreen, type Views } from "./screen";

// the whole screen, where the browser allows it after a key (older TV browsers name it with a prefix)
function fullScreen() {
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  if (doc.fullscreenElement ?? doc.webkitFullscreenElement) return;
  if (el.requestFullscreen) el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  else el.webkitRequestFullscreen?.();
}

const webgl = () => {
  try {
    return document.createElement("canvas").getContext("webgl2");
  } catch {
    return null;
  }
};

const kept = () => {
  try {
    return tierStore(localStorage);
  } catch {
    return tierStore(undefined); // a browser that won't even show its storage
  }
};

function Rig({ flat: forcedFlat }: { flat: boolean }) {
  const scale = useStageScale();
  const scaleNow = useRef(scale);
  useEffect(() => {
    scaleNow.current = scale;
  }, [scale]);
  const [first] = useState<Tier>(() => (forcedFlat ? "flat" : lowest(kept().get() ?? "full", pickTier(webgl()))));
  const [flat, setFlat] = useState(first === "flat");
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const stageLayer = useRef<HTMLDivElement>(null);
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
      band: keep("band"),
      credits: keep("credits"),
      signal: keep("signal"),
      ident: keep("ident"),
      brk: keep("brk") as (v: BreakView) => void,
      off: keep("off"),
      asleep: keep("asleep"),
      tooSmall: keep("tooSmall"),
    };
  });

  useEffect(() => {
    let raf = 0;
    let gone = false;
    let stage: Stage | null = null;
    let bug: Bug | null = null;
    let stopSync = () => {};
    let stopAwake: (() => void) | null = null;
    let onKey: (e: KeyboardEvent) => void = () => {};
    let onTouch: () => void = () => {};
    const host = playerHost.current!;
    const layer = stageLayer.current!;

    void (async () => {
      const s = flat
        ? createFlatStage(svg.current!)
        : await createStage(canvas.current!, first === "lite" ? "lite" : "full");
      if (gone) return s.dispose();
      stage = s;
      if (!flat) bug = await createBug(views.band.bug as HTMLCanvasElement);
      const clock = createClock(fetchTime, () => performance.now());
      await clock.sync();
      stopSync = keepInSync(clock);
      const make = youTubeMaker(await loadYouTube());
      if (gone) return;
      const episode = new EpisodePlayer(host, make);
      const clip = new ClipPlayer(views.brk.clipHost, make);
      const sound = createSound();
      const screen = createScreen(views, { stage: () => s, clip, sound, episode, scale: () => scaleNow.current });
      const director = createDirector({
        clock,
        schedule: SCHEDULE,
        episode,
        stage: s,
        sound,
        screen,
        scale: () => scaleNow.current,
        online: () => navigator.onLine,
        back: () => history.back(),
      });
      stopAwake = keepAwake(); // on: it stays awake like a television
      onKey = (e) => {
        director.key(e);
        if (isBack(e)) return;
        soundHint.current?.setAttribute("data-gone", ""); // the sound is on
        fullScreen();
      };
      onTouch = () => onKey({ key: "Unidentified" } as KeyboardEvent); // a click or a touch, as any key
      addEventListener("keydown", onKey);
      addEventListener("pointerdown", onTouch);

      const born = performance.now();
      const meter = stageMeter();
      let tier: Tier = flat ? "flat" : first;
      const frame = () => {
        raf = requestAnimationFrame(frame);
        const t = (performance.now() - born) / 1000;
        director.frame();
        const shows = screen.stageShown();
        const seen = shows ? "visible" : "hidden";
        if (layer.style.visibility !== seen) layer.style.visibility = seen;
        s.resize(scaleNow.current);
        if (shows) s.render();
        if (bug) {
          bug.resize(scaleNow.current);
          bug.frame(t);
        }
        document.body.dataset.ready = "";
        // too slow for this much 3D: fewer pixels from the next frame, or the same beats drawn flat
        const fps = tier === "flat" ? null : meter(t, shows);
        if (fps !== null && lowest(tier, tierFor(fps)) !== tier) {
          tier = tierFor(fps);
          kept().set(tier);
          if (tier === "flat") setFlat(true);
          else s.lighten();
        }
      };
      frame();
    })();

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      removeEventListener("pointerdown", onTouch);
      stopSync();
      stopAwake?.();
      stage?.dispose();
      bug?.dispose();
      host.replaceChildren();
      views.brk?.clipHost.replaceChildren();
      delete document.body.dataset.ready;
    };
  }, [first, flat, views]);

  return (
    <>
      <div ref={stageLayer} className="invisible absolute inset-0 z-1">
        {flat ? (
          <svg ref={svg} className="absolute inset-0 h-[1080px] w-[1920px]" />
        ) : (
          <canvas ref={canvas} className="absolute inset-0 h-[1080px] w-[1920px]" />
        )}
        <BreakLayer onView={take.brk} />
      </div>
      <Band flat={flat} onView={take.band} />
      <Picture ref={playerHost} />
      <Signal onView={take.signal} />
      <EndCredits onView={take.credits} />
      <IdentWord onView={take.ident} />
      <Asleep onView={take.asleep} />
      <SwitchOn onView={take.off} />
      <TooSmall onView={take.tooSmall} />
      <SoundHint ref={soundHint} />
    </>
  );
}

export function Channel({ flat }: { flat: boolean }) {
  return (
    <Television>
      <Rig flat={flat} />
    </Television>
  );
}
