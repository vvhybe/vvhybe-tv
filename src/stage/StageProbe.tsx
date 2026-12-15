// Development only: the stage alone, held still at one moment, for looking at it and for the e2e test that checks
// it draws. /?stage=drop@4 (an ident, 4 s in), /?stage=break@20, and &tier=flat for the flat drawing.
import { useEffect, useRef } from "react";
import type { Ident } from "../schedule/types";
import { Television, useStageScale } from "../tv/Television";
import { createFlatStage } from "./flat";
import { createStage, type Stage } from "./stage";

function Probe({ what, t, flat }: { what: string; t: number; flat: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const scale = useStageScale();
  const stage = useRef<Stage | null>(null);

  useEffect(() => {
    let raf = 0;
    let made: Stage | null = null;
    let gone = false;
    const made$ = flat ? Promise.resolve(createFlatStage(svg.current!)) : createStage(canvas.current!);
    void made$.then((s) => {
      if (gone) return s.dispose();
      made = stage.current = s;
      s.resize(scale);
      const frame = () => {
        if (what === "break") s.breakFrame(t);
        else s.ident(what as Ident, t);
        s.render();
        document.body.dataset.ready = "";
        raf = requestAnimationFrame(frame);
      };
      frame();
    });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      made?.dispose();
      delete document.body.dataset.ready;
    };
    // the scale is applied below, without remaking the stage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [what, t, flat]);

  useEffect(() => stage.current?.resize(scale), [scale]);

  return flat ? (
    <svg ref={svg} className="absolute inset-0 h-[1080px] w-[1920px]" />
  ) : (
    <canvas ref={canvas} className="absolute inset-0 h-[1080px] w-[1920px]" />
  );
}

export default function StageProbe({ spec, flat }: { spec: string; flat: boolean }) {
  const [what, at] = spec.split("@");
  return (
    <Television>
      <Probe what={what} t={Number(at)} flat={flat} />
    </Television>
  );
}
