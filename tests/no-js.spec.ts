import { expect, test } from "@playwright/test";

test.describe("Zero-JS Baseline (javaScriptEnabled: false)", () => {
  test("primary navigation renders without draft routes and works across all routes", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header.site-header")).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"] a', { hasText: "Posts" })).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"] a', { hasText: "Experiments" })).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"] a', { hasText: "About" })).toHaveCount(0);
    await expect(page.locator('nav[aria-label="Primary"] a', { hasText: "CV" })).toHaveCount(0);

    // Navigate to Posts and Experiments using plain HTML links
    await page.click('nav[aria-label="Primary"] a:has-text("Posts")');
    await expect(page).toHaveURL(/\/posts\/$/);
    await expect(page.locator("article.post-card").first()).toBeVisible();

    await page.click('nav[aria-label="Primary"] a:has-text("Experiments")');
    await expect(page).toHaveURL(/\/experiments\/$/);
    await expect(page.locator("article.experiment-card").first()).toBeVisible();
  });

  test("blog posts render full content with responsive WebP pictures and zero experiment JS", async ({ page }) => {
    await page.goto("/posts/sweet-love-gateway/");
    await expect(page.locator("article.post h1")).toContainText("Sweet Love Gateway");
    await expect(page.locator('picture source[type="image/webp"]').first()).toBeAttached();
    await expect(page.locator('script[src*="experiment-loader"]')).toHaveCount(0);
  });

  test("experiment pages show no-JS notice badge and full write-up", async ({ page }) => {
    await page.goto("/experiments/spinning-svgs/");
    await expect(page.locator("experiment-stage .no-js-badge")).toBeVisible();
    await expect(page.locator(".prose")).toContainText("off-screen sprite canvas");
  });

  test("CSS-only theme switcher toggles color-scheme without JavaScript", async ({ page }) => {
    await page.goto("/posts/");
    await page.locator('label[for="theme-dark"]').click();
    await expect(page.locator("#theme-dark")).toBeChecked();
    await page.locator('label[for="theme-light"]').click();
    await expect(page.locator("#theme-light")).toBeChecked();
  });

  test("draft routes are not published in production build", async ({ request }) => {
    for (const route of ["/cv/", "/about/"]) {
      const res = await request.get(route);
      expect(res.status(), `${route} should not be published`).toBe(404);
    }
  });
});
