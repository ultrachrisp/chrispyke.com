import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const rootDir = process.cwd();

test.describe("Private CV Privacy & PDF Export Validation", () => {
  test("production public/ directory excludes /cv/", () => {
    expect(fs.existsSync(path.join(rootDir, "public", "cv"))).toBe(false);
  });

  test("exported Light and Dark CV PDFs are valid when dist-cv/ exists", () => {
    const distCvDir = path.join(rootDir, "dist-cv");
    test.skip(!fs.existsSync(distCvDir), "Run `npm run build:cv` to validate exported PDFs.");

    for (const file of ["chris-pyke-cv.pdf", "chris-pyke-cv-dark.pdf"]) {
      const pdfPath = path.join(distCvDir, file);
      expect(fs.existsSync(pdfPath), `Missing ${file}`).toBe(true);
      const buf = fs.readFileSync(pdfPath);
      expect(buf.byteLength).toBeGreaterThan(5_000);
      expect(buf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    }
  });
});
