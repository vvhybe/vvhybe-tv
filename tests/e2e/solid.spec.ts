import { expect, test } from "@playwright/test";

// What stands in metal in front of a cut (src/documentary/title/solid.ts), drawn by the page as the channel draws it.

test("a film's name stands alone, though the mark stood there before it", async ({ page }) => {
  await page.goto("/about/");
  const { ink, extra } = await page.evaluate(async () => {
    const path = "/src/documentary/title/solid.ts";
    const { createSolid } = (await import(path)) as typeof import("../../src/documentary/title/solid");
    const name = { text: "أسود", weight: 800, face: [1, 0.72, 0.4], rough: 0.3 } as const;
    const look = { yaw: 0, pitch: 0, rise: 0, sweep: 0, lit: 1 };
    const stage = () => {
      const canvas = document.createElement("canvas");
      return { canvas, solid: createSolid(canvas) };
    };
    const pixels = (canvas: HTMLCanvasElement) => {
      const copy = new OffscreenCanvas(480, 270).getContext("2d")!;
      copy.drawImage(canvas, 0, 0, 480, 270);
      return copy.getImageData(0, 0, 480, 270).data;
    };

    const fresh = stage();
    fresh.solid.name(name);
    fresh.solid.draw({ of: "title", far: 5, ...look });
    const alone = pixels(fresh.canvas);

    // as in the channel: its opening, with the mark, then the film; then a break, and the next film's trailer
    const used = stage();
    await used.solid.loadMark();
    used.solid.draw({ of: "mark", far: 5, ...look });
    used.solid.name(name);
    used.solid.draw({ of: "title", far: 5, ...look });
    const after = pixels(used.canvas);

    let ink = 0;
    let extra = 0;
    for (let i = 3; i < alone.length; i += 4) {
      if (alone[i] > 128) ink++;
      if (Math.abs(alone[i] - after[i]) > 24) extra++;
    }
    return { ink, extra };
  });
  expect(ink).toBeGreaterThan(1000);
  expect(extra).toBe(0);
});
