// Production server: serves the built portal (dist/) and the API (sign-in, Argus pass).
//   npm run build && npm start        (reads .env; PORT defaults to 3000)
// Put it behind https (Cloudflare, nginx…): phone cameras only work on https pages.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApi } from "./api.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const api = createApi(process.env);

// Long-running server: close sessions of students who never came back and delete old logs, now and daily.
const cleanup = () =>
  api
    .cleanup()
    .then(({ ended, deletedLogs }) => {
      if (ended || deletedLogs) console.log(`[upstride] Clean-up: ${ended} timed-out session(s) closed, ${deletedLogs} old log(s) deleted.`);
    })
    .catch((err) => console.error("[upstride] Clean-up failed", err));
void cleanup();
setInterval(cleanup, 6 * 3600 * 1000).unref();

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

async function fileFor(urlPath) {
  const target = path.join(root, path.normalize(decodeURIComponent(urlPath)));
  if (!target.startsWith(root)) return null;
  try {
    const s = await stat(target);
    if (s.isFile()) return target;
  } catch {
    /* not found: fall through to the app shell */
  }
  return null;
}

http
  .createServer(async (req, res) => {
    const urlPath = new URL(req.url || "/", "http://local").pathname;
    if (api(req, res)) return;

    // Static assets, otherwise the SPA shell for client-side routes.
    const file = (await fileFor(urlPath)) || path.join(root, "index.html");
    const ext = path.extname(file);
    res.setHeader("Content-Type", TYPES[ext] || "application/octet-stream");
    res.setHeader(
      "Cache-Control",
      urlPath.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
    );
    createReadStream(file)
      .on("error", () => {
        res.statusCode = 500;
        res.end("Build the portal first: npm run build");
      })
      .pipe(res);
  })
  .listen(port, host, () => {
    console.log(`Upstride portal on http://${host === "0.0.0.0" ? "localhost" : host}:${port}`);
  });
