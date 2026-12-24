import { expect, test, type Page } from "@playwright/test";
import { SCHEDULE } from "../../src/content/schedule";
import { LISTING } from "../../src/documentary/content/films";
import { createProgramme } from "../../src/documentary/schedule/programme";
import { airing } from "../../src/schedule/resolve";

// The door, on the built site: two channels, chosen with a remote, a mouse or a finger, and left with Back.

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const at = Date.UTC(2026, 11, 14, 13, 50);
const onKids = airing(SCHEDULE, at)!;
const onDocumentary = createProgramme(LISTING).at(at).film;

async function open(page: Page, path = "/?tier=flat") {
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  const from = Date.now();
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc: at + Date.now() - from, offset: 0 } }));
  await page.goto(path);
  if (path.startsWith("/?")) await expect(side(page, "kids")).toBeFocused(); // open, and listening to the remote
}
const side = (page: Page, name: "kids" | "documentary") => page.locator(`[data-side=${name}]`);

test("opens on the children's channel looked at, each side saying what is on", async ({ page }) => {
  await open(page);
  await expect(side(page, "kids")).toHaveAttribute("data-looked");
  await expect(side(page, "kids")).toContainText(onKids.show.name);
  await expect(side(page, "documentary")).toContainText("القناة الوثائقية");
  // the film's name apart from the word before it: with no space there, Arabic would join the two
  await expect(side(page, "documentary")).toContainText(new RegExp(`\\S ${onDocumentary.title}`));
});

test("a remote's arrows look at a channel and OK opens it, its sound on with that same key", async ({ page }) => {
  await open(page);
  await page.keyboard.press("ArrowLeft");
  await expect(side(page, "documentary")).toHaveAttribute("data-looked");
  await expect(side(page, "kids")).not.toHaveAttribute("data-looked");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/kids\/\?tier=flat$/);
  await page.locator("body[data-ready]").waitFor();
  await expect(page.locator("[data-sound-hint]")).toBeHidden();
  await expect(page.locator("[data-player] .yt-fake")).toHaveAttribute("data-muted", "false");
});

test("a mouse looks at the side it moves to, and only when it moves", async ({ page }) => {
  await page.mouse.move(100, 300); // lying on the documentaries' side before the door opens
  await open(page);
  await expect(side(page, "kids")).toHaveAttribute("data-looked");
  await page.mouse.move(140, 320);
  await expect(side(page, "documentary")).toHaveAttribute("data-looked");
  await expect(side(page, "documentary")).toBeFocused(); // what is lit is what OK opens
});

test("Back leaves a channel for the door, on the side it was left by", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Enter");
  await page.locator("body[data-ready]").waitFor();
  await page.keyboard.press("Escape");
  await expect(side(page, "kids")).toBeFocused();
  await expect(page).toHaveURL(/\/\?tier=flat$/);
  await expect(page.locator(".yt-fake")).toHaveCount(0); // nothing plays on behind it
});

test("a channel opened by its own address waits for a key for its sound, and Back leads to the door", async ({
  page,
}) => {
  await open(page, "/kids/?tier=flat");
  await page.locator("body[data-ready]").waitFor();
  await expect(page.locator("[data-sound-hint]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(side(page, "kids")).toBeFocused();
});

test("a finger opens a channel on a phone held upright, where they stand one over the other", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await open(page);
  const kids = (await side(page, "kids").locator("h2").boundingBox())!;
  const documentary = (await side(page, "documentary").locator("h2").boundingBox())!;
  expect(kids.y).toBeLessThan(documentary.y);
  await page.touchscreen.tap(195, kids.y + kids.height / 2);
  await expect(page).toHaveURL(/\/kids\//);
  await context.close();
});
