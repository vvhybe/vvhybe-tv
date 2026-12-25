// What the pieces share: how a place arrives (its picture in plates, each at its own depth, that only make one picture from
// where we end up standing), the lens's corners, and the slot at the bottom where the logo drops and a word rises.
import { W, H, clamp, out, smooth, inOut, mix, tiles, grown } from "./shape.js";
import { LEG } from "./mark.js";
import { MARK_PATH, MARK_W, MARK_H } from "../src/mark/mark.ts";
import { PLACES } from "./film.js";
export const FULL = { x: -8, y: -8, w: W + 16, h: H + 16 },
  INSET = { x: 78, y: 62, w: W - 156, h: H - 124 },
  OPEN = 0.55,
  OPENED = 1.5;
const SPAN = 0.45,
  LINE = 938,
  SMALL = new Path2D(MARK_PATH);
export const between = (a, b, k) => ({
  x: mix(a.x, b.x, k),
  y: mix(a.y, b.y, k),
  w: mix(a.w, b.w, k),
  h: mix(a.h, b.h, k),
});
const start = (eye) => ({ x: eye[0] - 165, y: Math.min(eye[1] - 260, 200), w: 330, h: 520 });
/** How far to the side we stand, `a` seconds after a place begins to come: away, and back to the one spot from which it is whole. */
export const swing = (a, first) =>
  first ? 1 - inOut((a - 0.05) / 1.35) : smooth(a / 0.55) * (1 - inOut((a - 0.4) / 1.05));
export const stand = (R, side, k, extra = [0, 0, 0]) => {
  R.cam.position.set(side * 4.3 * k + extra[0], 0.85 * k + extra[1], 10 - 1.1 * k + extra[2]);
  R.cam.lookAt(extra[0] * 0.6, extra[1] * 0.6, -0.4 * k);
};

const sets = new Map();
export function arrive(R, { of, seed, side, slip = [0, 0] }, map, a, zoom, last) {
  const P = PLACES[of],
    key = of + seed,
    look = P.look,
    list =
      sets.get(key) ??
      (sets.set(
        key,
        tiles(seed, P.eye)
          .map((t, i) => ({ ...t, z: -2.6 + 5.2 * ((i * 0.618 + seed * 0.37) % 1) }))
          .sort((p, q) => p.z - q.z),
      ),
      sets.get(key));
  if (last && a < OPENED) {
    const k = smooth(a / 1.15);
    R.slab(FULL, {
      map: last.map,
      slip: [0, 0],
      look: last.look,
      zoom: last.zoom,
      c: 150 * k,
      z: 0,
      off: [-side * 0.8 * k, 0, -5.5 * k],
      lit: mix(1, 0.2, smooth(a / 0.8)),
      lod: 3.2 * smooth((a - 0.1) / 0.8),
      thick: 0.3 * clamp(k * 8),
      edge: k,
    });
  }
  if (a >= OPENED) return void R.put(FULL, { map, look, zoom, slip });
  const k = inOut((a - OPEN) / (OPENED - OPEN)),
    b0 = a - 0.12,
    from = grown(start(P.eye), mix(0.8, 1.06, out(b0 / 0.5))),
    lensZ = mix(1.9, 0, k);
  const tile = (t) => {
    const b = a - t.turn * SPAN;
    if (b <= 0) return;
    const g = out(b / 0.85);
    R.slab(grown(t, 1.04), {
      map,
      look,
      zoom,
      slip,
      c: Math.min(t.w * 0.361, t.h * 0.36, 150),
      z: t.z,
      off: [side * (2.6 + t.slip) * (1 - g), t.slip * 1.6 * (1 - g), 6 * (1 - g)],
      ry: -side * 0.95 * (1 - g),
      rx: t.slip * 0.35 * (1 - g),
      lod: 4.2 * (1 - g),
      alpha: clamp(b / 0.12),
      lit: mix(t.dim * 0.7, Math.min(1, t.dim + 0.38), smooth(b / 0.8)),
      thick: 0.16,
      shade: 0.5,
      edge: 1 - k,
    });
  };
  for (const t of list) tile(t);
  if (b0 > 0)
    R.slab(between(from, FULL, k), {
      map,
      look,
      zoom,
      slip,
      c: mix(119, 0, smooth((k - 0.45) / 0.55)),
      z: lensZ,
      off: [0, 0, 2.5 * (1 - out(b0 / 0.6))],
      alpha: clamp(b0 / 0.1),
      thick: 0.2 * (1 - k),
      shade: 0.75 * (1 - k),
      edge: 1 - k,
    });
}
/** The lens's corners, standing a little in front of the picture they frame. */
export function corners(R, of, a) {
  const b = a - 0.2;
  if (b <= 0 || a > OPENED + 0.8) return;
  const k = inOut((a - OPEN) / (OPENED - OPEN)),
    f = grown(start(PLACES[of].eye), mix(0.8, 1.06, out((a - 0.12) / 0.5))),
    away = mix(80, 18, out(b / 0.4)),
    leave = smooth((a - OPENED - 0.3) / 0.45);
  R.put(between({ x: f.x - away, y: f.y - away, w: f.w + 2 * away, h: f.h + 2 * away }, INSET, k), {
    mode: 7,
    c: mix(125, 100, k),
    leg: mix(LEG, 58, k) * (1 - leave),
    alpha: clamp(b / 0.12) * (1 - leave),
    tint: [1, 1, 1],
    z: mix(2.7, 0, k),
  });
}
export const frame = (R, r, c, leg, alpha = 1, z = 0) => R.put(r, { mode: 7, c, leg, alpha, tint: [1, 1, 1], z });

