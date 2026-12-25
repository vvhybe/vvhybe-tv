// The logo's four strokes, drawn outwards from the lens's corners, wherever it stands.
import { MARK_PATH, MARK_STROKES, MARK_W, MARK_H } from "../src/mark/mark.ts";
import { clamp, inOut, mix } from "./shape.js";
export const LEG = 34;
/** The logo, `h` high, its middle at x, y: `closed` is the lens that is the outside of its two bowls. */
export function mark({ h, x, y }) {
  const K = h / MARK_H,
    px = ([u, v]) => [x + (u - MARK_W / 2) * K, y + (v - MARK_H / 2) * K],
    [a, b] = [px([486, 119]), px([1329, 2808])],
    closed = { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1], c: 319 * K },
    leg = (LEG * h) / 600;
  const [bowl, vee, slash, stem] = MARK_STROKES.map((s) => {
    const p = s.map(px),
      at = [0];
    for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return { p, at, all: at.at(-1) };
  });
  const seeds = [
    { s: bowl, a: bowl.at[1] - leg, b: bowl.at[1] + leg, A: 0, B: (bowl.at[1] + bowl.at[2]) / 2, from: 0, to: 0.55 },
    {
      s: bowl,
      a: bowl.at[2] - leg * 0.6,
      b: bowl.at[3] + leg * 0.6,
      A: (bowl.at[1] + bowl.at[2]) / 2,
      B: bowl.all,
      from: 0,
      to: 0.5,
    },
    {
      s: slash,
      a: slash.at[2] - leg,
      b: slash.at[2] + leg,
      A: 0,
      B: (slash.at[2] + slash.at[3]) / 2,
      from: 0,
      to: 0.85,
    },
    {
      s: slash,
      a: slash.at[3] - leg * 0.6,
      b: slash.at[4] + leg * 0.6,
      A: (slash.at[2] + slash.at[3]) / 2,
      B: slash.all,
      from: 0,
      to: 0.5,
    },
    { s: vee, a: vee.at[1], b: vee.at[1], A: 0, B: vee.all, from: 0.2, to: 0.8 },
    { s: stem, a: 0, b: 0, A: 0, B: stem.all, from: 0.6, to: 1 },
  ];
  const trace = (ctx, s, from, to) => {
    const at = (d) => {
      let i = 1;
      while (i < s.at.length - 1 && s.at[i] < d) i++;
      const k = (d - s.at[i - 1]) / (s.at[i] - s.at[i - 1]);
      return [mix(s.p[i - 1][0], s.p[i][0], k), mix(s.p[i - 1][1], s.p[i][1], k)];
    };
    ctx.moveTo(...at(from));
    s.at.forEach((d, i) => {
      if (d > from && d < to) ctx.lineTo(...s.p[i]);
    });
    ctx.lineTo(...at(to));
  };
  const outline = new Path2D();
  outline.addPath(new Path2D(MARK_PATH), new DOMMatrix([K, 0, 0, K, x - (MARK_W / 2) * K, y - (MARK_H / 2) * K]));
  /** The lines, `k` of the way from the lens's corners to the whole logo, `fill` of the way from a hair to their true width. */
  const lines = (ctx, k, fill) => {
    ctx.beginPath();
    for (const g of seeds) {
      const e = inOut(clamp((k - g.from) / (g.to - g.from)));
      if (g.a === g.b && e <= 0) continue;
      trace(ctx, g.s, mix(g.a, g.A, e), mix(g.b, g.B, e));
    }
    ctx.lineWidth = mix(3, 184 * K, fill);
    ctx.lineJoin = fill > 0 ? "round" : "miter";
    ctx.lineCap = fill > 0 ? "round" : "butt";
    ctx.stroke();
  };
  return { closed, leg, outline, lines, px };
}
