// The outline of anything painted, read off its soft edge: marching squares, with each point placed where the edge
// truly crosses, so that letters traced from a canvas come out as clean as they were drawn. The browser joins the
// Arabic letters; this only follows them.
export type Point = readonly [number, number];
export type Loop = Point[];

/** How covered the pixel at x, y is, 0 to 255; nothing outside the picture. */
export type Cover = (x: number, y: number) => number;
const EDGE = 127.5;

/** For each way a square of four pixels can be covered, the sides its edge comes in by and goes out by. */
const TURN: Record<number, [string, string][]> = {
  1: [["l", "b"]],
  2: [["b", "r"]],
  3: [["l", "r"]],
  4: [["r", "t"]],
  5: [
    ["l", "t"],
    ["r", "b"],
  ],
  6: [["b", "t"]],
  7: [["l", "t"]],
  8: [["t", "l"]],
  9: [["t", "b"]],
  10: [
    ["t", "r"],
    ["b", "l"],
  ],
  11: [["t", "r"]],
  12: [["r", "l"]],
  13: [["r", "b"]],
  14: [["b", "l"]],
};

/** Every closed line round what covers a w × h picture; the ones round holes run the other way. */
export function outline(cover: Cover, w: number, h: number, least = 12): Loop[] {
  const at: Cover = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : cover(x, y));
  const W = w + 2;
  // the grid's sides are numbered: along the top of square i, j (0), or down its left (1)
  const side = (i: number, j: number, down: 0 | 1) => (j * W + i) * 2 + down;
  const next = new Map<number, number>();
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const n =
        (at(i - 1, j - 1) > 127 ? 8 : 0) +
        (at(i, j - 1) > 127 ? 4 : 0) +
        (at(i, j) > 127 ? 2 : 0) +
        (at(i - 1, j) > 127 ? 1 : 0);
      if (n === 0 || n === 15) continue;
      const sides: Record<string, number> = {
        t: side(i, j, 0),
        b: side(i, j + 1, 0),
        l: side(i, j, 1),
        r: side(i + 1, j, 1),
      };
      for (const [a, b] of TURN[n]) next.set(sides[a], sides[b]);
    }

  const pointOn = (k: number): Point => {
    const down = k & 1;
    const n = k >> 1;
    const i = n % W;
    const j = (n - i) / W;
    const p = at(i - 1, j - 1);
    const q = down ? at(i - 1, j) : at(i, j - 1);
    const f = (EDGE - p) / (q - p);
    return down ? [i - 0.5, j - 0.5 + f] : [i - 0.5 + f, j - 0.5]; // a pixel's cover is its middle's
  };

  const loops: Loop[] = [];
  while (next.size) {
    const first = next.keys().next().value!;
    const loop: Loop = [];
    let k: number | undefined = first;
    do {
      const to: number | undefined = next.get(k);
      if (to === undefined) break;
      next.delete(k);
      loop.push(pointOn(k));
      k = to;
    } while (k !== first);
    if (loop.length > least) loops.push(loop);
  }
  return loops;
}

/** The loop without the points it can do without: none it loses was further than `off` from what is left. */
export function thin(loop: Loop, off: number): Loop {
  const n = loop.length;
  const ring = [...loop, loop[0]];
  const far = (i: number) => Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]);
  let opposite = 0;
  for (let i = 1; i < n; i++) if (far(i) > far(opposite)) opposite = i;
  const keep = new Set([0, opposite]);
  const spans = [
    [0, opposite],
    [opposite, n],
  ];
  while (spans.length) {
    const [a, b] = spans.pop()!;
    const [ax, ay] = ring[a];
    const dx = ring[b][0] - ax;
    const dy = ring[b][1] - ay;
    const length = Math.hypot(dx, dy);
    let worst = off;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const x = ring[i][0] - ax;
      const y = ring[i][1] - ay;
      const d = length > 1 ? Math.abs(x * dy - y * dx) / length : Math.hypot(x, y);
      if (d > worst) {
        worst = d;
        at = i;
      }
    }
    if (at > 0) {
      keep.add(at);
      spans.push([a, at], [at, b]);
    }
  }
  return loop.filter((_, i) => keep.has(i));
}

/** Its area, negative when it runs the other way round. */
export const area = (loop: Loop) =>
  loop.reduce((sum, [x, y], i) => {
    const [u, v] = loop[(i + 1) % loop.length];
    return sum + x * v - u * y;
  }, 0) / 2;

export function holds(loop: Loop, [x, y]: Point) {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [a, b] = loop[i];
    const [u, v] = loop[j];
    if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) inside = !inside;
  }
  return inside;
}

/** Loops sorted into shapes: each outer line with the holes that are in it and in nothing smaller. */
export function shapesOf(loops: Loop[]): { outer: Loop; holes: Loop[] }[] {
  if (!loops.length) return [];
  const largest = loops.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b));
  const way = Math.sign(area(largest));
  const shapes = loops.filter((l) => Math.sign(area(l)) === way).map((outer) => ({ outer, holes: [] as Loop[] }));
  for (const hole of loops) {
    if (Math.sign(area(hole)) === way) continue;
    const round = shapes
      .filter((s) => holds(s.outer, hole[0]))
      .sort((a, b) => Math.abs(area(a.outer)) - Math.abs(area(b.outer)))[0];
    round?.holes.push(hole);
  }
  return shapes;
}
