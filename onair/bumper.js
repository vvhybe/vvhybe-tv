// The bumper: we fly through the logo's upper bowl, which is the lens, into the next place; twice, on the bar; then it comes to rest.
import { W, H, clamp, out, smooth, inOut, mix } from "./shape.js";
import { PLACES, BUMPER as B, BAR } from "./film.js";
import { mark } from "./mark.js";
import { at } from "./world.js";
import { FULL, dust, footing, slot, word } from "./parts.js";
export const end = B.end;
const HIGH = 640,
  M = mark({ h: HIGH, x: 960, y: 520 }),
  a = M.px([556, 196]),
  b = M.px([1262, 1100]),
  HOLE = { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] },
  EYE = at(HOLE.x + HOLE.w / 2, HOLE.y + HOLE.h * 0.46, 0),
  DEEP = (360 * HIGH) / 2927 / 120;
export const needs = (which, t) => {
  const [p, q] = B[which].of;
  return { ...(t < BAR + 0.05 && { [p]: t }), ...(t < 2 * BAR + 0.05 && { [q]: Math.max(0, t - 0.2) }) };
};
export function lay(which, R, V, ctx, t) {
  const of = B[which].of,
    leg = Math.min(2, Math.floor(t / BAR + 1e-6)),
    k = (t - leg * BAR) / BAR;
  let glow = 0.4;
  const zoomOf = (i) => 1.04 + 0.03 * (t - i * BAR) + (PLACES[of[i]].zoom ?? 1) - 1;
  if (leg < 2) {
    const far = leg ? 24 : 19,
      z = mix(far, -0.9, 0.34 * out(k * 1.15) * (1 - k) + k ** 2.7),
      near = smooth((far - z) / (far - 1));
    R.cam.position.set(
      EYE[0] * near + 0.7 * (leg ? -1 : 1) * Math.sin(k * 3.14),
      EYE[1] * near + 0.12 * Math.sin(k * 3.14),
      z,
    );
    R.cam.rotation.set(0, 0.05 * (leg ? -1 : 1) * Math.sin(k * 3.14), 0.045 * (leg ? 1 : -1) * Math.sin(k * 3.14));
    const come = leg ? 1 : smooth(t / 0.3),
      here = PLACES[of[leg]],
      next = PLACES[of[leg + 1]];
    R.put(
      { x: -4000, y: -4000, w: 9920, h: 9080 },
      {
        mode: 5,
        map: V[of[leg]],
        look: here.look,
        zoom: zoomOf(leg),
        lit: come,
        z: -6,
        lod: 2.2 * smooth((k - 0.25) / 0.6),
      },
    );
    dust(R, t, 0.35);
    const open = smooth((k - 0.12) / 0.25);
    if (next)
      R.put(HOLE, {
        mode: 5,
        map: V[of[leg + 1]],
        look: next.look,
        zoom: zoomOf(leg + 1),
        c: 0.36 * HOLE.w,
        z: -DEEP,
        lit: open,
      });
    else R.put(HOLE, { mode: 6, tint: [0, 0, 0], c: 0.36 * HOLE.w, z: -DEEP, alpha: open });
    if (z > -0.7)
      R.logo({
        h: HIGH,
        x: 960,
        y: 520,
        z: 0,
        yaw: 0.34 * (leg ? 1 : -1) * (1 - smooth(k / 0.75)),
        turn: -0.5 + k * 1.1,
        light: 0.95 * come,
        place: V[of[leg]],
        gain: 0.7,
        sweep: mix(-4.5, 4.5, k * 1.5 - 0.25),
      });
  } else {
    const u = t - 2 * BAR,
      land = out((u + 0.12) / 0.75);
    R.cam.position.set(0.9 * (1 - land) + 0.05 * u, 0, mix(21, 10.6, land) - 0.12 * u);
    R.cam.lookAt(0, 0, 0);
    const light = smooth((u + 0.1) / 0.35);
    R.put(
      { x: 260, y: -180, w: 1400, h: 1400 },
      { mode: 6, tint: [0.34, 0.2, 0.09], soft: 560, alpha: 0.26 * light, z: -4 },
    );
    dust(R, t, light);
    R.logo({
      h: 560,
      x: 960,
      y: 440,
      z: 0,
      yaw: -0.9 * (1 - land) + 0.1 * Math.sin(u * 0.8),
      turn: 0.5 - u * 0.28,
      light: 1.05,
      place: V[of[1]],
      gain: 0.2,
      sweep: mix(-4.2, 3.6, smooth((u + 0.3) / 1.15)),
    });
    glow = 0.42 + 0.5 * smooth(u / 0.2) * (1 - smooth((u - 0.7) / 1.1));
  }
  slot(ctx, word(B[which].word, 66), t, B.word, B.end + 1);
  return { glow, dark: smooth((t - B.end + 0.5) / 0.45), fall: 0.32, seed: t % 1 };
}
