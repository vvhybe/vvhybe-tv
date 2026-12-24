import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

// The about page, for the grown-ups: what the channel keeps private, and whose every font and sound is.
const SOUNDS = readdirSync("public/sfx").filter((f) => f.endsWith(".wav"));

test("the about page says what the channel keeps private and credits every sound it plays", async ({ page }) => {
  await page.goto("/about/");
  await expect(page.getByRole("heading", { name: "الخصوصية" })).toBeVisible();
  await expect(page.getByText("youtube-nocookie.com")).toBeVisible();
  expect(SOUNDS.length).toBeGreaterThan(0);
  for (const file of SOUNDS) await expect(page.getByText(file, { exact: true })).toBeVisible();
  for (const font of ["Funnel Sans", "Funnel Display", "Baloo Bhaijaan 2", "Alexandria", "Aref Ruqaa"])
    await expect(page.getByText(font, { exact: true })).toBeVisible();
});
