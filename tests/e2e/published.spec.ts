import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { STUDIO } from "../../src/studio/words";

// What is published has no studio in it: it is packed into the function that guards it. An address written another way may
// go round the function to the files, and there is nothing of it there.

for (const path of ["/moments/", "/%73tudio/", "/studio%2F"])
  test(`${path} is only another way to the door`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-door]")).toBeVisible();
    await expect(page.locator("[data-studio]")).toHaveCount(0);
  });

test("none of the studio is in the public files", () => {
  test.skip(!existsSync("dist/assets"), "a deployed site is being tested");
  const files = readdirSync("dist/assets").filter((f) => f.endsWith(".js"));
  expect(files.length).toBeGreaterThan(3);
  for (const f of files) {
    const text = readFileSync(`dist/assets/${f}`, "utf8");
    for (const word of [STUDIO.title, STUDIO.how, STUDIO.all, "data-monitor"]) expect(text).not.toContain(word);
  }
});
