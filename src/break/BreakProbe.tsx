// Development only: a break played live, alone, from the page's start, for looking at it and for its e2e test.
// /?break (3D) or /?break&tier=flat. The episode's player stands in its on-air place, as a break finds it.
import { useEffect, useRef, useState } from "react";
import { SCHEDULE } from "../content/schedule";
import { ClipPlayer } from "../player/clip";
import { EpisodePlayer } from "../player/episode";
import { Picture } from "../player/Picture";
import { loadYouTube, youTubeMaker } from "../player/youtube";
import { createSound } from "../sound/engine";
import { createFlatStage } from "../stage/flat";
import { createStage, type Stage } from "../stage/stage";
import { Television, useStageScale } from "../tv/Television";
import { breakMode } from "../tv/small";
import { applyBreak, startBreak, type Card } from "./applyBreak";
import { BreakLayer, type BreakView } from "./BreakLayer";
import { BK, ONAIR, type CardKey } from "./timeline";

const show = (id: string) => SCHEDULE.shows.find((s) => s.id === id)!;
const promo = SCHEDULE.promos[0];
const CARDS: Record<CardKey, Card> = {
  next: { show: show("remi"), at: "17:10", when: "today" },
  la: { show: show("calimero"), at: "17:50", when: "today" },
  lb: { show: show("gumball"), at: "16:55", when: "tomorrow" },
  promo: { show: show(promo.show), at: promo.at, when: "today", promo },
};

function Probe({ flat }: { flat: boolean }) {
  const scale = useStageScale();
  const scaleNow = useRef(scale);
  useEffect(() => {
    scaleNow.current = scale;
  }, [scale]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const playerHost = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<BreakView | null>(null);

  useEffect(() => {
    if (!view) return;
    let raf = 0;
    let gone = false;
    let stage: Stage | null = null;
    const host = playerHost.current!;
    void (async () => {
      const s = flat ? createFlatStage(svg.current!) : await createStage(canvas.current!);
      if (gone) return s.dispose();
      stage = s;
      const make = youTubeMaker(await loadYouTube());
      if (gone) return;
      const episode = new EpisodePlayer(host, make);
      const clip = new ClipPlayer(view.clipHost, make);
      episode.cue(CARDS.next.show.episodes[0].video, 600);
      episode.place(ONAIR, scaleNow.current);
      episode.show();
      const sound = createSound();
      startBreak(view, CARDS);
      const start = performance.now();
      const frame = () => {
        const t = Math.min((performance.now() - start) / 1000, BK.ms / 1000);
        s.resize(scaleNow.current);
        applyBreak(view, t, { stage: s, clip, sound, episode, scale: scaleNow.current }, breakMode(scaleNow.current));
        s.render();
        Object.assign(document.body.dataset, { t: t.toFixed(3), ready: "" });
        raf = requestAnimationFrame(frame);
      };
      frame();
    })();
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      stage?.dispose();
      host.replaceChildren();
      view.clipHost.replaceChildren();
      delete document.body.dataset.ready;
    };
  }, [view, flat]);

  return (
    <>
      <Picture ref={playerHost} />
      <div className="absolute inset-0 z-1">
        {flat ? (
          <svg ref={svg} className="absolute inset-0 h-[1080px] w-[1920px]" />
        ) : (
          <canvas ref={canvas} className="absolute inset-0 h-[1080px] w-[1920px]" />
        )}
        <BreakLayer onView={setView} />
      </div>
    </>
  );
}

export default function BreakProbe({ flat }: { flat: boolean }) {
  return (
    <Television>
      <Probe flat={flat} />
    </Television>
  );
}
