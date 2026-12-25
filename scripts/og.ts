// Makes the social cards (1200×630): public/og.png, the last moment of the children's ident, the silver mark standing on
// its floor of zeros and ones above «vvhybe», for which it needs the dev server, whose probes it opens; and
// public/og-documentary.jpg, a moment of the documentary channel's ident in the desert, for which it needs ffmpeg.
// pnpm dev, then node scripts/og.ts [http://localhost:5173] [kids|documentary]
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:5173";
const only = process.argv[3];

async function kids() {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    // 1920×1080, the television's own size, cropped to 1.91:1 and scaled to 1200 wide
    const clip = { x: 0, y: 36, width: 1920, height: 1008 };
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1200 / 1920,
    });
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
  } finally {
    await browser.close();
  }
}

function documentary() {
  // the mark stands in the sand, a camel passes in front of it, and what the channel promises is written under it
  const at = ["-ss", "7.4", "-i", "public/onair/desert.mp4", "-frames:v", "1"];
  const card = ["-vf", "crop=1920:1008:0:0,scale=1200:630", "-q:v", "3", "public/og-documentary.jpg"];
  execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-y", ...at, ...card]);
}

if (only !== "documentary") await kids();
if (only !== "kids") documentary();
