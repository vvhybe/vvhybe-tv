import { describe, expect, it } from "vitest";
import { doorLayout, towards } from "./layout";

describe("the door", () => {
  it("gives the channel looked at more of the screen", () => {
    const kids = doorLayout(false, { focus: "kids", chosen: null });
    const docs = doorLayout(false, { focus: "documentary", chosen: null });
    expect(kids.seam).toBeLessThan(960); // the children's side is the right one
    expect(docs.seam).toBeGreaterThan(960);
    expect(doorLayout(true, { focus: "kids", chosen: null }).seam).toBeGreaterThan(960); // and the top one
  });

  it("clears the screen for the channel chosen, corners and all, and brings it to the middle", () => {
    const slant = Math.tan((7 * Math.PI) / 180) * 540;
    const kids = doorLayout(false, { focus: "kids", chosen: "kids" });
    const docs = doorLayout(false, { focus: "documentary", chosen: "documentary" });
    expect(kids.seam).toBeLessThan(-slant);
    expect(docs.seam).toBeGreaterThan(1920 + slant);
    expect(kids.middle.kids).toBe(960);
    expect(docs.middle.documentary).toBe(960);
  });

  it("follows the arrows the way the screen is laid out, wide or tall", () => {
    expect(["ArrowRight", "ArrowUp"].map(towards)).toEqual(["kids", "kids"]);
    expect(["ArrowLeft", "ArrowDown"].map(towards)).toEqual(["documentary", "documentary"]);
    expect(towards("Enter")).toBeNull();
  });
});
