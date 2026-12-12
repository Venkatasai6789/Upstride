// Upstride SERVER code: give the signed-in student a 5-minute Argus check-in pass.
// Ported from face-attendance/docs/upstride/make-pass.js (same pass format, same phone cookie).
//
// Server-only settings (never prefixed with VITE_, so Vite never ships them to the browser):
//   UPSTRIDE_SECRET       same value as UPSTRIDE_SECRET in Argus's .env
// The register number comes from the signed-in session (server/auth.mjs), never from the request.
import crypto from "node:crypto";
import { addCookie, isHttps, readCookie } from "./auth.mjs";

const PHONE_COOKIE = "upstride_phone";
const ONE_YEAR_S = 365 * 24 * 3600;
const PASS_LIFE_S = 5 * 60;
const STUDENT_DOMAIN = "@klu.ac.in";

function b64url(buf) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** The phone's permanent id: read from Upstride's cookie, or create one and set the cookie on `res`. */
export function phoneId(req, res) {
  const have = readCookie(req.headers.cookie, PHONE_COOKIE);
  if (have && /^[A-Za-z0-9_-]{22,64}$/.test(have)) return have;
  const id = b64url(crypto.randomBytes(24));
  // Secure on https; left off on plain-http localhost so the cookie still sticks in every dev browser.
  const secure = isHttps(req) ? "; Secure" : "";
  addCookie(res, `${PHONE_COOKIE}=${id}; Max-Age=${ONE_YEAR_S}; Path=/; HttpOnly; SameSite=Lax${secure}`);
  return id;
}

/**
 * Register number for the pass: students sign in as registernumber@klu.ac.in, Argus knows them by the register
 * number alone, so "9924051005@klu.ac.in" → "9924051005". A plain register number is kept as it is.
 * Returns null for any other email domain.
 */
export function registerNumber(user) {
  const text = String(user || "").trim();
  const at = text.lastIndexOf("@");
  if (at < 0) return text.toUpperCase() || null;
  if (text.slice(at).toLowerCase() !== STUDENT_DOMAIN) return null;
  return text.slice(0, at).trim().toUpperCase() || null;
}

/**
 * @param {string} secret   shared secret (UPSTRIDE_SECRET)
 * @param {string} reg      signed-in student (register number or registernumber@klu.ac.in; from the session, NOT the request)
 * @param {string} device   phone id from phoneId(req, res)
 * @param {{event?: number, session?: number}} [opts]  Argus event id and 0-based session, if known
 */
export function makeArgusPass(secret, reg, device, opts = {}) {
  const number = registerNumber(reg);
  if (!number) throw new Error("Only @klu.ac.in accounts can get an Argus pass.");
  const payload = {
    reg: number,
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

/** POST /api/argus-pass for the signed-in student `reg` (from the session, never from the request). */
export function sendArgusPass(req, res, env, reg) {
  const secret = env.UPSTRIDE_SECRET;
  if (!secret) {
    return sendJson(res, 503, {
      detail: "Attendance check-in is not set up on Upstride yet (UPSTRIDE_SECRET is missing).",
    });
  }
  if (!registerNumber(reg)) {
    return sendJson(res, 403, { detail: "Sign in with your @klu.ac.in account to give attendance." });
  }
  const device = phoneId(req, res);
  return sendJson(res, 200, { pass: makeArgusPass(secret, reg, device) });
}

export function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}
