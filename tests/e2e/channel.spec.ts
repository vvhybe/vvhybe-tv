import { expect, test, type Page } from "@playwright/test";
import { SCHEDULE } from "../../src/content/schedule";
import { airing } from "../../src/schedule/resolve";

// The channel itself, on the built site, with YouTube faked and the server's time routed: switched on just before
// a slot, it holds that slot's face, tunes in through the signal, plays, and breaks at the episode's break point,
// the player hidden for the whole break and back in its on-air place by 44.5 s.

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const MON = Date.UTC(2026, 11, 14);
const slot = airing(SCHEDULE, MON + (13 * 60 + 45) * 60_000 + 1000)!; // Monday 13:45, Hani
const onAirFor = slot.plan[1].to - slot.plan[1].from; // from the episode's start to its break
const breakPoint = slot.episode.start + onAirFor;

const place = (page: Page) =>
  page
    .locator("[data-player]")
    .evaluate((el) =>
      ["left", "top", "width", "height"].map((k) => parseFloat((el as HTMLElement).style[k as "left"])),
    );

// How the picture holds the player: how far the player reaches past it above and below, in stage pixels, whether it
// clips that and lets a pointer through, whether the band (the channel's live mark, the show, the clock) lies on it,
// and whether it wears a second, flat mark of its own.
const picture = (page: Page) =>
  page.locator("[data-player]").evaluate((el) => {
    const host = el.getBoundingClientRect();
    const player = el.querySelector(".yt-fake")!.getBoundingClientRect();
    const scale = host.width / parseFloat((el as HTMLElement).style.width);
    const style = getComputedStyle(el);
    return {
      above: Math.round((host.top - player.top) / scale),
      below: Math.round((player.bottom - host.bottom) / scale),
      clips: style.overflow,
      pointer: style.pointerEvents,
      band: (() => {
        const b = document.querySelector("[data-band]")!.getBoundingClientRect();
        return b.top >= host.top && b.bottom <= host.bottom && b.left >= host.left && b.right <= host.right;
      })(),
      flatBug: getComputedStyle(el, "::after").backgroundImage.startsWith("url("),
    };
  });

test("switched on before a slot, it tunes in, plays with YouTube's title and logo clipped off, and breaks at the episode's break point", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  // the server's time runs on with the page's clock, from ten seconds before the slot (the channel resyncs every
  // five minutes, so a time that stood still would pull it back)
  const browserFrom = Date.parse("2031-03-03T03:03:00Z");
  await page.clock.install({ time: browserFrom });
  await page.route("**/api/time", async (r) => {
    const browserNow = await page.evaluate(() => Date.now());
    await r.fulfill({ json: { utc: slot.start - 10_000 + (browserNow - browserFrom), offset: 0 } });
  });
  await page.goto("/kids/?tier=flat");
  await page.locator("body[data-ready]").waitFor();
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);

  await page.clock.runFor(2000); // on by itself, no key
  // between slots: the next one's face, under «التالي»
  await expect(page.locator('[data-say="next"][data-on] [data-hand]')).toHaveText(slot.show.name);

  // on to a moment of the slot, however long the page took to load: its signal lasts 2.7 seconds
  const into = async (s: number) => {
    const at = -10_000 + (await page.evaluate(() => Date.now())) - browserFrom;
    await page.clock.runFor(s * 1000 - at);
  };
  await into(1.5); // the slot's signal: static, the player hidden
  await expect(page.locator("[data-signal][data-on]")).toBeVisible();
  await expect(page.locator("[data-player]")).toBeHidden();
  await into(5); // on air
  await expect(page.locator("[data-player]")).toBeVisible();
  expect(await place(page)).toEqual([0, 0, 1920, 1080]);
  await expect(page.locator("[data-band] [data-name]")).toHaveText(slot.show.name);
  // YouTube draws its title along the player's top and its logo along its foot: both fall outside the picture
  expect(await picture(page)).toEqual({
    above: 130,
    below: 130,
    clips: "hidden",
    pointer: "none",
    band: true,
    flatBug: false,
  });

  // on towards the break point, then every quarter second through the break
  await page.clock.fastForward((onAirFor - 8) * 1000);
  const seen: { t: number; shown: boolean }[] = [];
  for (let t = 0; t < 60; t += 0.25) {
    await page.clock.runFor(250);
    seen.push({ t, shown: await page.locator("[data-player]").isVisible() });
  }
  const hidden = seen.filter((s) => !s.shown);
  const [from, to] = [hidden[0].t, hidden.at(-1)!.t];
  expect(to - from).toBeGreaterThan(41.5); // hidden from 1.44 s to 43.43 s of the break, without a gap
  expect(hidden.length).toBeGreaterThanOrEqual((to - from) / 0.25);
  const episode = page.locator("[data-player] .yt-fake");
  expect(Number(await episode.getAttribute("data-time"))).toBeCloseTo(breakPoint, 0); // it broke at its own point
  expect(seen.find((s) => s.t >= from - 1.44 + 44.5)?.shown).toBe(true);
  expect(await place(page)).toEqual([0, 0, 1920, 1080]);
});

