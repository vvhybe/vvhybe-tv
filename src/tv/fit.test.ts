import { describe, expect, it } from "vitest";
import { fitStage } from "./fit";

describe("fitStage", () => {
  it("leaves a 1920×1080 window as it is", () => {
    expect(fitStage(1920, 1080)).toEqual({
      scale: 1,
      left: 0,
      top: 0,
      cut: { left: 0, top: 0, width: 1920, height: 1080 },
    });
  });

  it("fits the width of a taller window and centres the stage in its height", () => {
    const fit = fitStage(1280, 1024);
    expect(fit.scale).toBeCloseTo(2 / 3);
    expect(fit.left).toBeCloseTo(0);
    expect(fit.top).toBeCloseTo((1024 - 720) / 2);
  });

  it("fits the height of a wider window and centres the stage in its width", () => {
    const fit = fitStage(2400, 1080);
    expect(fit.scale).toBe(1);
    expect(fit.left).toBe(240);
    expect(fit.top).toBe(0);
  });

  it("is cut on whole pixels in any window, or what is under a layer would show along its edge", () => {
    for (const [w, h] of [
      [1920, 1080],
      [1920, 961],
      [1366, 768],
      [935, 963],
      [390, 844],
    ]) {
      const { scale, left, top, cut } = fitStage(w, h);
      for (const edge of Object.values(cut)) expect(Number.isInteger(edge)).toBe(true);
      // inside the stage, and never a whole pixel short of it
      const short = [
        cut.left - left,
        cut.top - top,
        left + 1920 * scale - (cut.left + cut.width),
        top + 1080 * scale - (cut.top + cut.height),
      ];
      for (const s of short) {
        expect(s).toBeGreaterThan(-1e-6);
        expect(s).toBeLessThan(1);
      }
    }
  });

  it("grows on a 4K television", () => {
    expect(fitStage(3840, 2160).scale).toBe(2);
  });
});
