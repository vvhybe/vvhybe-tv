// The ident: a real place opens in the lens, and the logo is standing in it. What is near passes in front of it.
import { W, H, clamp, smooth, inOut, mix } from "./shape.js";
import { mark } from "./mark.js";
import { PLACES, IDENT as I } from "./film.js";
import { FULL, OPENED, arrive, corners, dust, footing, slot, stand, swing, word } from "./parts.js";
export const end = I.end;
export const needs = (which, t) => ({ [I[which].of]: Math.max(0, t - I.at) * I[which].slow });
export function lay(which, R, V, ctx, mid, t) {
  const s = I[which],
    P = PLACES[s.of],
    map = V[s.of],
    a = t - I.at,
    zoom = (P.zoom ?? 1) * 1.03,
    gone = inOut((t - I.gone) / 0.95),
    x = s.x + (s.drift ?? 0) * Math.max(0, a),
    M = mark({ h: s.h, x, y: s.y });
  if (a <= 0) return { dark: 1 };
  const slow = smooth((a - OPENED) / 2),
    move = [0.16 * slow * Math.sin((a - 1.5) * 0.3) * s.side, 0, -0.045 * Math.max(0, a - OPENED) * slow];
  stand(R, s.side, swing(a, true), move);
  if (a < OPENED) arrive(R, s, map, a, zoom);
  else
    R.slab(FULL, {
      map,
      look: P.look,
      zoom,
      slip: s.slip,
      z: 0,
      c: 150 * smooth(gone * 3),
      off: [0, 0, -9 * gone],
      lit: (1 - gone) ** 0.9,
      lod: 3 * gone,
      thick: 0.3 * clamp(gone * 8) * (1 - smooth(gone * 1.6 - 0.6)),
      edge: 4 * gone * (1 - gone) * (1 - gone),
    });
  corners(R, s.of, a);
  const m = t - I.metal,
    here = 1 - smooth((t - I.gone) / 0.22); // what belongs to the place goes with it; the logo stays
  if (t >= I.lines && m < 0) {
    mid.strokeStyle = "#fff";
    mid.shadowColor = "rgb(255 240 220 / .7)";
    mid.shadowBlur = 14;
    M.lines(mid, (t - I.lines) / (I.fill - I.lines), smooth((t - I.fill) / (I.metal - I.fill)));
    mid.shadowBlur = 0;
  }
  let glow = 0.3;
  if (m >= 0) {
    const u = t - I.hit,
      turn = smooth(m / 0.55) - smooth((m - 0.4) / 1.6),
      calm = smooth((m - 1) / 2);
    if (s.ground)
      for (const [w, h, soft, k] of [
        [s.h * 0.27, 6, 20, 0.5],
        [s.h * 0.36, 14, 64, 0.26],
      ])
        R.put(
          { x: x - w / 2 - 8, y: s.ground - h / 2 + 2, w, h },
          { mode: 6, tint: s.sea ? [0.07, 0.1, 0.11] : [0.1, 0.05, 0.02], soft, alpha: k * smooth(m / 0.3) * here },
        );
    R.logo({
      h: s.h,
      x,
      y: s.y,
      z: 0,
      deep: 1.15,
      yaw: -0.55 * turn + (s.float ? 0.32 : 0.11) * Math.sin((m - 1) * (s.float ? 0.5 : 0.4)) * calm,
      pitch: s.float ? 0.06 * Math.sin(m * 0.6) * calm : 0,
      turn: -0.4 + m * 0.13,
      light: mix(s.light, 1, gone),
      place: map,
      gain: s.gain * smooth(m / 0.4) * (1 - 0.75 * gone),
      ground: s.ground && s.ground + 140 * smooth(gone * 2.5),
      sand: s.sand,
      air: [...s.air.slice(0, 3), s.air[3] * here],
      sweep: mix(-5, 4.4, smooth((u + 0.15) / 1.2)),
    });
    if (m < 0.18) {
      mid.fillStyle = `rgb(255 255 255 / ${1 - smooth(m / 0.18)})`;
      mid.fill(M.outline);
    }
    glow = 0.3 + 0.42 * (s.shine ?? 1) * smooth((u + 0.1) / 0.3) * (1 - smooth((u - 0.7) / 1.4));
  }
  R.front();
  if ((mid.used = t >= I.lines && m < 0.18)) R.put({ x: 0, y: 0, w: W, h: H }, { mode: 8, map: mid.tex });
  if (P.front && t >= I.lines && here > 0)
    R.put(FULL, { map, mask: V[s.of + "Mask"], look: P.look, zoom, z: 0, mode: P.front, alpha: here });
  if (which !== "earth")
    dust(R, t, 0.5 * smooth((a - 1) / 1.5) * here, which === "sky" ? [0.7, 0.72, 1] : [1, 0.9, 0.74]);
  footing(ctx, 0.8 * smooth((t - I.word) / 0.6) * (1 - smooth((t - I.gone + 0.2) / 0.4)));
  slot(ctx, word("العالم كلّه… بلغتك", 62), t, I.word, I.gone - 0.25);
  return {
    glow,
    dark: smooth((t - I.end + 0.5) / 0.45),
    fall: 0.34,
    seed: t % 1,
    from: which === "ruin" || which === "earth" ? 0.98 : 0.86,
  };
}
