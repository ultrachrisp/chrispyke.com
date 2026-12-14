#!/usr/bin/env node
/**
 * Builds the private draft CV into .cache/cv-site and exports two A4 PDF variants
 * using headless Chromium (Playwright):
 *   - dist-cv/chris-pyke-cv.pdf       (Comic-Light, print & ATS friendly)
 *   - dist-cv/chris-pyke-cv-dark.pdf  (Neon-Dark, screen-first edition)
 *
 * Pass --publish to also copy both PDFs into static/cv/ when ready to go live.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startStaticServer } from "./static-server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const cacheDir = path.join(rootDir, ".cache", "cv-site");
const outDir = path.join(rootDir, "dist-cv");
const shouldPublish = process.argv.includes("--publish");

async function main() {
  fs.mkdirSync(outDir, { recursive: true });

  console.log("[cv] Building draft Hugo site into .cache/cv-site ...");
  execFileSync(
    "hugo",
    ["--source", rootDir, "--buildDrafts", "--cleanDestinationDir", "--destination", cacheDir],
    { stdio: "inherit" },
  );

  const cvHtmlPath = path.join(cacheDir, "cv", "index.html");
  if (!fs.existsSync(cvHtmlPath)) {
    throw new Error("Expected /cv/index.html to be generated in draft build.");
  }

  const { chromium } = await import("@playwright/test");
  const { server, url } = await startStaticServer(cacheDir);
  const browser = await chromium.launch();

  try {
    const variants = [
      { scheme: "light", file: "chris-pyke-cv.pdf" },
      { scheme: "dark", file: "chris-pyke-cv-dark.pdf" },
    ];

    for (const variant of variants) {
      const page = await browser.newPage();
      await page.emulateMedia({ media: "print", colorScheme: variant.scheme });
      await page.goto(`${url}/cv/`, { waitUntil: "networkidle" });
      await page.evaluate((theme) => {
        document.documentElement.dataset.theme = theme;
        const radio = document.getElementById(`theme-${theme}`);
        if (radio) radio.checked = true;
      }, variant.scheme);
      await page.evaluate(() => document.fonts.ready);

      const dest = path.join(outDir, variant.file);
      await page.pdf({
        path: dest,
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
      });
      await page.close();
      console.log(`[cv] Exported ${path.relative(rootDir, dest)} (${variant.scheme})`);
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (shouldPublish) {
    const staticCvDir = path.join(rootDir, "static", "cv");
    fs.mkdirSync(staticCvDir, { recursive: true });
    for (const file of ["chris-pyke-cv.pdf", "chris-pyke-cv-dark.pdf"]) {
      fs.copyFileSync(path.join(outDir, file), path.join(staticCvDir, file));
    }
    console.log("[cv] Copied PDFs into static/cv/ for public download.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
