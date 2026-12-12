// Upstride SERVER code: sign-in for the student portal.
//
// Server-only settings (in .env, never prefixed with VITE_):
//   UPSTRIDE_LOGIN_USER            register number allowed to sign in (one account for now)
//   UPSTRIDE_LOGIN_PASSWORD_HASH   scrypt hash of its password: make it with `npm run make-login`
//   UPSTRIDE_SESSION_SECRET        signs the session cookie (made by `npm run make-login`)
//
// The password is checked here, on the server, against a hash. It is never in the page or in git.
import crypto from "node:crypto";

const SESSION_COOKIE = "upstride_session";
const SESSION_LIFE_S = 12 * 3600;
const MAX_FAILS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

function b64url(buf) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
function b64urlDecode(text) {
  return Buffer.from(text.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

export function readCookie(header, name) {
  for (const part of (header || "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

export function isHttps(req) {
  return Boolean(req.socket?.encrypted) || req.headers["x-forwarded-proto"] === "https";
}

/** Append a Set-Cookie header without dropping cookies set earlier in the same response. */
export function addCookie(res, cookie) {
  const prev = res.getHeader("Set-Cookie");
  const list = prev == null ? [] : Array.isArray(prev) ? prev : [String(prev)];
  res.setHeader("Set-Cookie", [...list, cookie]);
}

/** scrypt hash in the form `scrypt:<salt>:<hash>` (both base64url). */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, 32);
  return `scrypt:${b64url(salt)}:${b64url(hash)}`;
}

function checkPassword(password, stored) {
  const [kind, salt, hash] = String(stored || "").split(":");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const want = b64urlDecode(hash);
  const got = crypto.scryptSync(String(password), b64urlDecode(salt), want.length);
  return crypto.timingSafeEqual(got, want);
}

function sameText(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** One sign-in setup per server process. */
export function createAuth(env) {
  const user = (env.UPSTRIDE_LOGIN_USER || "").trim().toUpperCase();
  const passwordHash = env.UPSTRIDE_LOGIN_PASSWORD_HASH || "";
  let sessionSecret = env.UPSTRIDE_SESSION_SECRET || "";
  if (!sessionSecret) {
    sessionSecret = b64url(crypto.randomBytes(32));
    console.warn(
      "[upstride] UPSTRIDE_SESSION_SECRET is not set: using a temporary one (everyone is signed out on restart).",
    );
  }
  const configured = Boolean(user && passwordHash);
  const fails = new Map(); // ip -> { count, until }

  const sign = (body) =>
    b64url(crypto.createHmac("sha256", sessionSecret).update(body).digest());

  function sessionCookie(req, value, maxAge) {
    const secure = isHttps(req) ? "; Secure" : "";
    return `${SESSION_COOKIE}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax${secure}`;
  }

  function ipOf(req) {
    return String(req.headers["cf-connecting-ip"] || req.socket?.remoteAddress || "?");
  }

  return {
    configured,

    /** Register number of the signed-in student, or null. */
    currentUser(req) {
      const raw = readCookie(req.headers.cookie, SESSION_COOKIE);
      if (!raw) return null;
      const [body, sig] = raw.split(".");
      if (!body || !sig || !sameText(sig, sign(body))) return null;
      try {
        const data = JSON.parse(b64urlDecode(body).toString("utf8"));
        if (typeof data.reg !== "string" || typeof data.exp !== "number") return null;
        if (data.exp < Date.now() / 1000) return null;
        if (data.reg !== user) return null; // account removed or changed since sign-in
        return data.reg;
      } catch {
        return null;
      }
    },

    /** Returns { ok: true, reg } or { ok: false, status, detail }. Sets the session cookie on success. */
    login(req, res, username, password) {
      if (!configured) {
        return { ok: false, status: 503, detail: "Sign-in is not set up on this server yet." };
      }
      const ip = ipOf(req);
      const f = fails.get(ip);
      if (f && f.until > Date.now()) {
        const mins = Math.ceil((f.until - Date.now()) / 60000);
        return {
          ok: false,
          status: 429,
          detail: `Too many attempts. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`,
        };
      }
      const name = String(username || "").trim().toUpperCase();
      // Always run the hash check so a wrong username takes as long as a wrong password.
      const passOk = checkPassword(String(password || ""), passwordHash);
      if (!(passOk && sameText(name, user))) {
        const count = (f && f.until <= Date.now() && f.count >= MAX_FAILS ? 0 : f?.count || 0) + 1;
        fails.set(ip, { count, until: count >= MAX_FAILS ? Date.now() + LOCKOUT_MS : 0 });
        return { ok: false, status: 401, detail: "Register number or password is incorrect." };
      }
      fails.delete(ip);
      const body = b64url(
        JSON.stringify({ reg: user, exp: Math.floor(Date.now() / 1000) + SESSION_LIFE_S }),
      );
      addCookie(res, sessionCookie(req, `${body}.${sign(body)}`, SESSION_LIFE_S));
      return { ok: true, reg: user };
    },

    logout(req, res) {
      addCookie(res, sessionCookie(req, "", 0));
    },
  };
}
