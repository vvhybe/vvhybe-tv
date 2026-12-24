// The cuts drawn whole: the eyes, the light and the dark over the films, and the metal in front, each on a canvas.
import { createEyes } from "../eye/eyes";
import { createFinish } from "../eye/finish";
import { hasCard } from "../eye/gl";
import { createSolid } from "../title/solid";
import type { Cuts } from "./cuts";

export type Canvases = { eyes: HTMLCanvasElement; finish: HTMLCanvasElement; solid: HTMLCanvasElement };

/** The channel comes on without what has not been fetched by then; it is drawn from when it has. */
const PATIENCE_MS = 5000;

const show = (el: HTMLElement, on: boolean) => {
  const v = on ? "visible" : "hidden";
  if (el.style.visibility !== v) el.style.visibility = v;
};

/**
 * null where this machine cannot draw it in time, unless it is told at what `quality` to. `lost`: called if the browser
 * takes the drawing away, as it may from a television short of memory.
 */
export async function createDrawn(
  canvases: Canvases,
  lost: () => void,
  asked: number | null = null,
): Promise<Cuts | null> {
  if (!asked && !hasCard()) return null;
  const { eyes: eyesCanvas, finish: finishCanvas, solid: solidCanvas } = canvases;
  const made: { dispose(): void }[] = [];
  const dispose = () => {
    for (const c of Object.values(canvases)) c.removeEventListener("webglcontextlost", lost);
    for (const m of made.splice(0)) m.dispose();
  };
  try {
    const finish = createFinish(finishCanvas);
    made.push(finish);
    const quality = finish.fit(asked);
    if (quality === null) {
      dispose();
      return null;
    }
    const eyes = createEyes(eyesCanvas);
    made.push(eyes);
    eyes.size(quality);
    const solid = createSolid(solidCanvas);
    made.push(solid);
    // the opening goes on without the mark, and the cuts without their eyes, where they do not come
    const late = new Promise<void>((done) => setTimeout(done, PATIENCE_MS));
    await Promise.race([Promise.all([eyes.load(), solid.loadMark().catch(() => {})]), late]);
    for (const c of Object.values(canvases)) c.addEventListener("webglcontextlost", lost);

    return {
      name: (n) => solid.name(n),
      draw(look, t) {
        show(finishCanvas, !!look);
        const eye = !!look && eyes.draw(look.eyes);
        show(eyesCanvas, eye);
        if (eye) {
          eyesCanvas.style.opacity = String(look.eyes!.o ?? 1);
          eyesCanvas.style.transform = look.eyes!.rise ? `translateY(${-look.eyes!.rise}px)` : "none";
        }
        const metal = !!look && solid.draw(look.solid, look.finish.shake);
        show(solidCanvas, metal);
        if (look) finish.draw(look, metal ? solid.lamp : null, t);
      },
      lighten() {
        const less = finish.lighten();
        if (less !== null) eyes.size(less);
        return less !== null;
      },
      dispose,
    };
  } catch {
    dispose();
    return null;
  }
}
