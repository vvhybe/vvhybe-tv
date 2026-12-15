import { expect, test, type Page } from "@playwright/test";

type Box = [x: number, y: number, w: number, h: number];

// counts silver and ink pixels in parts of a screenshot, decoded by the page itself
async function colours(page: Page, regions: Record<string, Box>) {
  const png = (await page.screenshot()).toString("base64");
  return page.evaluate(
    async ({ png, regions }) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const g = new OffscreenCanvas(bmp.width, bmp.height).getContext("2d")!;
      g.drawImage(bmp, 0, 0);
      const out: Record<string, { silver: number; ink: number }> = {};
      for (const [name, [x, y, w, h]] of Object.entries(regions)) {
        const d = g.getImageData(x, y, w, h).data;
        let silver = 0;
        let ink = 0;
        for (let i = 0; i < d.length; i += 4) {
          const [r, gr, b] = [d[i], d[i + 1], d[i + 2]];
          if (Math.min(r, gr, b) > 150 && Math.max(r, gr, b) - Math.min(r, gr, b) < 40) silver++;
          if (b > 90 && b > r + 50) ink++;
        }
        out[name] = { silver, ink };
      }
      return out;
    },
    { png, regions },
  );
}

test.describe("the stage", () => {
  test("draws the silver mark on its floor of zeros and ones", async ({ page }) => {
    await page.goto("/?stage=drop@4");
    await page.locator("body[data-ready]").waitFor();
    const c = await colours(page, { mark: [760, 200, 400, 600], floor: [0, 780, 1920, 300] });
    expect(c.mark.silver).toBeGreaterThan(1000);
    expect(c.floor.ink).toBeGreaterThan(1000);
  });

  test("stands the mark on the floor between two shows of a break", async ({ page }) => {
    await page.goto("/?stage=break@22.7");
    await page.locator("body[data-ready]").waitFor();
    const c = await colours(page, { mark: [660, 100, 600, 800] });
    expect(c.mark.silver).toBeGreaterThan(500);
  });

  test("draws the mark flat where WebGL can't, in the same place", async ({ page }) => {
    await page.goto("/?stage=drop@4&tier=flat");
    await page.locator("body[data-ready]").waitFor();
    const box = (await page.locator("[data-mark]").boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - 960)).toBeLessThan(120);
    expect(box.height).toBeGreaterThan(200);
    expect(box.height).toBeLessThan(800);
  });
});
