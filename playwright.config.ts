import { defineConfig, devices } from "@playwright/test";

// PLAYWRIGHT_BASE_URL runs the same suite against a deployed site; without it, against the local build
const remote = process.env.PLAYWRIGHT_BASE_URL;
const local = "http://localhost:4178";
// the probes (src/stage/StageProbe.tsx, src/break/BreakProbe.tsx, src/tv/SceneProbe.tsx) exist only in development, and
// only there can a page be asked for one module of the channel, so their tests run against Vite's dev server
const dev = "http://localhost:4179";
const DRAWN = [/stage3d/, /break\.spec/, /scenes\.spec/, /solid\.spec/, /studio\.spec/];
const chrome = { ...devices["Desktop Chrome"], colorScheme: "dark" as const }; // the television is always night

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: remote ?? local, colorScheme: "dark", trace: "on-first-retry" },
  projects: [
    { name: "chromium", testIgnore: DRAWN, use: chrome },
    ...(remote
      ? []
      : [
          {
            name: "stage",
            testMatch: DRAWN,
            use: { ...chrome, baseURL: dev, viewport: { width: 1920, height: 1080 } },
          },
        ]),
  ],
  webServer: remote
    ? undefined
    : [
        { command: "pnpm preview", url: local, reuseExistingServer: !process.env.CI },
        // --bypass-lock: Vite allows one dev server per project, and one may already be running for development
        { command: "pnpm dev --port 4179 --strictPort --bypass-lock", url: dev, reuseExistingServer: !process.env.CI },
      ],
});
