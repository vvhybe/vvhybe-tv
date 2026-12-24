// Captures the social cards (1200×630), as the channels draw them: public/og.png, the last moment of the children's
// ident, the silver mark standing on its floor of zeros and ones above «vvhybe»; and public/og-documentary.jpg, the last
// of the documentary channel's opening, the mark before the eye. It needs the dev server, whose probes it opens:
// pnpm dev, then node --import ./scripts/resolve-ts.ts scripts/og.ts [http://localhost:5173] [kids|documentary]
import { chromium } from "@playwright/test";
import { LISTING } from "../src/documentary/content/films";
import { createProgramme } from "../src/documentary/schedule/programme";

const base = process.argv[2] ?? "http://localhost:5173";
const only = process.argv[3];
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  // 1920×1080, the television's own size, cropped to 1.91:1 and scaled to 1200 wide
  const clip = { x: 0, y: 36, width: 1920, height: 1008 };
  const size = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1200 / 1920 };
  if (only !== "documentary") {
    const page = await browser.newPage(size);
    await page.clock.install({ time: new Date("2031-03-03T03:03:00Z") });
    await page.goto(`${base}/?scene=ident@drop`);
    await page.locator("body[data-ready]").waitFor();
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
    // the drop ident's word comes up at 2.9 s and the screen fades at 5.6 (src/stage/identTimes.ts): between them
    await page.clock.runFor(3_000);
    await page.locator("[data-ident] [data-word][data-on]").waitFor();
    await page.clock.runFor(1_000);
    if (await page.locator("[data-ident] [data-fade][data-on]").count())
      throw new Error("caught the fade, not the mark");
    await page.waitForTimeout(1500); // the word's entrance is a CSS transition, which runs on real time
    await page.screenshot({ path: "public/og.png", clip });
    console.log("public/og.png");
  }
  if (only !== "kids") {
    const page = await browser.newPage(size);
    // the opening ends as a film begins: a little over four seconds before one, its name is written and nothing else
    const film = createProgramme(LISTING).after(Date.UTC(2026, 11, 25, 20), 1)[0];
    const at = new Date(film.start - 4_400).toISOString().slice(0, -1);
    await page.goto(`${base}/documentary/?at=${at}&hold&quality=1`);
    await page.locator("body[data-ready]").waitFor({ timeout: 60_000 });
    await page.keyboard.press("Shift"); // the sound's hint goes
    await page.waitForTimeout(3_000); // drawn without a graphics card, a frame takes its time
    await page.screenshot({ path: "public/og-documentary.jpg", type: "jpeg", quality: 88, clip });
    console.log("public/og-documentary.jpg");
  }
} finally {
  await browser.close();
}
