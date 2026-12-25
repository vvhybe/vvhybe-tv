// The opening: five places come out of the dark in plates and are whole for a moment; the lens closes on the last one and is the logo.
import { W, H, clamp, out, smooth, inOut, mix } from "./shape.js";
import { mark, LEG } from "./mark.js";
import { PLACES, OPENING as O } from "./film.js";
import {
  FULL,
  INSET,
  OPENED,
  arrive,
  between,
  corners,
  dust,
  footing,
  frame,
  slot,
  small,
  stand,
  swing,
  word,
} from "./parts.js";
const M = mark({ h: 600, x: 960, y: 440 }),
  S = O.shots;
const zoomOf = (i, t) => (PLACES[S[i].of].zoom ?? 1) * (1.02 + 0.014 * (t - S[i].at));
/** The five places, small and far behind the logo: the whole world, out of focus. */
const FAR = [
  ["camels", 120, 150, 330, 440, -7],
  ["ruin", 1470, 60, 340, 450, -9],
  ["telescope", 330, 640, 270, 340, -12],
  ["clay", 1290, 640, 280, 350, -11],
  ["earth", 1660, 520, 270, 380, -6],
];
export const end = O.end;
export const needs = (t) =>
  Object.fromEntries(
    S.flatMap((s, i) => {
      const to = S[i + 1]?.at ?? O.lines;
      if (t >= s.at && t < to + OPENED) return [[s.of, t - s.at]];
      if (t >= O.metal) return [[s.of, 1 + (t - O.metal) * 0.7]];
      return [];
    }),
  );
