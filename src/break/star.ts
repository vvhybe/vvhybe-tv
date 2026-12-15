// His star on the week's pick: a star the way a child's sticker has it, drawn round its outline by hand, a little
// uneven, ending past where it began. In a viewBox of -24 -24 48 48.
export function starPath(seed = 11): string {
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pts = Array.from({ length: 10 }, (_, k) => {
    const a = ((-90 + k * 36 + (rnd() - 0.5) * 6) * Math.PI) / 180;
    const r = (k % 2 ? 9 : 21) * (1 + (rnd() - 0.5) * 0.12);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const end = [pts[0][0] + (pts[1][0] - pts[0][0]) * 0.3, pts[0][1] + (pts[1][1] - pts[0][1]) * 0.3];
  return "M" + [...pts, pts[0], end].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");
}
