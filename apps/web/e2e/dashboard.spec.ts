import { expect, test } from "@playwright/test";

test.describe("GH-Timeline dashboard", () => {
  test("shows landing page for signed-out users", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /stay ahead of every repository/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /get started/i })).toBeVisible();
  });

  test("supports mobile navigation layout", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("link", { name: /sign in/i })).toBeVisible();
  });
});
