import { expect, test, type Page } from "@playwright/test";

// A pointer that lies still over a channel, on the built site: a television's is huge, and there is nowhere to put it.

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const at = Date.UTC(2026, 11, 26, 18, 20); // both channels in the middle of something

async function open(page: Page, path: string) {
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  const from = Date.now();
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc: at + Date.now() - from, offset: 0 } }));
  await page.goto(`${path}?tier=flat`);
}
/** The pointer as it shows at this place, over whatever is there. */
const pointerAt = (page: Page, x: number, y: number) =>
  page.evaluate(([px, py]) => getComputedStyle(document.elementFromPoint(px, py)!).cursor, [x, y]);

for (const path of ["/kids/", "/documentary/"])
  test(`over ${path} it goes when it rests, and comes back when it moves`, async ({ page }) => {
    await open(page, path);
    await page.locator("body[data-ready]").waitFor();
    await page.mouse.click(400, 300); // sound, and the whole screen
    expect(await pointerAt(page, 400, 300)).not.toBe("none");
    await expect.poll(() => pointerAt(page, 400, 300), { timeout: 6000 }).toBe("none");
    expect(await pointerAt(page, 1100, 650)).toBe("none"); // wherever on the screen
    await page.waitForTimeout(1500); // the channel goes on under it, and it stays away
    expect(await pointerAt(page, 400, 300)).toBe("none");
    await page.mouse.move(430, 320);
    expect(await pointerAt(page, 430, 320)).not.toBe("none");
  });

test("at the door it stays, for there is something to point at", async ({ page }) => {
  await open(page, "/kids/");
  await page.locator("body[data-ready]").waitFor();
  await expect.poll(() => pointerAt(page, 400, 300), { timeout: 6000 }).toBe("none");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-side=kids]")).toBeVisible();
  await page.waitForTimeout(3000);
  expect(await pointerAt(page, 400, 300)).not.toBe("none");
});
