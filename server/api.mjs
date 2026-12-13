// Upstride SERVER API, shared by `vite dev` / `vite preview` (vite.config.ts) and production (server/index.mjs).
//   POST /api/session     { idToken }            → { reg }      Google sign-in (Firebase) → sets the session cookie
//   POST /api/heartbeat   { active }             → { ok }       page is open (every 60 s); active = student did something
//   GET  /api/argus-config (signed in)           → { url }      where Argus (face check) is right now
//   POST /api/argus-url   { url, ts, sig }       → { ok }       Argus reports its new tunnel address (HMAC-signed)
//   GET  /api/cron/cleanup (Vercel cron)         → ends timed-out sessions, deletes logs past retention
//   POST /api/logout                             → { ok: true } clears it
//   GET  /api/me                                 → { reg, name, email, picture } or 401 (from their Google account)
//   POST /api/argus-pass  (signed in)            → { pass }     Argus check-in pass for that student
import { phoneId, sendArgusPass, sendJson } from "./argus-pass.mjs";
import { createArgusAddress } from "./argus-address.mjs";
import { createAuth } from "./auth.mjs";
import { firebaseAdmin } from "./firebase-admin.mjs";
import { createFirebaseCheck } from "./firebase-auth.mjs";
import { clientInfo, createSessions } from "./sessions.mjs";

const MAX_BODY = 4 * 1024;

function readJson(req) {
  // Vercel's Node runtime has already read and parsed the body (req.body); use it.
  if (req.body !== undefined && req.body !== null) {
    const body = req.body;
    if (Buffer.isBuffer(body) || typeof body === "string") {
      const text = String(body);
      if (text.length > MAX_BODY) return Promise.resolve(null);
      try {
        return Promise.resolve(JSON.parse(text || "{}"));
      } catch {
        return Promise.resolve(null);
      }
    }
    return Promise.resolve(typeof body === "object" && JSON.stringify(body).length <= MAX_BODY ? body : null);
  }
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

/**
 * Returns a Node handler `(req, res) => boolean`: true when it answered the request.
 * Also `handler.cleanup()` (end timed-out sessions, delete old logs), for long-running servers to call daily.
 */
export function createApi(env) {
  const auth = createAuth(env);
  const firebase = firebaseAdmin(env);
  const google = createFirebaseCheck(firebase.auth);
  const sessions = createSessions(firebase.db);
  const argus = createArgusAddress(env, firebase.db);

  /** The signed-in student's register number if their session is still live, else clears the cookie. */
  async function liveUser(req, res, opts) {
    const cookie = auth.currentUser(req);
    if (!cookie) return { reg: null, note: null };
    const state = await sessions.touch(cookie.reg, cookie.sid, opts);
    if (state.ok) return { reg: cookie.reg, sid: cookie.sid, profile: state.profile, note: null };
    auth.logout(req, res);
    return { reg: null, note: state.note };
  }

  async function route(req, res, path) {
    const method = req.method || "GET";
    if (method === "POST" && !sameSite(req)) {
      return sendJson(res, 403, { detail: "This request did not come from the Upstride portal." });
    }

    if (path === "/api/me" && method === "GET") {
      const { reg, profile } = await liveUser(req, res);
      return reg ? sendJson(res, 200, { reg, ...profile }) : sendJson(res, 401, { detail: "Not signed in." });
    }
    if (path === "/api/heartbeat" && method === "POST") {
      const body = await readJson(req);
      const { reg, note } = await liveUser(req, res, { active: body?.active === true });
      return reg ? sendJson(res, 200, { ok: true }) : sendJson(res, 401, { detail: note || "Your session has ended." });
    }
    if (path === "/api/session" && method === "POST") {
      const body = await readJson(req);
      const deviceId = phoneId(req, res);
      const client = clientInfo(req);
      const result = await google.check(body?.idToken);
      if (!result.ok) {
        if (result.reason === "not_college_account" || result.reason === "invalid_token") {
          await sessions
            .logRefused({ reason: result.reason, email: result.email ?? null, deviceId, client })
            .catch((err) => console.error("[upstride] Could not write the login log", err));
        }
        return sendJson(res, result.status, { detail: result.detail });
      }
      const started = await sessions.start({
        reg: result.reg,
        email: result.email,
        name: result.name,
        picture: result.picture,
        deviceId,
        client,
      });
      if (!started.ok) return sendJson(res, started.status, { detail: started.detail });
      auth.startSession(req, res, result.reg, started.sid);
      return sendJson(res, 200, { reg: result.reg, name: result.name, email: result.email, picture: result.picture });
    }
    if (path === "/api/logout" && method === "POST") {
      const cookie = auth.currentUser(req);
      if (cookie) await sessions.signOut(cookie.reg, cookie.sid);
      auth.logout(req, res);
      return sendJson(res, 200, { ok: true });
    }
    if (path === "/api/argus-config" && method === "GET") {
      const { reg } = await liveUser(req, res);
      if (!reg) return sendJson(res, 401, { detail: "Your session has ended. Sign in again to give attendance." });
      return sendJson(res, 200, { url: await argus.current() });
    }
    if (path === "/api/argus-url" && method === "POST") {
      const result = await argus.report(await readJson(req));
      if (result.ok) console.log(`[upstride] Argus is now at ${result.url}`);
      return result.ok ? sendJson(res, 200, { ok: true }) : sendJson(res, result.status, { detail: result.detail });
    }
    if (path === "/api/cron/cleanup" && method === "GET") {
      // Vercel cron sends "Authorization: Bearer <CRON_SECRET>".
      const want = env.CRON_SECRET ? `Bearer ${env.CRON_SECRET}` : null;
      if (!want || req.headers.authorization !== want) return sendJson(res, 401, { detail: "Not allowed." });
      return sendJson(res, 200, await sessions.cleanup());
    }
    if (path === "/api/argus-pass" && method === "POST") {
      const { reg } = await liveUser(req, res);
      if (!reg) return sendJson(res, 401, { detail: "Your session has ended. Sign in again to give attendance." });
      return sendArgusPass(req, res, env, reg);
    }
    return sendJson(res, 404, { detail: "Not found." });
  }

  /** Answers /api/* (resolves once the response is sent). */
  async function handle(req, res) {
    const path = new URL(req.url || "/", "http://local").pathname;
    try {
      await route(req, res, path);
    } catch (err) {
      console.error("[upstride] API error", err);
      if (!res.headersSent) sendJson(res, 500, { detail: "Something went wrong. Try again." });
    }
  }

  const handler = (req, res) => {
    const path = new URL(req.url || "/", "http://local").pathname;
    if (!path.startsWith("/api/")) return false;
    void handle(req, res);
    return true;
  };
  handler.handle = handle;
  handler.cleanup = () => sessions.cleanup();
  return handler;
}
