import { expect, test, type Page } from "@playwright/test";
import { LISTING } from "../../src/documentary/content/films";
import { TRAILERS } from "../../src/documentary/content/trailers";
import { momentsOf } from "../../src/studio/moments";
import { monitors } from "../../src/studio/monitors";
import { createProgramme } from "../../src/documentary/schedule/programme";

// The studio, which only development and `pnpm studio` have: the two channels as they are now, a menu of moments for a
// mouse or a remote, and each moment played by the channel itself, from its first second to its last, with YouTube faked and the server's time routed.

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const at = Date.UTC(2026, 11, 25, 20, 30);
const { kinds, trailers } = momentsOf(createProgramme(LISTING), at);

async function open(page: Page) {
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  const from = Date.now();
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc: at + Date.now() - from, offset: 0 } }));
  await page.goto("/studio/?tier=flat");
  await expect(card(page, "break")).toBeFocused(); // open, and listening to the remote
}
const card = (page: Page, id: string) => page.locator(`[data-moment="${id}"]`);
const film = (page: Page) => page.locator("[data-player] .yt-fake");

test("shows what each channel is showing, and what follows it", async ({ page }) => {
  await open(page);
  const now = monitors(at);
  for (const channel of ["kids", "documentary"] as const) {
    const monitor = page.locator(`[data-monitor=${channel}]`);
    await expect(monitor).toContainText(now[channel].on.name);
    for (const next of now[channel].next) await expect(monitor).toContainText(next.name);
    await expect(monitor).toHaveAttribute("href", `/${channel}/`);
  }
});

test("offers every kind of moment and every trailer, by its film's name", async ({ page }) => {
  await open(page);
  await expect(page.locator("[data-moment]")).toHaveCount(kinds.length + TRAILERS.length);
  for (const { id, title } of [...kinds, ...trailers]) await expect(card(page, id)).toContainText(title);
});

test("no name on a card is cut off below its line, where the dots of a last ي are", async ({ page }) => {
  await open(page);
  const cut = await page
    .locator("[data-moment] .truncate")
    .evaluateAll((lines) => lines.filter((l) => l.scrollHeight > l.clientHeight).map((l) => l.textContent));
  expect(cut).toEqual([]);
});

test("a remote goes from one to the next, right to left, and the one looked at is on the screen", async ({ page }) => {
  await open(page);
  await page.keyboard.press("ArrowRight");
  await expect(card(page, "break")).toBeFocused(); // the first: nothing before it
  await page.keyboard.press("ArrowLeft");
  await expect(card(page, "opening")).toBeFocused();
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowDown"); // past the end
  const last = card(page, trailers[trailers.length - 1].id);
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-studio] header")).not.toBeInViewport();
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowUp");
  await expect(page.locator("[data-studio] header")).toBeInViewport({ ratio: 1 });
});

test("a moment is readied out of sight without a sound, played with it, and leads back to its card", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await open(page);
  const now = kinds.find((k) => k.id === "now")!;
  await card(page, "now").click();
  await expect(page.locator("[data-cover]")).toContainText(now.title);
  await expect(page.locator("[data-cover]")).toHaveCSS("opacity", "1");
  await expect(page.locator("[data-cover]")).toHaveCSS("opacity", "0", { timeout: 12_000 });
  await expect(film(page)).toHaveAttribute("data-state", "1", { timeout: 6000 });
  await expect(film(page)).toHaveAttribute("data-muted", "false");
  const next = createProgramme(LISTING).at(now.to).film;
  await expect(film(page)).toHaveAttribute("data-video", next.video);
  await expect(page.locator("[data-reminder]")).toContainText(next.title);
  await expect(card(page, "now")).toBeFocused({ timeout: now.to - now.from });
});

test("the way out of a film is seen whole, after the last of that film", async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  await card(page, "leave").click();
  const spot = page.locator("[data-spot]");
  await expect(page.locator("[data-cover]")).toHaveCSS("opacity", "0", { timeout: 12_000 });
  await expect(spot).toBeHidden();
  await expect(film(page)).toHaveAttribute("data-state", "1");
  await expect(spot).toBeVisible({ timeout: 16_000 });
  await expect(page.locator("[data-cover]")).toHaveCSS("opacity", "0");
  await expect(card(page, "leave")).toBeFocused({ timeout: 10_000 });
});

test("Back leaves a moment for its card at any time, and the page for the door", async ({ page }) => {
  await open(page);
  const { id } = trailers[8];
  await card(page, id).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-cover]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card(page, id)).toBeFocused();
  await expect(card(page, id)).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-door]")).toBeVisible();
});
