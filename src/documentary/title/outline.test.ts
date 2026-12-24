import { describe, expect, it } from "vitest";
import { area, holds, outline, shapesOf, thin } from "./outline";

/** A disc of radius r at x, y, its edge soft over a pixel as a browser draws it. */
const disc = (x: number, y: number, r: number) => (i: number, j: number) =>
  255 * Math.min(1, Math.max(0, r + 0.5 - Math.hypot(i + 0.5 - x, j + 0.5 - y)));

describe("outline", () => {
  it("puts its points where the edge truly is, not on the pixels", () => {
    const [loop, ...more] = outline(disc(30, 30, 20), 60, 60);
    expect(more).toHaveLength(0);
    for (const [x, y] of loop) expect(Math.abs(Math.hypot(x - 30, y - 30) - 20)).toBeLessThan(0.15);
    expect(Math.abs(area(loop))).toBeGreaterThan(0.97 * Math.PI * 400);
    expect(Math.abs(area(loop))).toBeLessThan(1.03 * Math.PI * 400);
  });

  it("closes the line of a shape that touches the picture's side", () => {
    const loops = outline(disc(0, 30, 20), 60, 60);
    expect(loops).toHaveLength(1);
  });

  it("gives a hole to the smallest shape round it", () => {
    const ring = (i: number, j: number) => disc(40, 40, 30)(i, j) - disc(40, 40, 18)(i, j);
    const eye = (i: number, j: number) => ring(i, j) + disc(40, 40, 10)(i, j) - disc(40, 40, 5)(i, j);
    const shapes = shapesOf(outline(eye, 80, 80));
    expect(shapes).toHaveLength(2);
    const [large, small] = shapes.sort((a, b) => Math.abs(area(b.outer)) - Math.abs(area(a.outer)));
    expect(large.holes).toHaveLength(1);
    expect(small.holes).toHaveLength(1);
    expect(Math.abs(area(large.holes[0]))).toBeGreaterThan(Math.abs(area(small.holes[0])));
  });

  it("finds nothing in an empty picture", () => {
    expect(shapesOf(outline(() => 0, 20, 20))).toEqual([]);
  });
});

describe("thin", () => {
  it("keeps the line within the distance it is given, with far fewer points", () => {
    const [loop] = outline(disc(100, 100, 80), 200, 200);
    const less = thin(loop, 0.3);
    expect(less.length).toBeLessThan(loop.length / 4);
    expect(Math.abs(area(less))).toBeGreaterThan(0.99 * Math.abs(area(loop)));
    expect(holds(less, [100, 100])).toBe(true);
    expect(holds(less, [5, 5])).toBe(false);
  });
});
