// Draws the creatures' eyes on a canvas of their own, over the films: every iris on the same centre and at the same
// size. The photographs are fetched when they are first asked for; an eye whose photograph has not come is not drawn.
import type { EyeLook, EyesLook } from "../cut/types";
import { CREATURES, photoOf, type Creature } from "./creatures";
import { CREATURE } from "./creatureShader";
import { createPicture, createProgram, openGl } from "./gl";

export type Eyes = {
  /** fetches the photographs; settles when each has come or failed */
  load(): Promise<void>;
  has(of: Creature): boolean;
  size(quality: number): void;
  /** draws them; false, and nothing shows, where there are none to draw */
  draw(look: EyesLook | undefined): boolean;
  dispose(): void;
};

export function createEyes(canvas: HTMLCanvasElement): Eyes {
  const gl = openGl(canvas);
  if (!gl) throw new Error("no WebGL 2");
  const program = createProgram(gl, CREATURE);
  gl.bindVertexArray(gl.createVertexArray());
  const photos = new Map<Creature, WebGLTexture>();
  let loading: Promise<void> | null = null;

  const fetchOne = async (of: Creature) => {
    const img = new Image();
    img.src = photoOf(of);
    await new Promise((done, failed) => {
      img.onload = done;
      img.onerror = failed;
    });
    if (!gl.isContextLost()) photos.set(of, createPicture(gl, img, true));
  };

  /** Hands the program one of its two eyes, and gives back its photograph. */
  function give(name: "a" | "b", e: EyeLook) {
    const { at, pupil, turn = 0, light = 1, side = 0.075 } = CREATURES[e.of];
    const into = e.into ?? 0;
    const pan = e.pan ?? [pupil[0] * into, pupil[1] * into];
    program.set(`${name}.at`, at);
    program.set(`${name}.p`, pupil);
    program.set(`${name}.cs`, [Math.cos(turn), Math.sin(turn), pan[0], pan[1]]);
    program.set(`${name}.how`, [e.near, e.pupil, light * (e.light ?? 1), e.hole ?? 0]);
    program.set(`${name}.side`, side);
    program.set(`${name}.look`, e.look ?? [0, 0]);
    return photos.get(e.of)!;
  }

  return {
    load() {
      const all = Object.keys(CREATURES) as Creature[];
      loading ??= Promise.all(all.map((of) => fetchOne(of).catch(() => {}))).then(() => {});
      return loading;
    },
    has: (of) => photos.has(of),
    size(quality) {
      canvas.width = quality < 0.5 ? 1280 : 1920;
      canvas.height = (canvas.width * 9) / 16;
    },
    draw(look) {
      const first = look?.a ?? look?.b;
      const second = look?.b ?? look?.a;
      if (!look || !first || !second || look.o === 0 || !photos.has(first.of) || !photos.has(second.of)) return false;
      gl.viewport(0, 0, canvas.width, canvas.height);
      program.use();
      for (const [unit, name, texture] of [
        [0, "ta", give("a", first)],
        [1, "tb", give("b", second)],
      ] as const) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        program.texture(name, unit);
      }
      program.set("bare", !look.a);
      program.set("edge", look.b ? (look.edge ?? 0) : 0);
      program.set("rush", look.rush ?? 0);
      program.set("dusk", look.dusk ?? 1);
      program.set("lids", look.lids ?? 1);
      program.set("tilt", look.tilt ?? 0);
      program.set("tone", look.tone ?? [1, 1, 1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
