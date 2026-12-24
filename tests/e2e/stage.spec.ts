import { expect, test } from "@playwright/test";

test.describe("the stage", () => {
  test("fills a 16:9 window whole", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/kids/");
    const box = await page.locator("#tv").boundingBox();
    expect(box).toEqual({ x: 0, y: 0, width: 1280, height: 720 });
  });

  test("keeps 16:9 in a square window, centred, with black round it", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1000 });
    await page.goto("/kids/");
    const box = await page.locator("#tv").boundingBox();
    expect(box?.width).toBeCloseTo(1000);
    expect(box?.height).toBeCloseTo(562.5);
    expect(box?.y).toBeCloseTo((1000 - 562.5) / 2);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect.poll(async () => (await page.locator("#tv").boundingBox())?.width).toBeCloseTo(1920);
  });
});
