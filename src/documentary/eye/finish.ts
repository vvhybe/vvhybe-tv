// The last thing drawn over a cut, on a see-through canvas: the light a name throws round it, glow, light shafts, grain,
// bars and the dark. Everywhere else the canvas is a hole, and the film or the eye under it shows, with the light falling
// on it.
import type { Finish } from "../cut/types";
import { createPicture, createProgram, createTarget, freeTarget, openGl, type Program, type Value } from "./gl";
import type { Target } from "./gl";
import { DOWN, FINISH, LAMP, RAYS, UP } from "./finishShader";

export type FinishStage = {
  /** `lamp`: the small copy of the name in front of it, whose light it throws */
  draw(look: { finish: Partial<Finish> }, lamp: HTMLCanvasElement | null, t: number): void;
  /** finds the size this machine draws all of it at in time, and takes it, or the one asked for; null where none is quick
   *  enough */
  fit(asked?: number | null): number | null;
  /** takes the next size down, and gives it; null where there is none */
  lighten(): number | null;
  dispose(): void;
};

const ASPECT = 16 / 9;
const LEVELS = 6; // the glow is made of the picture at half its size, and half again, six times
const PLAIN: Finish = {
  veil: [0, 0, 0],
  by: 0,
  shake: [0, 0],
  ca: 0.004,
  flash: 0,
  streak: 0,
  bars: 0.128,
  grain: 0.035,
  rays: 0,
  bloom: 0.3,
  dark: 0,
  vignette: 0.75,
};
/** All of it at once, as when a name lands: its light, the glow of that, and its shafts. */
const LANDING: Partial<Finish> = { rays: 0.7, flash: 0.3, streak: 1.5 };
const SIZES = [0.32, 0.42, 0.56, 0.75];
/** All it draws is soft: it takes a third of a frame at the most, and leaves the rest to the films and the metal. */
const IN_TIME_MS = 5;
/** A card that takes this long over the least of it is no use; one that is only busy for a moment never does. */
const TOO_SLOW_MS = 30;

export function createFinish(canvas: HTMLCanvasElement): FinishStage {
  const context = openGl(canvas);
  if (!context?.getExtension("EXT_color_buffer_float")) throw new Error("no WebGL 2 with float targets");
  const gl = context;
  gl.bindVertexArray(gl.createVertexArray());
  const lampLight = createProgram(gl, LAMP);
  const down = createProgram(gl, DOWN);
  const up = createProgram(gl, UP);
  const shafts = createProgram(gl, RAYS);
  const finish = createProgram(gl, FINISH);

  function run(
    program: Program,
    to: Target | null,
    values: Record<string, Value>,
    textures: Record<string, WebGLTexture> = {},
  ) {
    program.use();
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.buffer ?? null);
    gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
    Object.entries(textures).forEach(([name, texture], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      program.texture(name, unit);
    });
    for (const [name, value] of Object.entries(values)) program.set(name, value);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const lampTexture = createPicture(gl, null);

  type Chain = { scene: Target; shafts: Target; down: Target[]; up: Target[] };
  let chain: Chain | null = null;
  let now = 0;
  function size(quality: number) {
    now = quality;
    if (chain) for (const t of [chain.scene, chain.shafts, ...chain.down, ...chain.up]) freeTarget(gl, t);
    let w = Math.round(1920 * quality);
    let h = Math.round(1080 * quality);
    canvas.width = w;
    canvas.height = h;
    const made: Chain = { scene: createTarget(gl, w, h), shafts: createTarget(gl, w >> 1, h >> 1), down: [], up: [] };
    for (let i = 0; i < LEVELS; i++) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      made.down.push(createTarget(gl, w, h));
      made.up.push(createTarget(gl, w, h));
    }
    chain = made;
    return made;
  }

  /** The scene's light, spread: smaller and smaller, then back up, each size added to the next. */
  function glow(c: Chain) {
    let from = c.scene;
    for (const to of c.down) {
      run(down, to, { px: [0.5 / from.w, 0.5 / from.h], cut: 0 }, { src: from.texture });
      from = to;
    }
    const last = LEVELS - 1;
    const bright = c.down[last - 1];
    run(down, c.up[last], { px: [0.5 / bright.w, 0.5 / bright.h], cut: 0.5 }, { src: bright.texture });
    for (let i = last - 1; i >= 1; i--) {
      const src = c.up[i + 1];
      run(up, c.up[i], { px: [1 / src.w, 1 / src.h], k: 0.85 }, { src: src.texture, add: c.down[i + 1].texture });
    }
  }

  const draw: FinishStage["draw"] = ({ finish: asked }, lamp, t) => {
    const c = chain ?? size(0.5);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.scene.buffer);
    gl.clearColor(0, 0, 0, -1); // nothing there: a hole
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (lamp) {
      gl.bindTexture(gl.TEXTURE_2D, lampTexture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lamp);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      run(lampLight, c.scene, { k: 1.05 }, { src: lampTexture });
      gl.disable(gl.BLEND);
    }

    const f = { ...PLAIN, ...asked };
    if (lamp) glow(c);
    else f.bloom = f.rays = 0; // nothing bright to glow: only the light on what is under it

    if (f.rays > 0) run(shafts, c.shafts, { at: [0.5, 0.5], len: 0.92 }, { src: c.down[1].texture });
    run(
      finish,
      null,
      {
        veil: f.veil,
        by: f.by,
        shake: f.shake,
        streakC: [0.45, 0.85, 1],
        ca: f.ca,
        flash: f.flash,
        streak: f.streak,
        bars: f.bars,
        grain: f.grain,
        time: t % 100,
        expo: 1.05,
        rayK: f.rays,
        bloomK: f.bloom,
        dark: f.dark,
        vig: f.vignette,
        asp: ASPECT,
      },
      {
        scene: c.scene.texture,
        soft: c.down[1].texture,
        bloom: c.up[1].texture,
        wide: c.up[4].texture,
        rays: c.shafts.texture,
      },
    );
  };

  const lampLit = document.createElement("canvas");
  lampLit.width = lampLit.height = 16;
  lampLit.getContext("2d")!.fillRect(0, 0, 16, 16);
  /** How long the heaviest moment takes at this size, waited for to the end. */
  function timed(quality: number) {
    size(quality);
    const px = new Uint8Array(4);
    const once = () => {
      draw({ finish: LANDING }, lampLit, 0);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    };
    once();
    const from = performance.now();
    for (let i = 0; i < 3; i++) once();
    return (performance.now() - from) / 3;
  }

  return {
    draw,
    fit(asked) {
      if (asked) {
        size(asked);
        return asked;
      }
      // from the smallest up, so that a slow machine knows it at once
      let best: number | null = null;
      for (const q of SIZES) {
        const ms = timed(q);
        if (best === null && ms >= TOO_SLOW_MS) return null;
        if (best !== null && ms >= IN_TIME_MS) break;
        best = q;
        if (ms >= IN_TIME_MS) break;
      }
      if (best !== null) size(best);
      return best;
    },
    lighten() {
      const less = SIZES.filter((q) => q < now).pop();
      if (less === undefined) return null;
      size(less);
      return less;
    },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
