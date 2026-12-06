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
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const cacheDir = path.join(rootDir, ".cache", "cv-site");
const outDir = path.join(rootDir, "dist-cv");
const shouldPublish = process.argv.includes("--publish");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
};

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      let filePath = path.join(dir, decodeURIComponent(reqPath));
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({ server, url: `http://127.0.0.1:${address.port}` });
    });
  });
}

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
