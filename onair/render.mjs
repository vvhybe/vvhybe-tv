// Draws the films frame by frame, sixty a second, each frame exposed twice with the shutter half open. Slow enough to be
// drawn by any machine, and the same every time. It needs the dev server, whose page it draws on (onair/stage.html):
//   pnpm dev, then node onair/render.mjs <out folder> <films…>          whole films
//                  node onair/render.mjs <out folder> <film>@<second>…  single frames, to look at
import { spawn } from "node:child_process";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const PAGE = process.env.ONAIR_PAGE ?? "http://localhost:5173/onair/stage.html";
const FPS = 60;
const EXPOSURES = 2;
const OPEN_S = 1 / 240; // between two exposures of a frame
const [out, ...asked] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const encoder = (file) =>
  spawn(
    "ffmpeg",
    [
      ...["-nostdin", "-v", "error", "-y", "-f", "image2pipe", "-framerate", FPS, "-c:v", "mjpeg", "-i", "-"],
      ...["-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", "-g", FPS, file],
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );

// a window of its own, with a graphics card: a hidden one is not drawn at full speed
const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--window-size=500,400", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
});
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(PAGE);
  await page.waitForFunction(() => window.ready, null, { timeout: 40_000 });
  const seconds = await page.evaluate(() => window.pieces);
  const shoot = async (film, t) =>
    Buffer.from(
      await page.evaluate(([f, at, n, open]) => window.shoot(f, at, n, open), [film, t, EXPOSURES, OPEN_S]),
      "base64",
    );

  for (const one of asked) {
    const [film, at] = one.split("@");
    if (at) {
      writeFileSync(`${out}/${film}-${at}.jpg`, await shoot(film, +at));
      continue;
    }
    const began = Date.now();
    const unfinished = `${out}/${film}.part.mp4`;
    const ffmpeg = encoder(unfinished);
    for (let i = 0; i < Math.round(seconds[film] * FPS); i++)
      if (!ffmpeg.stdin.write(await shoot(film, i / FPS)))
        await new Promise((done) => ffmpeg.stdin.once("drain", done));
    ffmpeg.stdin.end();
    const code = await new Promise((done) => ffmpeg.on("close", done));
    if (code) throw new Error(`ffmpeg ended with ${code} on ${film}`);
    renameSync(unfinished, `${out}/${film}.mp4`);
    console.log(`${film}: ${Math.round((Date.now() - began) / 1000)} s to draw`);
  }
} finally {
  await browser.close();
}
