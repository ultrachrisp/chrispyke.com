#!/usr/bin/env node
/**
 * Fast zero-dependency internal link & asset checker for built Hugo output in public/.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "..", "public");

if (!fs.existsSync(publicDir)) {
  console.error("public/ directory does not exist. Run `npm run build` first.");
  process.exit(1);
}

function walkHtml(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, results);
    } else if (entry.name.endsWith(".html")) {
      results.push(full);
    }
  }
  return results;
}

const htmlFiles = walkHtml(publicDir);
const broken = [];
const attrRegex = /\b(?:href|src)=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi;

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const relFile = path.relative(publicDir, file);
  let match;

  while ((match = attrRegex.exec(html)) !== null) {
    const raw = match[1] ?? match[2] ?? match[3] ?? "";
    if (
      !raw ||
      raw.startsWith("#") ||
      raw.startsWith("mailto:") ||
      raw.startsWith("tel:") ||
      raw.startsWith("data:") ||
      raw.startsWith("http://") ||
      raw.startsWith("https://") ||
      raw.startsWith("//")
    ) {
      continue;
    }

    const cleanPath = decodeURIComponent(raw.split("#")[0].split("?")[0]);
    if (!cleanPath) continue;

    const target = cleanPath.startsWith("/")
      ? path.join(publicDir, cleanPath)
      : path.resolve(path.dirname(file), cleanPath);

    const exists =
      fs.existsSync(target) ||
      fs.existsSync(path.join(target, "index.html"));

    if (!exists) {
      broken.push({ source: relFile, link: raw });
    }
  }
}

if (broken.length > 0) {
  console.error(`Found ${broken.length} broken internal link(s):`);
  for (const item of broken) {
    console.error(`  - ${item.source} -> ${item.link}`);
  }
  process.exit(1);
}

console.log(`Checked ${htmlFiles.length} HTML files: 0 broken internal links.`);
