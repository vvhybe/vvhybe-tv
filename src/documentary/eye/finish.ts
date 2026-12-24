// The last thing drawn over a cut, on a see-through canvas: the iris behind the mark where there is one, the light a
// name throws round it, glow, light shafts, grain, bars and the dark. Where there is no iris the canvas is a hole, and
// the film or the eye under it shows, with the light falling on it.
import type { Finish, IrisLook, Tint } from "../cut/types";
import { createPicture, createProgram, createTarget, freeTarget, openGl, type Program, type Value } from "./gl";
import type { Target } from "./gl";
import { DOWN, FINISH, LAMP, RAYS, UP } from "./finishShader";
import { BAKE, LANDSCAPE, WEAVE } from "./irisShader";

export type FinishStage = {
  /** `lamp`: the small copy of the name in front of it, whose light it throws */
  draw(
    look: { iris?: IrisLook; tint?: Tint; finish: Partial<Finish> },
    lamp: HTMLCanvasElement | null,
    t: number,
  ): void;
  /** finds the size this machine draws the iris at in time, and takes it, or the one asked for; null where none is
   *  quick enough */
  fit(asked?: number | null): number | null;
  /** takes the next size down, and gives it; null where there is none */
  lighten(): number | null;
  dispose(): void;
};

const ASPECT = 16 / 9;
const LEVELS = 6; // the glow is made of the picture at half its size, and half again, six times
const COOL: Tint = {
  deep: [0.002, 0.016, 0.03],
  mid: [0.012, 0.2, 0.3],
  tip: [0.42, 0.8, 0.9],
  ring: [0.95, 0.3, 0.035],
};
const PLAIN: Finish = {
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
/** What the landscape's program takes besides an IrisLook. */
const CAMERA = { dir: [0, 0, -1], fov: 0.74, portal: 0, lid: 9, glint: 0, fog: 0, look: [0, 0], veil: 1 };
const KEY_LIGHT = [-0.75, 0.55, 0.42];
/** The heaviest moment there is to draw: the iris behind the mark, as it lands. */
const HEAVY: IrisLook = {
  from: [0, 0, 1.95],
  up: [0, 1, 0],
  pupil: 0.75,
  radius: 1.3,
  light: 0.6,
  core: 0.55,
  burst: 1.2,
  sclera: 0.2,
  focus: 1,
  aperture: 0.3,
};
const SIZES = [0.32, 0.42, 0.56, 0.75, 1];
const IN_TIME_MS = 11;
const TOO_SLOW_MS = 30;

export function createFinish(canvas: HTMLCanvasElement): FinishStage {
  const context = openGl(canvas);
  if (!context?.getExtension("EXT_color_buffer_float")) throw new Error("no WebGL 2 with float targets");
  const gl = context;
  gl.bindVertexArray(gl.createVertexArray());
  const landscape = createProgram(gl, LANDSCAPE);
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

  function bake(shader: string, w: number, h: number) {
    const t = createTarget(gl, w, h, true, true);
    run(createProgram(gl, shader), t, {});
    gl.bindTexture(gl.TEXTURE_2D, t.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    return t.texture;
  }
  // baked when the iris is first drawn, and again where it is drawn larger: a trailer has none
  let ground: { w: number; iris: WebGLTexture; weave: WebGLTexture } | null = null;
  const groundOf = () => {
    const w = Math.min(canvas.width < 1100 ? 2048 : 4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
    if (!ground || ground.w < w) {
      if (ground) gl.deleteTexture(ground.iris);
      ground = { w, iris: bake(BAKE, w, w / 4), weave: ground?.weave ?? bake(WEAVE, 512, 512) };
    }
    return { iris: ground.iris, weave: ground.weave };
  };
  const lampTexture = createPicture(gl, null);
  const noGlint = createPicture(gl, new ImageData(1, 1));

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

  const draw: FinishStage["draw"] = ({ iris, tint, finish: asked }, lamp, t) => {
    const c = chain ?? size(0.5);
    const colours = tint ?? COOL;
    if (iris) {
      run(
        landscape,
        c.scene,
        {
          ...CAMERA,
          ro: iris.from,
          up: iris.up,
          rp: iris.pupil,
          R: iris.radius,
          light: iris.light,
          core: iris.core,
          burst: iris.burst,
          sclera: iris.sclera,
          focus: iris.focus,
          aperture: iris.aperture,
          key: KEY_LIGHT,
          cDeep: colours.deep,
          cMid: colours.mid,
          cTip: colours.tip,
          cRing: colours.ring,
          asp: ASPECT,
          time: t,
        },
        { ...groundOf(), glintTex: noGlint },
      );
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.scene.buffer);
      gl.clearColor(0, 0, 0, -1); // nothing there: a hole
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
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
    if (iris || lamp) glow(c);
    else f.bloom = f.rays = 0; // nothing bright to glow: only the light on what is under it

    if (f.rays > 0) run(shafts, c.shafts, { at: [0.5, 0.5], len: 0.92 }, { src: c.down[1].texture });
    run(
      finish,
      null,
      {
        shake: f.shake,
        streakC: tint ? [1, 0.62, 0.26] : [0.45, 0.85, 1],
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

  /** How long the heaviest view takes at this size, waited for to the end. */
  function timed(quality: number) {
    size(quality);
    const px = new Uint8Array(4);
    const once = () => {
      draw({ iris: HEAVY, finish: {} }, null, 0);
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
