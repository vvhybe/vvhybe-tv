import { describe, expect, it } from "vitest";
import { fitStage } from "./fit";

describe("fitStage", () => {
  it("leaves a 1920×1080 window as it is", () => {
    expect(fitStage(1920, 1080)).toEqual({ scale: 1, left: 0, top: 0 });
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

  it("grows on a 4K television", () => {
    expect(fitStage(3840, 2160).scale).toBe(2);
  });
});
