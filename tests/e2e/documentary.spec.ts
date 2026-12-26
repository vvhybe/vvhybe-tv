import { expect, test, type Page } from "@playwright/test";
import { planBreak } from "../../src/documentary/break/plan";
import { LISTING } from "../../src/documentary/content/films";
import { TOLD_OF } from "../../src/documentary/director";
import { createProgramme } from "../../src/documentary/schedule/programme";

// The documentary channel, on the built site, drawn flat (the browser of the tests has no graphics card), with YouTube
// faked and the server's time routed: a film joined where the clock has it, its break, and the next film on its hour.

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const programme = createProgramme(LISTING);
const evening = programme.at(Date.UTC(2026, 11, 25, 20, 30));
const next = programme.after(evening.start, 1)[0];

async function open(page: Page, at: number, query = "?tier=flat") {
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  const from = Date.now();
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc: at + Date.now() - from, offset: 0 } }));
  await page.goto(`/documentary/${query}`);
  await page.locator("body[data-ready]").waitFor();
}
const film = (page: Page) => page.locator("[data-player] .yt-fake");
const words = (page: Page) => page.locator("[data-words]");
const spot = (page: Page) => page.locator("[data-spot]");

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
  test.setTimeout(75_000);
  await open(page, evening.ends - 26_000); // with less of it left, a television goes straight to the break
  await expect(film(page)).toHaveAttribute("data-video", evening.film.video);
  await expect(page.locator("[data-player]")).toBeHidden({ timeout: 35_000 });
  await expect(spot(page)).toBeVisible(); // the way out of it
  await expect(page.locator("[data-air]")).toBeHidden();
  await expect(words(page).locator("p").first()).toBeAttached({ timeout: 12_000 });
  await expect(spot(page)).toBeHidden();
});

test("opens the next film on its hour, after the channel's opening", async ({ page }) => {
  await open(page, next.start - 8_000);
  await expect(spot(page)).toBeVisible();
  await expect(spot(page).locator("video")).toHaveAttribute("src", "/onair/light/opening.mp4");
  await expect(page.locator("[data-player]")).toBeHidden();
  await expect(film(page)).toHaveAttribute("data-video", next.film.video, { timeout: 15_000 });
  await expect(page.locator("[data-player]")).toBeVisible({ timeout: 15_000 });
  await expect(film(page)).toHaveAttribute("data-state", "1");
  await expect(spot(page)).toBeHidden();
  await expect(spot(page).locator("video")).not.toHaveAttribute("src"); // a television has one decoder, or two
});

test("shows the still of one of its own films where the film does not come", async ({ page }) => {
  await page.route("**/onair/**/*.mp4", (r) => r.abort());
  await open(page, next.start - 8_000);
  const still = spot(page).locator("img");
  await expect(still).toBeVisible();
  expect(await still.evaluate((img: HTMLImageElement) => img.decode().then(() => img.naturalWidth))).toBe(1280);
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

test.describe("on a television of 2018", () => {
  const engine = "SamsungBrowser/2.1 Chrome/56.0.2924.0 TV Safari/537.36";
  test.use({ userAgent: `Mozilla/5.0 (SMART-TV; Linux; Tizen 4.0) AppleWebKit/537.36 (KHTML, like Gecko) ${engine}` });

  test("is drawn flat from the first, without trying what that television can't do", async ({ page }) => {
    await open(page, next.start - 8_000, "");
    await expect(page.locator("[data-title]")).toBeAttached();
    // what is kept when it was tried, and was too slow
    expect(await page.evaluate(() => localStorage.getItem("vvhybe-tv:documentary-tier"))).toBeNull();
  });
});

test("writes the whole of a long name, drawn flat", async ({ page }) => {
  // the longest of them, in the first break that tells of it
  const long = "ivuI9tfFVJw";
  let on = evening;
  const told = () =>
    planBreak(on.ends, on.until, programme.after(on.start, TOLD_OF)).find(
      (p) => p.kind === "trailer" && p.trailer.video === long,
    );
  while (!told()) on = programme.after(on.start, 1)[0];
  await open(page, told()!.from + 21_000);
  const title = page.locator("[data-title]");
  await expect(title).toBeVisible();
  const { wide, room } = await title.evaluate((el) => ({ wide: el.scrollWidth, room: el.clientWidth }));
  expect(wide).toBeLessThanOrEqual(room);
});

/** How many tiles of the screen the browser paints while the channel runs on for `ms`: what an old television has no
 *  time for. */
async function painted(page: Page, ms: number) {
  const cdp = await page.context().newCDPSession(page);
  let tiles = 0;
  cdp.on("Tracing.dataCollected", ({ value }) => {
    tiles += value.filter((e) => (e as { name?: string }).name === "RasterTask").length;
  });
  const done = new Promise((resolve) => cdp.once("Tracing.tracingComplete", resolve));
  const traceConfig = { includedCategories: ["disabled-by-default-devtools.timeline", "devtools.timeline"] };
  await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig });
  await page.waitForTimeout(ms);
  await cdp.send("Tracing.end");
  await done;
  return tiles;
}

test.describe("drawn flat, a picture is moved and never painted again", () => {
  test.use({ viewport: { width: 1920, height: 1080 } });
  const pieces = planBreak(evening.ends, evening.until, programme.after(evening.start, TOLD_OF));
  const into = (kind: "trailer" | "between", s: number) => pieces.find((p) => p.kind === kind)!.from + s * 1000;

  for (const [what, at] of [
    ["in a trailer", into("trailer", 9)],
    ["as the films to come are told of, between two trailers", into("between", 4)],
    ["in the opening", next.start - 10_000],
    ["as a film's name is told", evening.start + 600_000],
  ] as const)
    test(what, async ({ page }) => {
      await open(page, at);
      await page.waitForTimeout(500); // what it begins with
      expect(await painted(page, 3000)).toBeLessThan(150);
    });
});
