import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
  ".xml": "application/xml; charset=utf-8",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".pdf": "application/pdf",
};

/**
 * Starts a minimal local static HTTP server bound to 127.0.0.1.
 *
 * @param {string} rootDir - Directory to serve static files from.
 * @param {object} [options]
 * @param {number} [options.port=0] - Port to bind (0 selects an ephemeral port).
 * @param {boolean} [options.notFoundPage=false] - Serve <rootDir>/404.html on 404.
 * @param {(reqPath: string, res: http.ServerResponse) => boolean} [options.onRequest]
 *   Optional custom route handler; return true if the response was handled.
 */
export function startStaticServer(rootDir, { port = 0, notFoundPage = false, onRequest } = {}) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      if (onRequest && onRequest(reqPath, res)) {
        return;
      }

      let filePath = path.join(rootDir, decodeURIComponent(reqPath));
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }

      if (!fs.existsSync(filePath)) {
        if (notFoundPage) {
          const notFound = path.join(rootDir, "404.html");
          res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
          if (fs.existsSync(notFound)) {
            fs.createReadStream(notFound).pipe(res);
          } else {
            res.end("404 Not Found");
          }
          return;
        }
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(port, "127.0.0.1", () => {
      const address = server.address();
      resolve({ server, url: `http://127.0.0.1:${address.port}` });
    });
  });
}
