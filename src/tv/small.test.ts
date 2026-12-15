import { describe, expect, it } from "vitest";
import { ONAIR, SMALL, type Rect } from "../break/timeline";
import { MIN_PX } from "../player/youtube";
import { breakMode, CREDITS, creditsRect, smallMode } from "./small";

describe("small screens", () => {
  it("plays everything at 0.45 and up, cuts below, and stays off under 0.21", () => {
    expect(smallMode(0.45)).toBe("full");
    expect(smallMode(1)).toBe("full");
    expect(smallMode(0.44)).toBe("cuts");
    expect(smallMode(0.21)).toBe("cuts");
    expect(smallMode(0.2)).toBe("too-small");
  });

  it("keeps the credits' player in its on-air place when it cuts", () => {
    expect(CREDITS).toEqual([96, 318, 896, 504]);
    expect(creditsRect("full")).toEqual(CREDITS);
    expect(creditsRect("cuts")).toEqual(ONAIR);
  });

  it("never puts the player under 200 real px, down to each mode's smallest scale", () => {
    const least = ([, , w, h]: Rect, scale: number) => Math.min(w, h) * scale;
    for (const place of [ONAIR, CREDITS, SMALL]) expect(least(place, 0.45)).toBeGreaterThanOrEqual(MIN_PX);
    expect(least(creditsRect("cuts"), 0.21)).toBeGreaterThanOrEqual(MIN_PX);
  });

  it("the break cuts wherever the screen does", () => {
    for (const s of [1, 0.45, 0.44, 0.21, 0.2]) expect(breakMode(s)).toBe(smallMode(s) === "full" ? "full" : "cuts");
  });
});
