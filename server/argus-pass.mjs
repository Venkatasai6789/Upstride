// Upstride SERVER code: give the signed-in student a 5-minute Argus check-in pass.
// Ported from face-attendance/docs/upstride/make-pass.js (same pass format, same phone cookie).
//
// Server-only settings (never prefixed with VITE_, so Vite never ships them to the browser):
//   UPSTRIDE_SECRET       same value as UPSTRIDE_SECRET in Argus's .env
//   UPSTRIDE_STUDENT_REG  register number of the student this portal is signed in as.
//                         Stand-in until Upstride has real sign-in: replace `studentRegister()` with the
//                         register number from the login session. Never read it from the request.
import crypto from "node:crypto";

const PHONE_COOKIE = "upstride_phone";
const ONE_YEAR_S = 365 * 24 * 3600;
const PASS_LIFE_S = 5 * 60;

function b64url(buf) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function readCookie(header, name) {
  for (const part of (header || "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

function isHttps(req) {
  return Boolean(req.socket?.encrypted) || req.headers["x-forwarded-proto"] === "https";
}

/** The phone's permanent id: read from Upstride's cookie, or create one and set the cookie on `res`. */
export function phoneId(req, res) {
  const have = readCookie(req.headers.cookie, PHONE_COOKIE);
  if (have && /^[A-Za-z0-9_-]{22,64}$/.test(have)) return have;
  const id = b64url(crypto.randomBytes(24));
  // Secure on https; left off on plain-http localhost so the cookie still sticks in every dev browser.
  const secure = isHttps(req) ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${PHONE_COOKIE}=${id}; Max-Age=${ONE_YEAR_S}; Path=/; HttpOnly; SameSite=Lax${secure}`,
  );
  return id;
}

/**
 * @param {string} secret   shared secret (UPSTRIDE_SECRET)
 * @param {string} reg      register number of the signed-in student (from the session, NOT the request)
 * @param {string} device   phone id from phoneId(req, res)
 * @param {{event?: number, session?: number}} [opts]  Argus event id and 0-based session, if known
 */
export function makeArgusPass(secret, reg, device, opts = {}) {
  const payload = {
    reg: String(reg).trim().toUpperCase(),
    device: String(device),
    exp: Math.floor(Date.now() / 1000) + PASS_LIFE_S,
    nonce: b64url(crypto.randomBytes(16)),
  };
  if (opts.event != null) {
    payload.event = Number(opts.event);
    payload.session = Number(opts.session || 0);
  }
  const body = b64url(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", secret).update(`v1.${body}`).digest();
  return `v1.${body}.${b64url(sig)}`;
}

/** Register number of the student this request is signed in as. Replace with the real login session. */
function studentRegister(_req, env) {
  const reg = (env.UPSTRIDE_STUDENT_REG || "").trim();
  return reg || null;
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

/** Node/Connect handler for POST /api/argus-pass. `env` holds the server-only settings above. */
export function argusPassHandler(env) {
  return (req, res) => {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return sendJson(res, 405, { detail: "Use POST." });
    }
    const secret = env.UPSTRIDE_SECRET;
    if (!secret) {
      return sendJson(res, 503, {
        detail: "Attendance check-in is not set up on Upstride yet (UPSTRIDE_SECRET is missing).",
      });
    }
    const reg = studentRegister(req, env);
    if (!reg) {
      return sendJson(res, 401, { detail: "Sign in to Upstride to give attendance." });
    }
    const device = phoneId(req, res);
    return sendJson(res, 200, { pass: makeArgusPass(secret, reg, device) });
  };
}

export const ARGUS_PASS_PATH = "/api/argus-pass";
