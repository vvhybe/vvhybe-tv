// The cuts drawn whole: the light and the dark over the films, and the metal in front, each on a canvas.
import { createFinish } from "../light/finish";
import { hasCard } from "../light/gl";
import { createSolid } from "../title/solid";
import type { Cuts } from "./cuts";

export type Canvases = { finish: HTMLCanvasElement; solid: HTMLCanvasElement };

const show = (el: HTMLElement, on: boolean) => {
  const v = on ? "visible" : "hidden";
  if (el.style.visibility !== v) el.style.visibility = v;
};

/**
 * null where this machine cannot draw it in time, unless it is told at what `quality` to. `lost`: called if the browser
 * takes the drawing away, as it may from a television short of memory.
 */
export function createDrawn(canvases: Canvases, lost: () => void, asked: number | null = null): Cuts | null {
  if (!asked && !hasCard()) return null;
  const { finish: finishCanvas, solid: solidCanvas } = canvases;
  const made: { dispose(): void }[] = [];
  const dispose = () => {
    for (const c of Object.values(canvases)) c.removeEventListener("webglcontextlost", lost);
    for (const m of made.splice(0)) m.dispose();
  };
  try {
    const finish = createFinish(finishCanvas);
    made.push(finish);
    if (finish.fit(asked) === null) {
      dispose();
      return null;
    }
    const solid = createSolid(solidCanvas);
    made.push(solid);
    for (const c of Object.values(canvases)) c.addEventListener("webglcontextlost", lost);

    return {
      name: (n) => solid.name(n),
      draw(look, t) {
        show(finishCanvas, !!look);
        const metal = !!look && solid.draw(look.solid, look.finish.shake);
        show(solidCanvas, metal);
        if (look) finish.draw(look, metal ? solid.lamp : null, t);
      },
      lighten: () => finish.lighten() !== null,
      dispose,
    };
  } catch {
    dispose();
    return null;
  }
}
