import { expect, test, type Page } from "@playwright/test";
import { SCHEDULE } from "../../src/content/schedule";
import { airing } from "../../src/schedule/resolve";
import type { Phase } from "../../src/schedule/types";

// The scenes around the break, in the development probe (/?scene=…) with YouTube faked and the server's time
// routed: the band, the last minute, the end credits, switching on, sleeping, and small screens. The browser's own
// clock is set years away, so every hour on screen has to come from the server. The director's own scenes, played
// from the channel's clock, are tested with it.

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const MON = Date.UTC(2026, 11, 14); // a Monday
const at = (hhmm: string, day = 0) =>
  MON + day * 86_400_000 + (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))) * 60_000;
const sally = airing(SCHEDULE, at("17:15") + 1000)!;
const phaseStart = (phase: Phase) => sally.start + sally.plan.find((p) => p.phase === phase)!.from * 1000;
const poster = (id: string) => SCHEDULE.shows.find((s) => s.id === id)!.face.poster;

test.beforeEach(async ({ page }) => {
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  await page.clock.install({ time: new Date("2031-03-03T03:03:00Z") });
});

async function open(page: Page, scene: string, utc: number) {
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc, offset: 0 } }));
  await page.goto(`/?scene=${scene}&tier=flat`);
  await page.locator("body[data-ready]").waitFor();
  // held half a second ahead: the page's clock keeps running while this reads it
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
}

const place = (page: Page) =>
  page
    .locator("[data-player]")
    .evaluate((el) =>
      ["left", "top", "width", "height"].map((k) => parseFloat((el as HTMLElement).style[k as "left"])),
    );

test("on air, the band names the show and its episode, in the channel's time, not the browser's", async ({ page }) => {
  await open(page, "onair", at("17:21") + 5000);
  const band = page.locator("[data-band]");
  await expect(band.locator("[data-name]")).toHaveText("سالي");
  await expect(band.locator("[data-line]")).toHaveText("الحلقة الأولى، من قناة سبيستون على يوتيوب");
  await expect(band.locator("[data-day]")).toHaveText("الاثنين");
  await expect(band.locator("[data-time]")).toHaveText("17:21");
  expect(await page.evaluate(() => new Date().getUTCFullYear())).toBe(2031);
  await expect(page.locator("[data-mark]")).toBeHidden(); // the stage is put away while a show is on
});

test("the last minute says what's next, and its strip turns from 0s to 1s, right to left", async ({ page }) => {
  await open(page, "next", phaseStart("next") + 1000);
  const band = page.locator("[data-band]");
  await expect(band.locator("[data-name]")).toHaveText("التالي: عالم غامبول المدهش الغريب");
  await expect(band.locator("[data-line]")).toHaveText("الساعة 17:45");
  await expect(band.locator("img[data-next-pic]")).toHaveAttribute("src", new RegExp(poster("gumball")));
  const strip = async () =>
    page.locator("[data-count]").evaluate((el) => {
      const ones = el.querySelector("[data-ones]")!;
      const zeros = el.querySelector("[data-zeros]")!;
      const [o, z] = [ones, zeros].map((e) => e.getBoundingClientRect());
      return { ones: ones.textContent!, zeros: zeros.textContent!, onesLeft: o.left, zerosRight: z.right };
    });
  const early = await strip();
  expect(early.ones.length / (early.ones.length + early.zeros.length)).toBeLessThan(0.1);
  await page.clock.runFor(29_000);
  const half = await strip();
  expect(half.ones).toMatch(/^1+$/);
  expect(half.zeros).toMatch(/^0+$/);
  expect(half.ones.length / (half.ones.length + half.zeros.length)).toBeCloseTo(0.5, 1);
  expect(half.onesLeft).toBeGreaterThanOrEqual(half.zerosRight - 1); // the ones fill in from the right
});

test("in the end credits, the player steps aside for what's next", async ({ page }) => {
  await open(page, "credits", phaseStart("credits") + 2000);
  await expect.poll(() => place(page)).toEqual([96, 318, 896, 504]);
  const card = page.locator("[data-credits][data-on]");
  await expect(card).toBeVisible();
  await expect(card.locator("img[data-pic]")).toHaveAttribute("src", new RegExp(poster("gumball")));
  await expect(card.locator("[data-hand]")).toHaveText("عالم غامبول المدهش الغريب");
});

test("switched off until a key, which tunes the channel in; then only Back does anything", async ({ page }) => {
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc: at("17:21"), offset: 0 } }));
  await page.goto("/?scene=asleep&tier=flat");
  await open(page, "off", at("17:21"));
  const off = page.locator("[data-off] [data-words]");
  await expect(off).toHaveText("اضغط على أي زر لتشغيل القناة");
  await expect(off).toBeVisible();
  await page.keyboard.press("Enter");
  await page.clock.runFor(2000);
  await expect(page.locator("[data-signal][data-on]")).toBeVisible();
  await expect(off).toBeHidden();
  await page.keyboard.press("a");
  await page.clock.runFor(500);
  expect(page.url()).toContain("scene=off");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/scene=asleep/);
});

test("outside its hours, it sleeps until the next opening", async ({ page }) => {
  await open(page, "asleep", at("23:30"));
  await expect(page.locator("[data-asleep] [data-words]")).toHaveText("نلتقي غدًا، الساعة 08:00");
  // its floor nearly black, the mark lying on it
  const floor = await page.locator("[data-floor]").evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(floor).toBeLessThan(0.5);
  await expect(page.locator("[data-mark]")).toBeVisible();
});

test.describe("small screens cut instead of shrinking", () => {
  test.describe("at 800×450 (scale 0.417)", () => {
    test.use({ viewport: { width: 800, height: 450 } });
    test("the credits keep the player in its place, and only the band says what's next", async ({ page }) => {
      await open(page, "credits", phaseStart("credits") + 2000);
      await expect.poll(() => place(page)).toEqual([96, 84, 1728, 972]);
      await expect(page.locator("[data-credits][data-on]")).toHaveCount(0);
      await expect(page.locator("[data-band] [data-name]")).toHaveText("التالي: عالم غامبول المدهش الغريب");
    });
  });

  test.describe("at 400×225 (scale 0.208)", () => {
    test.use({ viewport: { width: 400, height: 225 } });
    test("the channel stays off and asks for a bigger screen", async ({ page }) => {
      await open(page, "onair", at("17:21"));
      await expect(page.locator("[data-too-small]")).toHaveText("افتحوا القناة على شاشة أكبر");
      await expect(page.locator("[data-too-small]")).toBeVisible();
      await page.keyboard.press("Enter");
      await page.clock.runFor(2000);
      await expect(page.locator("[data-player]")).toBeHidden();
    });
  });
});
