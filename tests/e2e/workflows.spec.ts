import { test, expect } from "@playwright/test";

test.describe("QuizApp Public & Auth Portal Smoke Workflows", () => {
  test("Landing page renders branding and dual-panel entry points", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("QuizApp").first()).toBeVisible();
    await expect(page.getByText("Learn. Challenge. Improve.").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Start Learning/i }).first()).toBeVisible();
  });

  test("Portal selection cleanly separates User and Administrator portals", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("User Portal")).toBeVisible();
    await expect(page.getByText("Administrator Portal")).toBeVisible();
  });

  test("Unauthenticated visitor is redirected from protected /user and /admin routes", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/login\/admin/);

    await page.goto("/user/dashboard");
    await expect(page).toHaveURL(/\/login\/user/);
  });
});
