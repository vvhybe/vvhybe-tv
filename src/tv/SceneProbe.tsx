// Development only: one scene of the channel at a time, filled from the server's time, for looking at it and for its
// e2e test. /?scene=onair|next|credits|signal|off|asleep, or ident@drop|spin|draw; add &tier=flat for the flat
// stage. The director plays them one after another (Task 12); here the scene is named, and only its content and
// its seconds come from the clock.
import { useEffect, useRef, useState } from "react";
import { ONAIR } from "../break/timeline";
import { createClock, fetchTime } from "../clock/clock";
import { SCHEDULE } from "../content/schedule";
import { EpisodePlayer } from "../player/episode";
import { Picture } from "../player/Picture";
import { loadYouTube, youTubeMaker } from "../player/youtube";
import { airing, IDENT_S, phaseAt, upcoming } from "../schedule/resolve";
import type { Ident } from "../schedule/types";
import { createBug, type Bug } from "../stage/bug";
import { createFlatStage } from "../stage/flat";
import { createStage, type Stage } from "../stage/stage";
import { applyIdent, applySwitchOn, createSnow, setAsleep, setBand, setCredits, setLastMinute, shown } from "./apply";
import { Asleep, type AsleepView } from "./Asleep";
import { Band, type BandView } from "./Band";
import { EndCredits, type CreditsView } from "./EndCredits";
import { IdentWord, type IdentView } from "./IdentWord";
import { createRemote } from "./remote";
import { asleepWords, clockOf, creditsCard, dayName, lastMinuteBand, onAirBand } from "./scenes";
import { Signal } from "./Signal";
import { creditsRect, smallMode } from "./small";
import { SwitchOn, type SwitchOnView } from "./SwitchOn";
import { Television, useStageScale } from "./Television";
import { TooSmall } from "./TooSmall";

type Views = {
  band: BandView;
  credits: CreditsView;
  signal: HTMLCanvasElement;
  ident: IdentView;
  off: SwitchOnView;
  asleep: AsleepView;
  tooSmall: HTMLElement;
};

function Probe({ scene: asked, flat }: { scene: string; flat: boolean }) {
  const scale = useStageScale();
  const scaleNow = useRef(scale);
  useEffect(() => {
    scaleNow.current = scale;
  }, [scale]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const playerHost = useRef<HTMLDivElement>(null);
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
    const host = playerHost.current!;
    const layer = (flat ? svg.current : canvas.current)!;
    let scene = asked;
    let pressedAt: number | null = null;
    // the probe still draws the switched-off screen it asks for (?scene=off), and its first key switches it on
    const press = createRemote({
      wake: () => {
        if (smallMode(scaleNow.current) !== "too-small") pressedAt = performance.now();
      },
      back: () => history.back(),
    });
    const onKey = (e: KeyboardEvent) => press(e);
    addEventListener("keydown", onKey);

    void (async () => {
      const s = flat ? createFlatStage(svg.current!) : await createStage(canvas.current!);
      if (gone) return s.dispose();
      stage = s;
      if (!flat) bug = await createBug(views.band.bug as HTMLCanvasElement);
      const clock = createClock(fetchTime, () => performance.now());
      await clock.sync();
      const make = youTubeMaker(await loadYouTube());
      if (gone) return;
      const episode = new EpisodePlayer(host, make);
      const snow = createSnow(views.signal);
      const start = performance.now();
      const first = airing(SCHEDULE, clock.now());
      // in the credits, the next show's own seconds, as the director plays them in the faded show's place
      const preview = asked === "credits" ? upcoming(SCHEDULE, clock.now(), 1)[0]?.show.face.clip : undefined;
      if (preview) episode.cue(preview.video, preview.start);
      else if (first) episode.cue(first.episode.video, phaseAt(SCHEDULE, clock.now()).videoAt ?? first.episode.start);

      const frame = () => {
        raf = requestAnimationFrame(frame);
        const now = clock.now();
        const t = (performance.now() - start) / 1000;
        const sc = scaleNow.current;
        const mode = smallMode(sc);
        const ph = phaseAt(SCHEDULE, now);
        const a = ph.airing;
        const step = a?.plan.find((p) => p.phase === ph.phase);
        const p = step && ph.phase === scene ? ph.t / (step.to - step.from) : 0;
        const clockText = { day: dayName(now), time: clockOf(now) };

        // switching on: the words until a key, then the tube, then the channel tunes in through the signal
        const tube = pressedAt === null ? null : (performance.now() - pressedAt) / 1000;
        if (scene === "off" && tube !== null) scene = "signal";
        const switchedOff = asked === "off" && mode !== "too-small";
        if (switchedOff) applySwitchOn(views.off, tube);
        else shown(views.off.root, false);
        const words = switchedOff && tube === null;
        shown(views.tooSmall, mode === "too-small");

        const [what, name] = scene.split("@");
        const live = mode !== "too-small" && !words;
        const band = live && ["onair", "next", "credits", "signal"].includes(what) && !!a;
        shown(views.band.root, band);
        if (band && a) {
          if (what === "next" || (what === "credits" && mode !== "full"))
            setLastMinute(views.band, lastMinuteBand(SCHEDULE, now), clockText, what === "next" ? p : null);
          else setBand(views.band, onAirBand(a, now));
        }
        const credits = live && what === "credits" && mode === "full";
        shown(views.credits.root, credits);
        if (credits) setCredits(views.credits, creditsCard(SCHEDULE, now));

        const signal = live && what === "signal";
        shown(views.signal, signal);
        if (signal && Math.round(t * 60) % 2 === 0) snow.frame();

        const playing = live && ["onair", "next", "credits"].includes(what);
        if (playing && episode.place(what === "credits" ? creditsRect(mode) : ONAIR, sc)) episode.show();
        else episode.hide();

        const ident = live && what === "ident";
        shown(views.ident.root, ident);
        if (ident) {
          const it = t % (IDENT_S[name as Ident] + 1);
          applyIdent(views.ident, name as Ident, it, s.ident(name as Ident, it));
        } else if (what === "asleep") s.still("asleep", t);
        else s.still("standing", t);
        setAsleep(views.asleep, live && what === "asleep" ? asleepWords(SCHEDULE, now) : null);
        layer.style.visibility = ident || words || what === "asleep" || mode === "too-small" ? "visible" : "hidden";

        s.resize(sc);
        s.render();
        if (bug && band) bug.frame(t);
        bug?.resize(sc);
        document.body.dataset.ready = "";
      };
      frame();
    })();

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      stage?.dispose();
      bug?.dispose();
      host.replaceChildren();
      delete document.body.dataset.ready;
    };
  }, [asked, flat, views]);

  return (
    <>
      <div className="absolute inset-0 z-0">
        {flat ? (
          <svg ref={svg} className="absolute inset-0 h-[1080px] w-[1920px]" />
        ) : (
          <canvas ref={canvas} className="absolute inset-0 h-[1080px] w-[1920px]" />
        )}
      </div>
      <Band flat={flat} onView={take.band} />
      <Picture ref={playerHost} />
      <Signal onView={take.signal} />
      <EndCredits onView={take.credits} />
      <IdentWord onView={take.ident} />
      <Asleep onView={take.asleep} />
      <SwitchOn onView={take.off} />
      <TooSmall onView={take.tooSmall} />
    </>
  );
}

export default function SceneProbe({ scene, flat }: { scene: string; flat: boolean }) {
  return (
    <Television>
      <Probe scene={scene} flat={flat} />
    </Television>
  );
}
