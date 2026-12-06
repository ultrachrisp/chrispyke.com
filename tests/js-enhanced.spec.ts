import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Progressive JS Enhancements & Accessibility", () => {
  test("experiment-stage dynamically loads spinning-svgs at runtime", async ({ page }) => {
    await page.goto("/experiments/spinning-svgs/");
    const stage = page.locator("experiment-stage");
    await expect(stage).toHaveClass(/is-loaded/, { timeout: 10_000 });
    await expect(stage.locator("canvas").first()).toBeVisible();
  });

  test("theme selection persists across navigation via localStorage", async ({ page }) => {
    await page.goto("/");
    await page.locator('label[for="theme-dark"]').click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.goto("/posts/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("#theme-dark")).toBeChecked();
  });

  test("background pauses cleanly when prefers-reduced-motion is enabled", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator(".site-bg")).toHaveClass(/is-paused/);
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`WCAG 2.1 AA accessibility check (${scheme} mode)`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const route of ["/", "/posts/", "/posts/sweet-love-gateway/", "/experiments/", "/about/"]) {
        await page.goto(route);
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme;
        }, scheme);

        const results = await new AxeBuilder({ page })
          .exclude('iframe[src*="youtube"]')
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();

        expect(results.violations, `Axe violations on ${route} (${scheme})`).toEqual([]);
      }
    });
  }
});
