import { describe, expect, it } from "vitest";
import { pickTier } from "./tier";

const gl = {} as WebGL2RenderingContext;

describe("the stage's tier", () => {
  it("plays flat without WebGL", () => {
    expect(pickTier(null)).toBe("flat");
  });

  it("plays flat under 30 frames a second, lighter under 45, whole above", () => {
    expect(pickTier(gl, 24)).toBe("flat");
    expect(pickTier(gl, 40)).toBe("lite");
    expect(pickTier(gl, 58)).toBe("full");
  });

  it("starts whole until the frame rate is measured", () => {
    expect(pickTier(gl)).toBe("full");
  });
});
