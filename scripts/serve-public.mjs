#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startStaticServer } from "./static-server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "..", "public");
const port = Number(process.env.PORT || 4173);

const { url } = await startStaticServer(publicDir, { port, notFoundPage: true });
console.log(`Serving public/ at ${url}`);
