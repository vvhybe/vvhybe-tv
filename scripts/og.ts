// Captures the channel's social card, public/og.png (1200×630): the last moment of an ident, the silver mark
// standing on its floor of zeros and ones above «vvhybe», as the channel draws it. It needs the dev server, whose
// scene probe it opens: pnpm dev, then node scripts/og.ts [http://localhost:5173]
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:5173";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  // 1920×1080, the television's own size, cropped to 1.91:1 and scaled to 1200 wide
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1200 / 1920 });
  await page.clock.install({ time: new Date("2031-03-03T03:03:00Z") });
  await page.goto(`${base}/?scene=ident@drop`);
  await page.locator("body[data-ready]").waitFor();
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
  // the drop ident's word comes up at 2.9 s and the screen fades at 5.6 (src/stage/identTimes.ts): between them
  await page.clock.runFor(3_000);
  await page.locator("[data-ident] [data-word][data-on]").waitFor();
  await page.clock.runFor(1_000);
  if (await page.locator("[data-ident] [data-fade][data-on]").count()) throw new Error("caught the fade, not the mark");
  await page.waitForTimeout(1500); // the word's entrance is a CSS transition, which runs on real time
  await page.screenshot({ path: "public/og.png", clip: { x: 0, y: 36, width: 1920, height: 1008 } });
  console.log("public/og.png");
} finally {
  await browser.close();
}
