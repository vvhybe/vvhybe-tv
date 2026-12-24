import { expect, test, type Page } from "@playwright/test";
import { LISTING } from "../../src/documentary/content/films";
import { createProgramme } from "../../src/documentary/schedule/programme";

// The documentary channel, on the built site, drawn flat (the browser of the tests has no graphics card), with YouTube
// faked and the server's time routed: a film joined where the clock has it, its break, and the next film on its hour.

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const programme = createProgramme(LISTING);
const evening = programme.at(Date.UTC(2026, 11, 25, 20, 30));
const next = programme.after(evening.start, 1)[0];

async function open(page: Page, at: number) {
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  const from = Date.now();
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc: at + Date.now() - from, offset: 0 } }));
  await page.goto("/documentary/?tier=flat");
  await page.locator("body[data-ready]").waitFor();
}
const film = (page: Page) => page.locator("[data-player] .yt-fake");
const words = (page: Page) => page.locator("[data-words]");

test("joins the film that is on at the second it has reached, the mark over it and its name said once", async ({
  page,
}) => {
  await open(page, evening.start + 600_000);
  await expect(film(page)).toHaveAttribute("data-video", evening.film.video);
  await expect(film(page)).toHaveAttribute("data-state", "1");
  const second = Number(await film(page).getAttribute("data-time"));
  expect(Math.abs(second - (evening.film.start + 600))).toBeLessThan(8);
  await expect(page.locator("[data-air]")).toBeVisible();
  await expect(page.locator("[data-reminder]")).toBeVisible();
  await expect(page.locator("[data-reminder]")).toContainText(evening.film.title);
  await expect(page.locator("[data-reminder]")).toBeHidden({ timeout: 12_000 }); // a reminder, not a label
  await expect(page.locator("[data-air]")).toBeVisible();
});

test("its sound comes on with the first key", async ({ page }) => {
  await open(page, evening.start + 600_000);
  await expect(page.locator("[data-sound-hint]")).toBeVisible();
  await expect(film(page)).toHaveAttribute("data-muted", "true");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-sound-hint]")).toBeHidden();
  await expect(film(page)).toHaveAttribute("data-muted", "false");
});

test("breaks at the film's end, and tells of what is coming", async ({ page }) => {
  test.setTimeout(60_000);
  await open(page, evening.ends - 26_000); // with less of it left, a television goes straight to the break
  await expect(film(page)).toHaveAttribute("data-video", evening.film.video);
  await expect(page.locator("[data-player]")).toBeHidden({ timeout: 35_000 });
  await expect(words(page).locator("p").first()).toBeAttached();
  await expect(page.locator("[data-air]")).toBeHidden();
});

test("opens the next film on its hour, after the channel's opening", async ({ page }) => {
  await open(page, next.start - 8_000);
  await expect(words(page)).toContainText("المجموعة الوثائقية");
  await expect(page.locator("[data-player]")).toBeHidden();
  await expect(film(page)).toHaveAttribute("data-video", next.film.video, { timeout: 15_000 });
  await expect(page.locator("[data-player]")).toBeVisible({ timeout: 15_000 });
  await expect(film(page)).toHaveAttribute("data-state", "1");
  await expect(words(page).locator("p")).toHaveCount(0);
});

test("puts another film in the place of one that YouTube refuses here", async ({ page }) => {
  await page.addInitScript((video) => {
    const w = window as unknown as { ytFake?: { failing: Set<string> } };
    let fake: { failing: Set<string> } | undefined;
    Object.defineProperty(w, "ytFake", {
      get: () => fake,
      set: (f: { failing: Set<string> }) => {
        f.failing.add(video);
        fake = f;
      },
    });
  }, evening.film.video);
  await open(page, evening.start + 600_000);
  const standIn = programme.standIn(evening, new Set([evening.film.video]))!;
  await expect(film(page)).toHaveAttribute("data-video", standIn.video);
  await expect(film(page)).toHaveAttribute("data-state", "1");
});

test("Back leaves it for the door", async ({ page }) => {
  await open(page, evening.start + 600_000);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-side=kids]")).toBeVisible();
  await expect(page).toHaveURL(/\/\?tier=flat$/);
});