test("a short fills the gap before a slot, and the slot still starts on time", async ({ page }) => {
  test.setTimeout(120_000);
  const TUE = Date.UTC(2026, 11, 15);
  const hani = airing(SCHEDULE, TUE + (13 * 60 + 45) * 60_000 + 1000)!; // Tuesday 13:45, after Gumball's 13:30
  let last = hani.start - 1000;
  while (!airing(SCHEDULE, last)) last -= 1000;
  const short = airing(SCHEDULE, last)!; // what airs last before it: a short, in the gap
  expect(short.show.shorts?.map((x) => x.video)).toContain(short.episode.video);
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  const browserFrom = Date.parse("2031-03-03T03:03:00Z");
  await page.clock.install({ time: browserFrom });
  await page.route("**/api/time", async (r) => {
    const browserNow = await page.evaluate(() => Date.now());
    await r.fulfill({ json: { utc: short.start + 10_000 + (browserNow - browserFrom), offset: 0 } });
  });
  await page.goto("/kids/?tier=flat");
  await page.locator("body[data-ready]").waitFor();
  const channelNow = async () => short.start + 10_000 + (await page.evaluate(() => Date.now())) - browserFrom;
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
  await page.keyboard.press("Enter");
  await page.clock.runFor(4000); // past its signal
  await expect(page.locator("[data-player]")).toBeVisible(); // the short plays, as the show's
  await expect(page.locator("[data-band] [data-name]")).toHaveText(short.show.name);
  await page.clock.runFor(hani.start - 10_000 - (await channelNow())); // the moment it leaves
  await expect(page.locator('[data-say="next"][data-on] [data-hand]')).toHaveText(hani.show.name);
  await page.clock.runFor(16_000); // past 13:45 and its signal
  await expect(page.locator("[data-player]")).toBeVisible();
  await expect(page.locator("[data-band] [data-name]")).toHaveText(hani.show.name);
});

test("an episode that can't play hands its slot to the show's next episode after 5 s of signal", async ({ page }) => {
  test.setTimeout(120_000);
  const hani = airing(SCHEDULE, MON + (13 * 60 + 45) * 60_000 + 1000)!; // Monday 13:45
  const standIn = hani.show.episodes[(hani.index + 1) % hani.show.episodes.length];
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  const browserFrom = Date.parse("2031-03-03T03:03:00Z");
  await page.clock.install({ time: browserFrom });
  await page.route("**/api/time", async (r) => {
    const browserNow = await page.evaluate(() => Date.now());
    await r.fulfill({ json: { utc: hani.start + 60_000 + (browserNow - browserFrom), offset: 0 } });
  });
  await page.goto("/kids/?tier=flat");
  await page.locator("body[data-ready]").waitFor();
  await page.evaluate(
    (v) => (window as unknown as { ytFake: { failing: Set<string> } }).ytFake.failing.add(v),
    hani.episode.video,
  );
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
  await page.keyboard.press("Enter"); // switched on a minute into the slot

  // every quarter second: the video the picture shows, if it shows one
  const seen: { t: number; video: string | null }[] = [];
  for (let t = 0; t < 16; t += 0.25) {
    await page.clock.runFor(250);
    const shown = await page.locator("[data-player]").isVisible();
    seen.push({ t, video: shown ? await page.locator("[data-player] .yt-fake").getAttribute("data-video") : null });
  }
  expect(seen.some((s) => s.video === hani.episode.video)).toBe(false); // the one that can't play never shows
  const from = seen.find((s) => s.video === standIn.video)!.t;
  expect(from).toBeGreaterThan(1.3 + 2.7 + 5); // the tube, the signal, 5 s more of it, then the stand-in's own
  expect(seen.filter((s) => s.t >= from).every((s) => s.video === standIn.video)).toBe(true);
  await expect(page.locator("[data-player] .yt-fake")).toHaveAttribute("data-state", "1");
  await expect(page.locator("[data-band] [data-name]")).toHaveText(hani.show.name);
});

test("it comes on by itself, its sound off and saying so; the first key turns it on; then only Back does anything", async ({
  page,
}) => {
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc: slot.start + 60_000, offset: 0 } }));
  await page.goto("/kids/?tier=flat");
  await page.locator("body[data-ready]").waitFor();
  const episode = page.locator("[data-player] .yt-fake");
  const hint = page.locator("[data-sound-hint]");
  await expect(page.locator("[data-player]")).toBeVisible({ timeout: 10_000 }); // tuned in, no key pressed
  await expect(episode).toHaveAttribute("data-state", "1");
  await expect(episode).toHaveAttribute("data-muted", "true");
  await expect(hint).toHaveText("اضغط على أي زر لتشغيل الصوت");
  await page.keyboard.press("Enter");
  await expect(episode).toHaveAttribute("data-muted", "false");
  await expect(hint).toBeHidden();
  await page.keyboard.press("a");
  await expect(page).toHaveURL(/\/kids\/\?tier=flat$/);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-door]")).toBeVisible();
});