/** The slot at the bottom: whatever is in it falls behind the line, faster and faster; what follows rises from the same line and settles. */
export const slot = (ctx, what, t, inAt, outAt) => {
  if (t < inAt || t > outAt + 0.3) return;
  const y = t < outAt ? (1 - out((t - inAt) / 0.62)) * 170 : clamp((t - outAt) / 0.28) ** 2.3 * 190;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, LINE);
  ctx.clip();
  ctx.translate(0, y);
  what(ctx);
  ctx.restore();
};
export const small = (ctx) => {
  const k = 150 / MARK_H;
  ctx.translate(W / 2 - (MARK_W * k) / 2, 846 - 75);
  ctx.scale(k, k);
  ctx.fillStyle = "#fff";
  ctx.fill(SMALL);
};
export const word =
  (s, size = 68, y = 884) =>
  (ctx) => {
    ctx.font = `500 ${size}px "Alexandria Variable"`;
    ctx.textAlign = "center";
    ctx.direction = "rtl";
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgb(0 0 0 / .5)";
    ctx.shadowBlur = 26;
    ctx.fillText(s, W / 2, y);
  };
export const footing = (ctx, k) => {
  if (k <= 0) return;
  const g = ctx.createLinearGradient(0, 640, 0, H);
  g.addColorStop(0, "rgb(0 0 0 / 0)");
  g.addColorStop(1, `rgb(0 0 0 / ${0.62 * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 640, W, H - 640);
};
/** Dust in the light, some near, some far: those far from the logo's own depth are out of focus. */
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646,
  r = seeded(4021),
  MOTES = Array.from({ length: 90 }, () => [r() * W, r() * H, -7 + r() * 14, r(), r() * 6.28]);
export function dust(R, t, k, tint = [1, 0.86, 0.68]) {
  if (k <= 0) return;
  for (const [x, y, z, s, p] of MOTES) {
    const far = Math.abs(z) / 7,
      d = 1.6 + s * 2.4;
    R.put(
      { x: x + Math.sin(t * 0.21 + p) * 34 + t * (6 + 8 * s), y: y + Math.cos(t * 0.17 + p) * 26 - t * 5, w: d, h: d },
      {
        mode: 6,
        tint,
        z,
        soft: 1 + far * 15,
        alpha: k * (0.55 + 0.45 * Math.sin(t * 0.9 + p)) * mix(0.55, 0.07, Math.sqrt(far)),
      },
    );
  }
}
