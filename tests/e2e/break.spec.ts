import { expect, test, type Page } from "@playwright/test";
import { reach } from "../../src/player/youtube";

// The break, played live in the development probe (/?break) with YouTube's API faked and the page's clock held,
// so every frame can be checked. The director's own breaks, joined from the channel's clock, are tested with it.

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const FRAME = { left: 120, top: 130, width: 960, height: 540 };
const ONAIR = [0, 0, 1920, 1080]; // the whole screen

test.beforeEach(async ({ page }) => {
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  await page.clock.install();
});

async function open(page: Page, tier = "flat") {
  await page.goto(`/?break&tier=${tier}`);
  await page.locator("body[data-ready]").waitFor();
  // held half a second ahead: the page's clock keeps running while this reads it, and nothing in the break moves
  // before 1.44 s
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
}

const now = async (page: Page) => Number(await page.locator("body").getAttribute("data-t"));
async function to(page: Page, t: number) {
  const ms = Math.max(0, Math.round((t - (await now(page))) * 1000));
  if (ms) await page.clock.runFor(ms);
}

// what overlaps what, on screen: words, his lines, his star and the white must stay off every picture and player,
// and his lines off every word
const overlaps = (page: Page) =>
  page.evaluate(() => {
    const css = (el: Element) => getComputedStyle(el);
    const seen = (el: Element | null): el is HTMLElement =>
      !!el && css(el).visibility === "visible" && Number(css(el).opacity) > 0.01;
    type B = [number, number, number, number];
    const box = (el: Element): B => {
      const r = el.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom];
    };
    const over = (a: B, b: B) => a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5;
    const pictures = [
      ...document.querySelectorAll("[data-pic]"),
      document.querySelector("[data-clip]"),
      document.querySelector("[data-player]"),
    ]
      .filter(seen)
      .map((el) => [el.dataset.pic ?? (el.dataset.clip !== undefined ? "clip" : "player"), box(el)] as const);
    const words = [...document.querySelectorAll("[data-say][data-on], [data-again][data-on]")].map(
      (el) => [`say:${(el as HTMLElement).dataset.say ?? "again"}`, box(el)] as const,
    );
    const marks: (readonly [string, B])[] = [...words];
    const star = document.querySelector("[data-star]");
    if (seen(star)) marks.push(["star", box(star)]);
    const white = document.querySelector("[data-white]");
    if (seen(white)) marks.push(["white", box(white)]);
    const out: string[] = [];
    for (const [a, ab] of marks) for (const [b, bb] of pictures) if (over(ab, bb)) out.push(`${a} on ${b}`);
    // his lines, sampled along each segment and widened by half their stroke
    const svg = document.querySelector("[data-lines]")!;
    if (seen(svg)) {
      const k = svg.getBoundingClientRect().width / 1920;
      const [ox, oy] = box(svg);
      const half = (Number(css(svg).strokeWidth.replace("px", "")) / 2) * k;
      for (const path of svg.querySelectorAll("path")) {
        const d = path.getAttribute("d");
        if (!d || Number(css(path).opacity || 1) < 0.01) continue;
        const pts = d
          .slice(1)
          .split("L")
          .map((p) => p.trim().split(/\s+/).map(Number))
          .map(([x, y]) => [ox + x * k, oy + y * k]);
        for (let i = 1; i < pts.length; i++) {
          const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
          const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
          for (let j = 0; j <= n; j++) {
            const [x, y] = [x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n];
            const dot: B = [x - half, y - half, x + half, y + half];
            for (const [b, bb] of [...pictures, ...words])
              if (over(dot, bb)) {
                out.push(`line ${path.dataset.piece} on ${b}`);
                break;
              }
          }
        }
      }
    }
    return [...new Set(out)];
  });

test.describe("the break", () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test("never touches a picture or a player", async ({ page }) => {
    test.setTimeout(240_000);
    await open(page);
    const found = new Map<string, number>();
    for (let t = await now(page); t < 46.08; t = await now(page)) {
      for (const o of await overlaps(page)) if (!found.has(o)) found.set(o, t);
      await page.clock.runFor(50);
    }
    expect([...found].map(([o, t]) => `${o} at ${t.toFixed(2)}`)).toEqual([]);
  });

  test("writes each name while nothing else moves", async ({ page }) => {
    await open(page);
    for (const [k, from] of [
      ["next", 6.81],
      ["la", 15.45],
      ["lb", 24.09],
      ["promo", 32.73],
    ] as const) {
      const look = () =>
        page.evaluate(
          (k) => ({
            lines: [...document.querySelectorAll("[data-lines] path")].map((p) => p.getAttribute("d")).join("|"),
            pic: getComputedStyle(document.querySelector(`[data-pic="${k}"]`)!).visibility,
            hand: getComputedStyle(document.querySelector(`[data-say="${k}"] [data-hand]`)!).clipPath,
          }),
          k,
        );
      await to(page, from + 0.1);
      const a = await look();
      await to(page, from + 0.8);
      const b = await look();
      expect([b.lines, b.pic]).toEqual([a.lines, a.pic]);
      expect(a.pic).toBe("visible");
      expect(b.hand).not.toBe(a.hand);
    }
  });

  test("plays each show's five seconds in its picture's place", async ({ page }) => {
    await open(page);
    await to(page, 8.76);
    const clip = page.locator("[data-clip]");
    await expect(clip).toBeVisible();
    expect(await clip.evaluate((el) => ({ ...(el as HTMLElement).style }))).toMatchObject({
      left: `${FRAME.left}px`,
      top: `${FRAME.top}px`,
      width: `${FRAME.width}px`,
      height: `${FRAME.height}px`,
    });
    const calls = await page.evaluate(() =>
      (window as unknown as { ytFake: { players: { el: Element; calls: unknown[][] }[] } }).ytFake.players
        .filter((p) => p.el.closest("[data-clip]"))
        .flatMap((p) => p.calls),
    );
    expect(calls).toContainEqual(["setSize", 960, 540 + 2 * reach(540)]); // reaching past its picture, as the episode does
    expect(calls.some((c) => c[0] === "play")).toBe(true);
    await expect(page.locator('[data-pic="next"]')).toBeHidden();
  });

  test("says what it says when it says it", async ({ page }) => {
    await open(page);
    await to(page, 4);
    await expect(page.locator("[data-say][data-on]")).toHaveText("سنعود بعد قليل");
    await to(page, 7);
    await expect(page.locator("[data-say][data-on] [data-k]")).toHaveText("التالي");
    await to(page, 41);
    await expect(page.locator("[data-again][data-on]")).toHaveText("عدنا");
  });
});

test.describe("on a small screen", () => {
  test.use({ viewport: { width: 800, height: 450 } });

  test("cuts instead of shrinking", async ({ page }) => {
    test.setTimeout(120_000);
    await open(page);
    const places = new Set<string>();
    let hidden = false;
    for (let t = await now(page); t < 46.08; t = await now(page)) {
      const player = page.locator("[data-player]");
      if (await player.isVisible()) {
        const s = await player.evaluate((el) => (el as HTMLElement).style);
        places.add([s.left, s.top, s.width, s.height].map((v) => parseFloat(v)).join(","));
      } else if (t > 1.5 && t < 43) hidden = true;
      await page.clock.runFor(250);
    }
    expect([...places]).toEqual([ONAIR.join(",")]);
    expect(hidden).toBe(true);
  });
});
