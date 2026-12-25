// How much 3D a television can carry. "flat" is no WebGL, or under 30 frames a second while the stage is drawn: the
// same beats, drawn flat. "lite" keeps the 3D in fewer pixels, under 50 (one frame in six dropped on a 60 Hz screen
// is a stutter). A television only ever steps down, and keeps what it measured for its next visit.
export type Tier = "full" | "lite" | "flat";

/** The first engine of the televisions of 2021. */
const RECENT = 76;

/** Whether this browser, which a television never changes, is of a set too old for the 3D or for two films at once. */
export const isOld = (userAgent: string): boolean =>
  Number(/Chrom(?:e|ium)\/(\d+)/.exec(userAgent)?.[1] ?? Infinity) < RECENT;

const RANK: Record<Tier, number> = { flat: 0, lite: 1, full: 2 };

export const lowest = (a: Tier, b: Tier): Tier => (RANK[a] <= RANK[b] ? a : b);

export const tierFor = (fps: number): Tier => (fps < 30 ? "flat" : fps < 50 ? "lite" : "full");

/** The most device pixels the 3D draws per stage pixel: lite draws 70% of whole's, on any screen. */
export const pixelsPer = (tier: Exclude<Tier, "flat">, devicePixelRatio: number): number =>
  Math.min(devicePixelRatio || 1, 1.5) * (tier === "lite" ? 0.7 : 1);

export function pickTier(gl: WebGL2RenderingContext | WebGLRenderingContext | null, fps?: number): Tier {
  if (!gl) return "flat";
  return fps === undefined ? "full" : tierFor(fps);
}

const SETTLE_S = 0.5; // the first frames of each showing build what they draw
const WINDOW_S = 3;
const PAUSE_S = 1; // a frame this late is a pause (a hidden tab), not a slow frame

/**
 * The stage's frame rate, measured only while it is drawn: give it each frame's time in seconds and whether the
 * stage shows; every three seconds drawn (after each showing's first half second) it gives the rate, else null.
 */
export function stageMeter() {
  let on: number | null = null; // when this showing began, or after a pause
  let last = 0;
  let frames = 0;
  let time = 0;
  return (now: number, shown: boolean): number | null => {
    const dt = now - last;
    last = now;
    if (!shown) {
      on = null;
      return null;
    }
    if (on === null || dt > PAUSE_S) {
      on = now;
      return null;
    }
    if (now - on < SETTLE_S) return null;
    frames++;
    time += dt;
    if (time < WINDOW_S) return null;
    const fps = frames / time;
    frames = time = 0;
    return fps;
  };
}

const KEY = "vvhybe-tv:tier";

/** The tier this television measured on an earlier visit, where the browser keeps anything. */
export const tierStore = (store: Pick<Storage, "getItem" | "setItem"> | undefined, key = KEY) => ({
  get(): Tier | null {
    try {
      const t = store?.getItem(key);
      return t === "lite" || t === "flat" ? t : null;
    } catch {
      return null;
    }
  },
  set(t: Tier) {
    try {
      store?.setItem(key, t);
    } catch {
      // a browser that keeps nothing measures again next time
    }
  },
});

/** This browser's own store, or none where it won't even show it; each channel that draws its own way has its key. */
export function kept(key = KEY) {
  try {
    return tierStore(localStorage, key);
  } catch {
    return tierStore(undefined, key);
  }
}

export function webgl() {
  try {
    return document.createElement("canvas").getContext("webgl2");
  } catch {
    return null;
  }
}
