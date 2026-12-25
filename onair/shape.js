// The lens: a frame with the logo's own four corners. Its left corners are square and its right corners are cut at
// the logo's slope, as the outside of the mark's two bowls are.
export const W = 1920,
  H = 1080,
  SLOPE = 279 / 319;
export const clamp = (x) => Math.max(0, Math.min(1, x));
export const out = (x) => 1 - (1 - clamp(x)) ** 4;
export const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const inOut = (x) => {
  x = clamp(x);
  return x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2;
};
export const mix = (a, b, k) => a + (b - a) * k;
/** A frame's cut corner, across: in the logo's proportion where it is tall, less where it is wide. */
export const corner = (w, h) => Math.min(w * 0.361, h * 0.36, 150);

export function lens(ctx, { x, y, w, h }, c = corner(w, h)) {
  const d = c * SLOPE;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + d);
  ctx.lineTo(x + w, y + h - d);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}
/** The four corners alone, drawn a little outside the picture, `leg` long. */
export function brackets(ctx, { x, y, w, h }, leg, c = corner(w, h)) {
  const d = c * SLOPE,
    r = x + w,
    b = y + h;
  ctx.beginPath();
  ctx.moveTo(x, y + leg);
  ctx.lineTo(x, y);
  ctx.lineTo(x + leg, y);
  ctx.moveTo(x, b - leg);
  ctx.lineTo(x, b);
  ctx.lineTo(x + leg, b);
  ctx.moveTo(r - c - leg * 0.6, y);
  ctx.lineTo(r - c, y);
  ctx.lineTo(r, y + d);
  ctx.lineTo(r, y + d + leg * 0.6);
  ctx.moveTo(r - c - leg * 0.6, b);
  ctx.lineTo(r - c, b);
  ctx.lineTo(r, b - d);
  ctx.lineTo(r, b - d - leg * 0.6);
}

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
/** The tiles round a lens: the same frame at many sizes, laid loosely over the whole picture, nearest the eye first. */
export function tiles(seed, [ex, ey]) {
  const r = seeded(seed * 7919 + 13);
  for (let i = 0; i < 5; i++) r();
  const list = [];
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 5; col++) {
      const tall = r() < 0.45,
        w = tall ? 250 + r() * 150 : 420 + r() * 260,
        h = tall ? 430 + r() * 230 : 250 + r() * 160;
      const cx = (col + 0.5 + (r() - 0.5) * 0.7) * (W / 5),
        cy = (row + 0.5 + (r() - 0.5) * 0.6) * (H / 3);
      list.push({
        x: cx - w / 2,
        y: cy - h / 2,
        w,
        h,
        slip: (r() - 0.5) * 2,
        dim: 0.3 + r() * 0.45,
        far: Math.hypot((cx - ex) / 1.5, cy - ey) + r() * 240,
      });
    }
  list.sort((a, b) => a.far - b.far);
  list.forEach((t, i) => (t.turn = i / (list.length - 1)));
  return list;
}
export const grown = ({ x, y, w, h }, k) => ({
  x: x + (w * (1 - k)) / 2,
  y: y + (h * (1 - k)) / 2,
  w: w * k,
  h: h * k,
});
