// Upstride SERVER API, shared by `vite dev` / `vite preview` (vite.config.ts) and production (server/index.mjs).
//   POST /api/login       { username, password } → { reg }      sets the session cookie
//   POST /api/logout                             → { ok: true } clears it
//   GET  /api/me                                 → { reg } or 401
//   POST /api/argus-pass  (signed in)            → { pass }     Argus check-in pass for that student
import { sendArgusPass, sendJson } from "./argus-pass.mjs";
import { createAuth } from "./auth.mjs";

const MAX_BODY = 4 * 1024;

function readJson(req) {
  return new Promise((resolve) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        resolve(null);
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        resolve(null);
      }
    });
    req.on("error", () => resolve(null));
  });
}

/** Refuse POSTs sent by other websites (the session cookie is SameSite=Lax as well). */
function sameSite(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin fetches from some browsers, curl
  try {
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Returns a Node handler `(req, res) => boolean`: true when it answered the request. */
export function createApi(env) {
  const auth = createAuth(env);
  if (!auth.configured) {
    console.warn("[upstride] Sign-in is not set up: run `npm run make-login` to create it in .env.");
  }

  async function route(req, res, path) {
    const method = req.method || "GET";
    if (method === "POST" && !sameSite(req)) {
      return sendJson(res, 403, { detail: "This request did not come from the Upstride portal." });
    }

    if (path === "/api/me" && method === "GET") {
      const reg = auth.currentUser(req);
      return reg ? sendJson(res, 200, { reg }) : sendJson(res, 401, { detail: "Not signed in." });
    }
    if (path === "/api/login" && method === "POST") {
      const body = await readJson(req);
      if (!body) return sendJson(res, 400, { detail: "Send your register number and password." });
      const result = auth.login(req, res, body.username, body.password);
      return result.ok
        ? sendJson(res, 200, { reg: result.reg })
        : sendJson(res, result.status, { detail: result.detail });
    }
    if (path === "/api/logout" && method === "POST") {
      auth.logout(req, res);
      return sendJson(res, 200, { ok: true });
    }
    if (path === "/api/argus-pass" && method === "POST") {
      const reg = auth.currentUser(req);
      if (!reg) return sendJson(res, 401, { detail: "Your session has ended. Sign in again to give attendance." });
      return sendArgusPass(req, res, env, reg);
    }
    return sendJson(res, 404, { detail: "Not found." });
  }

  return (req, res) => {
    const path = new URL(req.url || "/", "http://local").pathname;
    if (!path.startsWith("/api/")) return false;
    route(req, res, path).catch((err) => {
      console.error("[upstride] API error", err);
      if (!res.headersSent) sendJson(res, 500, { detail: "Something went wrong. Try again." });
    });
    return true;
  };
}
