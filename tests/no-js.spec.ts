import { expect, test } from "@playwright/test";

test.describe("Zero-JS Baseline (javaScriptEnabled: false)", () => {
  test("primary navigation renders without CV and works across all routes", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header.site-header")).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"] a', { hasText: "Posts" })).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"] a', { hasText: "Experiments" })).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"] a', { hasText: "About" })).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"] a', { hasText: "CV" })).toHaveCount(0);

    // Navigate to Posts, About, Experiments using plain HTML links
    await page.click('nav[aria-label="Primary"] a:has-text("Posts")');
    await expect(page).toHaveURL(/\/posts\/$/);
    await expect(page.locator("article.post-card").first()).toBeVisible();

    await page.click('nav[aria-label="Primary"] a:has-text("Experiments")');
    await expect(page).toHaveURL(/\/experiments\/$/);
    await expect(page.locator("article.experiment-card").first()).toBeVisible();

    await page.click('nav[aria-label="Primary"] a:has-text("About")');
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.locator("main h1")).toContainText("About");
  });

  test("blog posts render full content with responsive WebP pictures and zero experiment JS", async ({ page }) => {
    await page.goto("/posts/sweet-love-gateway/");
    await expect(page.locator("article.post h1")).toContainText("Sweet Love Gateway");
    await expect(page.locator('picture source[type="image/webp"]').first()).toBeAttached();
    await expect(page.locator('script[src*="experiment-loader"]')).toHaveCount(0);
  });

  test("experiment pages show static SVG poster and no-JS notice badge", async ({ page }) => {
    await page.goto("/experiments/spinning-svgs/");
    await expect(page.locator("experiment-stage .experiment-stage__poster")).toBeVisible();
    await expect(page.locator("experiment-stage .no-js-badge")).toBeVisible();
    await expect(page.locator(".prose")).toContainText("offscreen sprite canvas");
  });

  test("CSS-only theme switcher toggles color-scheme without JavaScript", async ({ page }) => {
    await page.goto("/posts/");
    await page.locator('label[for="theme-dark"]').click();
    await expect(page.locator("#theme-dark")).toBeChecked();
    await page.locator('label[for="theme-light"]').click();
    await expect(page.locator("#theme-light")).toBeChecked();
  });

  test("private CV route is not published in production build", async ({ request }) => {
    const res = await request.get("/cv/");
    expect(res.status()).toBe(404);
  });
});
