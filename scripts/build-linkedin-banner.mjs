#!/usr/bin/env node
/**
 * Generates LinkedIn personal profile header banners (1584x396 PNG) matching
 * the chrispyke.com Spider-Verse x Cyberpunk PCB background in both Light and
 * Dark themes using headless Chromium (Playwright) and the site's local fonts.
 *
 * Outputs:
 *   - dist-linkedin/linkedin-header-dark.png
 *   - dist-linkedin/linkedin-header-light.png
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "dist-linkedin");

const WIDTH = 1584;
const HEIGHT = 396;

const MIME_TYPES = {
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
};

function buildHtml(theme) {
  return `<!DOCTYPE html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8">
<style>
  @font-face {
    font-family: "Space Grotesk";
    src: url("/fonts/space-grotesk-latin.woff2") format("woff2");
    font-weight: 300 700;
    font-style: normal;
  }
  @font-face {
    font-family: "Plus Jakarta Sans";
    src: url("/fonts/plus-jakarta-sans-latin.woff2") format("woff2");
    font-weight: 300 800;
    font-style: normal;
  }
  @font-face {
    font-family: "JetBrains Mono";
    src: url("/fonts/jetbrains-mono-latin.woff2") format("woff2");
    font-weight: 300 700;
    font-style: normal;
  }

  :root {
    color-scheme: ${theme};

    --font-display: "Space Grotesk", system-ui, sans-serif;
    --font-body: "Plus Jakarta Sans", system-ui, sans-serif;
    --font-mono: "JetBrains Mono", ui-monospace, monospace;

    /* chrispyke.com Spider-Verse x Cyberpunk Dual Palette */
    --bg-canvas: light-dark(#fffdf7, #0a0b12);
    --bg-surface: light-dark(#ffffff, #121524);
    --bg-elevated: light-dark(#f5f1e6, #191e34);

    --text-primary: light-dark(#141720, #ecf0f8);
    --text-muted: light-dark(#4a5168, #97a3bc);

    --border-ink: light-dark(#11131a, #2d375c);

    --accent-cyan: light-dark(#007699, #00f0ff);
    --accent-cyan-vivid: light-dark(#00b8e6, #00f0ff);
    --accent-magenta: light-dark(#c60052, #ff2a85);
    --accent-magenta-vivid: light-dark(#ff1e7a, #ff2a85);
    --accent-volt: light-dark(#eab308, #ffe600);

    --trace-idle: light-dark(#dfd8c8, #1c2340);
    --halftone-dot: light-dark(rgba(17, 19, 26, 0.14), rgba(0, 240, 255, 0.18));
    --halftone-magenta: light-dark(rgba(255, 30, 122, 0.15), rgba(255, 42, 133, 0.2));

    --shadow-hard: light-dark(#11131a, #00f0ff);
    --shadow-secondary: light-dark(#ff1e7a, #ff2a85);

    --card-bg: light-dark(#ffffff, #15192d);
    --card-glow: light-dark(rgba(0, 184, 230, 0.08), rgba(0, 240, 255, 0.12));
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  html, body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background: var(--bg-canvas);
    color: var(--text-primary);
    font-family: var(--font-body);
    -webkit-font-smoothing: antialiased;
  }

  .banner {
    position: relative;
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background: var(--bg-canvas);
  }

  /* Subtle ambient neon field matching .site-bg__spotlight */
  .banner__glow {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(
        460px circle at 24% 38%,
        color-mix(in srgb, var(--accent-cyan-vivid) ${theme === "dark" ? "13%" : "9%"}, transparent) 0%,
        transparent 70%
      ),
      radial-gradient(
        380px circle at 82% 72%,
        color-mix(in srgb, var(--accent-magenta-vivid) ${theme === "dark" ? "11%" : "7%"}, transparent) 0%,
        transparent 72%
      );
  }

  .banner__svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }

  /* Edge neon rails inspired by .site-bg__rail */
  .banner__rail {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 3px;
    opacity: ${theme === "dark" ? "0.45" : "0.35"};
    background: linear-gradient(
      to bottom,
      transparent 0%,
      var(--accent-cyan-vivid) 35%,
      var(--accent-magenta-vivid) 70%,
      transparent 100%
    );
  }
  .banner__rail--left { left: 10px; }
  .banner__rail--right { right: 10px; }

  /* Right-side safe-zone quote card matching chrispyke.com blockquote */
  .quote-card {
    position: absolute;
    right: 92px;
    top: 50%;
    transform: translateY(-50%);
    padding: 36px 52px 32px 46px;
    background: var(--card-bg);
    border: 2.5px solid var(--border-ink);
    border-left: 8px solid var(--accent-magenta-vivid);
    box-shadow:
      6px 6px 0 var(--shadow-hard),
      11px 11px 0 var(--shadow-secondary);
  }

  .quote-card__text {
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 700;
    line-height: 1.32;
    letter-spacing: -0.02em;
    color: var(--text-primary);
    white-space: nowrap;
  }

  .quote-card__repeat {
    color: var(--accent-cyan);
    font-style: italic;
  }

  .quote-card__meta {
    margin-top: 20px;
    display: flex;
    align-items: center;
    gap: 12px;
    font-family: var(--font-mono);
    font-size: 16px;
    font-weight: 500;
    letter-spacing: 0.02em;
    color: var(--text-muted);
  }

  .quote-card__node {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2.5px solid var(--accent-cyan);
    background: var(--card-bg);
    flex-shrink: 0;
  }

  .quote-card__rule {
    width: 28px;
    height: 2px;
    background: var(--border-ink);
    flex-shrink: 0;
  }

  .quote-card__source {
    color: var(--accent-magenta);
    font-weight: 600;
  }
</style>
</head>
<body>
  <div class="banner">
    <div class="banner__glow"></div>

    <svg class="banner__svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">
      <defs>
        <pattern id="ben-day-cyan" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.6" fill="var(--halftone-dot)"/>
        </pattern>
        <pattern id="ben-day-magenta" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.6" fill="var(--halftone-magenta)"/>
        </pattern>
        <radialGradient id="mask-tl-grad" cx="0%" cy="0%" r="65%">
          <stop offset="0%" stop-color="#fff" stop-opacity="1"/>
          <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="mask-br-grad" cx="100%" cy="100%" r="65%">
          <stop offset="0%" stop-color="#fff" stop-opacity="1"/>
          <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
        <mask id="mask-tl"><rect width="680" height="340" fill="url(#mask-tl-grad)"/></mask>
        <mask id="mask-br"><rect x="960" y="90" width="624" height="306" fill="url(#mask-br-grad)"/></mask>

        <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="${theme === "dark" ? "2.6" : "0.6"}" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      <!-- Layer 1: Spider-Verse Ben-Day Halftone Corner Clouds -->
      <g>
        <rect width="680" height="340" fill="url(#ben-day-cyan)" mask="url(#mask-tl)"/>
        <rect x="960" y="90" width="624" height="306" fill="url(#ben-day-magenta)" mask="url(#mask-br)"/>
      </g>

      <!-- Layer 2: Passive PCB Circuit Traces -->
      <g fill="none" stroke="var(--trace-idle)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <!-- Left & Center-Left Main Bus -->
        <path d="M 52 0 V 88 L 116 152 V 274 L 68 322 V 396"/>
        <path d="M 104 0 V 64 L 168 128 H 348 L 396 80 H 628 L 668 120 H 906"/>
        <path d="M 0 112 H 84 L 148 176 V 268 L 204 324 H 412 L 456 280 H 906"/>
        <path d="M 0 228 H 64 L 108 272 V 396"/>
        <path d="M 184 0 V 44 L 228 88 H 316 L 360 44 V 0"/>
        <path d="M 240 128 V 214 L 288 262 H 556 L 604 214 H 906"/>
        <path d="M 288 262 V 348 L 336 396"/>
        <path d="M 468 80 V 164 L 516 212 H 604"/>
        <path d="M 380 128 V 188 L 416 224 H 484"/>
        <path d="M 668 120 V 172 L 710 214"/>

        <!-- Top & Bottom Tie-Lines spanning full banner -->
        <path d="M 396 34 H 740 L 774 68 H 1180 L 1214 34 H 1480 L 1520 74 V 156" opacity="0.7"/>
        <path d="M 368 362 H 680 L 716 326 H 1124 L 1160 362 H 1468 L 1514 316 V 248" opacity="0.7"/>

        <!-- Right Margin Bus -->
        <path d="M 1536 0 V 112 L 1486 162 V 270 L 1536 320 V 396"/>
        <path d="M 1584 196 H 1524 L 1492 228"/>
        <path d="M 1420 0 V 58 L 1384 94"/>
        <path d="M 1344 396 V 342 L 1308 306"/>
      </g>

      <!-- Layer 3: Glowing Signal Data-Packet Segments -->
      <g fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#neon-glow)">
        <!-- Cyan signal flowing toward the quote card -->
        <path stroke="var(--accent-cyan-vivid)" d="M 228 128 H 348 L 396 80 H 568"/>
        <path stroke="var(--accent-cyan-vivid)" d="M 52 38 V 88 L 116 152 V 218"/>
        <path stroke="var(--accent-cyan-vivid)" d="M 1160 362 H 1340"/>

        <!-- Magenta signal flowing along lower bus & right edge -->
        <path stroke="var(--accent-magenta-vivid)" d="M 204 324 H 412 L 456 280 H 636"/>
        <path stroke="var(--accent-magenta-vivid)" d="M 1536 44 V 112 L 1486 162 V 224"/>

        <!-- Volt signal accent on top tie-line & mid-bus -->
        <path stroke="var(--accent-volt)" d="M 560 34 H 740 L 774 68 H 856"/>
        <path stroke="var(--accent-volt)" d="M 444 262 H 556 L 604 214 H 676"/>
      </g>

      <!-- Layer 4: PCB Terminal Vias & Solder Nodes -->
      <g fill="var(--bg-canvas)" stroke-width="2.2">
        <!-- Active cyan vias -->
        <circle cx="348" cy="128" r="5" stroke="var(--accent-cyan-vivid)"/>
        <circle cx="628" cy="80" r="5.5" stroke="var(--accent-cyan-vivid)"/>
        <circle cx="116" cy="152" r="4.5" stroke="var(--accent-cyan-vivid)"/>
        <circle cx="764" cy="120" r="5" stroke="var(--accent-cyan-vivid)"/>
        <circle cx="1520" cy="156" r="4.5" stroke="var(--accent-cyan-vivid)"/>

        <!-- Active magenta vias -->
        <circle cx="456" cy="280" r="5.5" stroke="var(--accent-magenta-vivid)"/>
        <circle cx="764" cy="280" r="5" stroke="var(--accent-magenta-vivid)"/>
        <circle cx="1486" cy="162" r="4.5" stroke="var(--accent-magenta-vivid)"/>

        <!-- Active volt via -->
        <circle cx="604" cy="214" r="5" stroke="var(--accent-volt)"/>

        <!-- Idle solder nodes -->
        <circle cx="288" cy="262" r="5" stroke="var(--trace-idle)"/>
        <circle cx="484" cy="224" r="4.5" stroke="var(--trace-idle)"/>
        <circle cx="710" cy="214" r="4.5" stroke="var(--trace-idle)"/>
        <circle cx="168" cy="128" r="4.5" stroke="var(--trace-idle)"/>
        <circle cx="148" cy="268" r="4.5" stroke="var(--trace-idle)"/>
        <circle cx="1384" cy="94" r="4.5" stroke="var(--trace-idle)"/>
        <circle cx="1492" cy="228" r="4.5" stroke="var(--trace-idle)"/>
        <circle cx="1514" cy="248" r="4.5" stroke="var(--trace-idle)"/>
      </g>
    </svg>

    <div class="banner__rail banner__rail--left"></div>
    <div class="banner__rail banner__rail--right"></div>

    <blockquote class="quote-card">
      <p class="quote-card__text">
        “When you say things twice,<br>
        it means you care... <span class="quote-card__repeat">you care!</span>”
      </p>
      <footer class="quote-card__meta">
        <span class="quote-card__node" aria-hidden="true"></span>
        <span class="quote-card__rule" aria-hidden="true"></span>
        <span>The Manager, <span class="quote-card__source">Dilbert</span></span>
      </footer>
    </blockquote>
  </div>
</body>
</html>`;
}

function startFontServer(staticDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      if (reqPath === "/dark" || reqPath === "/light") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(buildHtml(reqPath.slice(1)));
        return;
      }
      const filePath = path.join(staticDir, decodeURIComponent(reqPath));
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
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
  const { chromium } = await import("@playwright/test");
  const { server, url } = await startFontServer(path.join(rootDir, "static"));
  const browser = await chromium.launch();

  try {
    for (const theme of ["dark", "light"]) {
      const page = await browser.newPage({
        viewport: { width: WIDTH, height: HEIGHT },
        deviceScaleFactor: 1,
      });
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(`${url}/${theme}`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      const dest = path.join(outDir, `linkedin-header-${theme}.png`);
      await page.screenshot({ path: dest, type: "png" });
      await page.close();
      console.log(`[linkedin] Exported ${path.relative(rootDir, dest)} (${WIDTH}x${HEIGHT})`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