export function lay(R, V, ctx, t) {
  const n = S.findLastIndex((s) => t >= s.at),
    ghost = smooth((t - O.close) / 0.4);
  if (n >= 0 && t < O.close) {
    const s = S[n],
      a = t - s.at;
    stand(R, s.side, swing(a, n === 0), [0, 0, -0.012 * a]);
    arrive(
      R,
      s,
      V[s.of],
      a,
      zoomOf(n, t),
      n > 0 && { map: V[S[n - 1].of], look: PLACES[S[n - 1].of].look, zoom: zoomOf(n - 1, t) },
    );
    if (t < O.close - 0.4) corners(R, s.of, a);
  }
  if (t >= O.close && t < O.lines + 0.1) {
    // everything but the lens falls away into the dark, and the lens closes to the outside of the logo
    const a = t - O.close,
      s = S[4],
      k = inOut(a / 0.95),
      map = V[s.of],
      look = PLACES[s.of].look,
      zoom = zoomOf(4, t);
    stand(R, -1, 0.42 * smooth(a / 0.4) * (1 - inOut((a - 0.35) / 0.65)));
    for (const [i, [x, y, w, h]] of [
      [0, 0, 820, 620],
      [1180, -40, 780, 560],
      [-60, 560, 700, 560],
      [1240, 500, 720, 620],
      [560, -60, 640, 420],
      [620, 720, 720, 420],
    ].entries()) {
      const b = smooth((a - i * 0.03) / 0.75);
      if (b < 1)
        R.slab(
          { x, y, w, h },
          {
            map,
            look,
            zoom,
            c: 150,
            z: -0.1,
            off: [0, 0, -7 * b],
            lit: (1 - b) ** 1.6 * 0.9,
            lod: 3.4 * b,
            thick: 0.2,
            edge: 0.6 * b,
            alpha: 1,
          },
        );
    }
    const shut = clamp((a - 0.88) / 0.17) ** 2,
      q = M.closed,
      r = between(FULL, { x: q.x + 14, y: q.y + 14, w: q.w - 28, h: q.h - 28 }, k),
      h = Math.max(2, r.h * (1 - shut));
    if (shut < 1)
      R.slab(
        { x: r.x, y: r.y + (r.h - h) / 2, w: r.w, h },
        {
          map,
          look,
          zoom,
          c: Math.min(mix(0, q.c, k), h * 0.4),
          z: 0.4 * Math.sin(k * 3.14),
          thick: 0.2 * clamp(k * 4),
          shade: 0.5 * clamp(k * 4) * (1 - k),
          edge: clamp(k * 4),
        },
      );
  }
  if (t >= O.close - 0.4 && t < O.lines) {
    const k = inOut((t - O.close) / 0.95),
      come = out((t - O.close + 0.4) / 0.4);
    frame(
      R,
      between(INSET, M.closed, k),
      mix(100, M.closed.c, k),
      mix(58, LEG, k) * come,
      come,
      0.4 * Math.sin(k * 3.14),
    );
  }
  footing(ctx, n >= 0 ? 1 - ghost : 0);
  let glow = 0.42,
    m = t - O.metal;
  if (t >= O.lines && m < 0) {
    ctx.strokeStyle = "#fff";
    M.lines(ctx, (t - O.lines) / (O.fill - O.lines), smooth((t - O.fill) / (O.metal - O.fill)));
  }
  if (m >= 0) {
    const turn = smooth(m / 0.7) - smooth((m - 0.55) / 1.5),
      u = t - O.shine,
      drift = smooth((u - 0.2) / 2.2);
    R.cam.position.set(
      mix(0, 1.35, drift) - 0.42 * Math.max(0, u - 1) * drift,
      0.25 * drift,
      10 - 0.09 * Math.max(0, u),
    );
    R.cam.lookAt(0, 0.12 * drift, 0);
    const light = smooth((u + 0.05) / 0.9);
    R.put(
      { x: 260, y: -260, w: 1400, h: 1400 },
      { mode: 6, tint: [0.34, 0.2, 0.09], soft: 560, alpha: 0.24 * light, z: -14 },
    );
    for (const [i, [of, x, y, w, h, z]] of FAR.entries()) {
      const e = PLACES[of].eye,
        zoom = 0.62,
        mid = [x + w / 2, y + h / 2];
      R.slab(
        { x: x + Math.sin(t * 0.3 + i) * 10, y: y + Math.cos(t * 0.24 + i * 2) * 14, w, h },
        {
          map: V[of],
          look: PLACES[of].look,
          zoom,
          slip: [(e[0] - 960) * zoom + 960 - mid[0], (e[1] - 540) * zoom + 540 - mid[1]],
          c: w * 0.36,
          z,
          lod: 2.5 + 0.1 * -z,
          lit: 0.5 * light,
          thick: 0,
          edge: 0.55 * light,
        },
      );
    }
    dust(R, t, light);
    R.logo({
      h: 600,
      x: 960,
      y: 440,
      z: 0,
      yaw: -0.62 * turn + 0.05 * Math.sin((m - 2) * 0.55) * smooth((m - 1.2) / 1.5),
      pitch: 0.1 * turn,
      turn: -0.5 + m * 0.16 + 0.5 * turn,
      light: mix(0.75, 1.1, smooth((u + 0.3) / 0.6)),
      place: V.earth,
      gain: 0.34 * light,
      sweep: mix(-4.2, 3.4, smooth((u + 0.12) / 1.05)),
    });
    if (m < 0.2) {
      ctx.fillStyle = `rgb(255 255 255 / ${1 - smooth(m / 0.2)})`;
      ctx.fill(M.outline);
    }
    glow = 0.42 + 0.5 * smooth(u / 0.3) * (1 - smooth((u - 0.8) / 1.2));
  }
  S.forEach((s, i) => {
    const down = s.at + O.word,
      gone = i < 4 ? S[i + 1].at + 0.02 : O.close - 0.12;
    slot(ctx, small, t, i ? s.at + 0.32 : 0.1, down);
    slot(ctx, word(s.word, i === 4 ? 62 : 68), t, down + 0.2, gone);
  });
  slot(ctx, word("المجموعة الوثائقية", 60), t, O.name + 1.1, O.end + 1);
  return { glow, dark: smooth((t - O.end + 0.8) / 0.7), fall: 0.3, seed: t % 1 };
}
