import { describe, expect, it } from "vitest";
import { written } from "./written";

/** the part of a box `w` wide in type of `em` that the clip lets through: how far past it on each side */
const seen = (p: number, w = 600, em = 124) => {
  const m = /^inset\((\S+)em (\S+)em (\S+)em calc\((\S+)% \+ (\S+)em\)\)$/.exec(written(p))!;
  const [top, right, bottom, share, more] = m.slice(1).map(Number);
  return { top: -top * em, right: -right * em, bottom: -bottom * em, left: -((share / 100) * w + more * em) };
};

describe("written", () => {
  it("shows nothing before the writing starts, not even a letter's overhang", () => {
    const { left, right } = seen(0);
    expect(600 + left + right).toBeCloseTo(0);
  });

  it("goes from right to left", () => {
    expect(seen(0.25).left).toBeLessThan(seen(0.5).left);
    expect(seen(0.25).right).toBe(seen(0.5).right);
  });

  it("leaves a written name its overhang: this hand reaches past its own box on every side", () => {
    for (const side of Object.values(seen(1))) expect(side).toBeGreaterThan(20);
  });
});
