import { existsSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { SCHEDULE } from "../../src/content/schedule";
import { airing } from "../../src/schedule/resolve";

// The headers Cloudflare Pages serves (public/_headers), and the channel living under its content security policy:
// YouTube's script, its player's frame and its pictures, and nothing else from outside.

const HEADERS = existsSync("public/_headers") ? readFileSync("public/_headers", "utf8") : "";
const CSP = /^\s+Content-Security-Policy:\s*(.+)$/m.exec(HEADERS)?.[1] ?? "";
const directives = new Map(
  CSP.split(";")
    .map((d) => d.trim().split(/\s+/))
    .filter(([name]) => name)
    .map(([name, ...sources]) => [name, sources]),
);

test("_headers sets the channel's content security policy", () => {
  expect(directives.get("frame-src")).toEqual(["https://www.youtube-nocookie.com"]);
  // the one inline script, by its hash: the legacy build's System.import of the page's entry (vite.config.ts)
  expect(directives.get("script-src")).toEqual([
    "'self'",
    "'sha256-tQjf8gvb2ROOMapIxFvFAYBeUJ0v1HCbOcSmDNXGtDo='",
    "https://www.youtube.com",
    "https://s.ytimg.com",
  ]);
  expect(directives.get("img-src")).toEqual(["'self'", "https://i.ytimg.com", "data:"]);
  expect(directives.get("connect-src")).toEqual(["'self'"]);
  expect(directives.get("media-src")).toEqual(["'self'"]);
});

// vite preview doesn't read _headers, so each page gets the policy here, as Cloudflare Pages will give it. What the
// policy refuses, Chrome says in the console: "Refused to load the script…", or for a font "Loading the font…
// violates the following Content Security Policy directive"
async function underPolicy(page: Page) {
  const refused: string[] = [];
  page.on("console", (m) => void (/Refused to|Content Security Policy/.test(m.text()) && refused.push(m.text())));
  await page.route("**/*", async (r) => {
    if (r.request().resourceType() !== "document") return r.fallback();
    const response = await r.fetch();
    await r.fulfill({ response, headers: { ...response.headers(), "content-security-policy": CSP } });
  });
  return refused;
}

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#2a6"/></svg>`;
const slot = airing(SCHEDULE, Date.UTC(2026, 11, 14) + (13 * 60 + 45) * 60_000 + 1000)!; // Monday 13:45, after a gap

test("the channel loads YouTube and its pictures without the policy refusing anything", async ({ page }) => {
  const refused = await underPolicy(page);
  await page.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ path: "tests/e2e/fake-youtube.js", contentType: "text/javascript" }),
  );
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  await page.route("**/api/time", (r) => r.fulfill({ json: { utc: slot.start - 10_000, offset: 0 } }));
  await page.goto("/kids/");
  await page.locator("body[data-ready]").waitFor();
  await page.keyboard.press("Enter");
  // YouTube's script ran (its players stand in the iframes' places), and a show's picture came from i.ytimg.com
  await expect(page.locator(".yt-fake").first()).toBeAttached();
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.images].some((i) => i.src.startsWith("https://i.ytimg.com/") && i.complete && i.naturalWidth),
      ),
    )
    .toBe(true);
  await page.waitForTimeout(500);
  expect(refused).toEqual([]);
});

test("the door shows both channels without the policy refusing anything", async ({ page }) => {
  const refused = await underPolicy(page);
  await page.route("https://i.ytimg.com/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: PICTURE }));
  await page.goto("/");
  await expect(page.locator("[data-side=documentary] img").nth(1)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(refused).toEqual([]);
});

test("the about page loads without the policy refusing anything", async ({ page }) => {
  const refused = await underPolicy(page);
  await page.goto("/about/");
  await page.locator("main").waitFor();
  await page.evaluate(() => document.fonts.ready);
  expect(refused).toEqual([]);
});
