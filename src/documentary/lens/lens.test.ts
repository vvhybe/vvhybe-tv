import { describe, expect, it } from "vitest";
import { joining } from "../cut/joining";
import { BOWL, placeOf } from "./lens";

/** Where the bowl stands on the stage, from its middle. */
function bowl(look: { near: number; into: number }) {
  const { x, y, k } = placeOf(look);
  return { x: BOWL.x * k + x, y: BOWL.y * k + y, w: BOWL.w * k, h: BOWL.h * k };
}

describe("the way in through the lens", () => {
  it("keeps the mark where it is while it waits, coming only a little nearer", () => {
    const at = [1, 6, 30].map((t) => bowl(joining(t, null).lens!));
    for (const b of at) expect([b.x, b.y]).toEqual([expect.closeTo(BOWL.x, 5), expect.closeTo(BOWL.y, 5)]);
    expect(at[2].w / BOWL.w).toBeLessThan(1.06);
  });

  it("is shut until the film plays, and open before it goes in", () => {
    expect(joining(5, null).lens!.open).toBe(0);
    expect(joining(5, 0.7).lens!.open).toBe(1);
    expect(joining(5, 0.5).lens!.into).toBe(0);
  });

  it("goes in by the bowl, until the bowl is wider than the screen, and then there is only the film", () => {
    let last = 0;
    for (let r = 0.6; r < 1.9; r += 0.05) {
      const { near } = joining(5, r).lens!;
      expect(near).toBeGreaterThanOrEqual(last);
      last = near;
    }
    const { x, y, w } = bowl(joining(5, 1.88).lens!);
    expect(Math.hypot(x, y)).toBeLessThan(1);
    expect(w).toBeGreaterThan(1920);
    expect(joining(5, 1.9).lens).toBeUndefined();
  });
});
