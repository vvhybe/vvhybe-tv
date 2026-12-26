import { expect, test, type Page } from "@playwright/test";
import { STUDIO_LOGIN } from "../../playwright.config";

// The studio's login, in a browser, on the built site: the same gate as in production (server/studio), whose refusals are
// tested one by one beside it.

const signIn = async (page: Page, password: string) => {
  await page.locator("[name=user]").fill(STUDIO_LOGIN.STUDIO_USER);
  await page.locator("[name=password]").fill(password);
  await page.getByRole("button").click();
};

test("the studio opens to its login, and stays open to that browser alone", async ({ page, browser }) => {
  await page.goto("/studio/");
  await expect(page.locator("form")).toBeVisible();
  await expect(page.locator("[data-studio]")).toHaveCount(0);

  await signIn(page, "not the password at all");
  await expect(page.getByRole("alert")).toBeVisible();

  await signIn(page, STUDIO_LOGIN.STUDIO_PASSWORD);
  await expect(page.locator("[data-monitor=kids]")).toBeVisible();
  await expect(page.locator("[data-moment]").first()).toBeVisible();
  expect(await page.evaluate(() => document.cookie)).toBe(""); // no script can read the session
  await page.reload();
  await expect(page.locator("[data-studio]")).toBeVisible();

  const somebody = await browser.newPage();
  await somebody.goto(page.url());
  await expect(somebody.locator("form")).toBeVisible();
  await somebody.close();
});
