// Upstride SERVER code: the portal's session cookie.
//
// Students sign in with Google (checked in firebase-auth.mjs); after that this cookie says who they are.
// Server-only setting (in .env, never prefixed with VITE_):
//   UPSTRIDE_SESSION_SECRET   signs the session cookie. Make one with:
//                             node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
import crypto from "node:crypto";

const SESSION_COOKIE = "upstride_session";
const SESSION_LIFE_S = 12 * 3600;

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

function sameText(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** One sign-in setup per server process. */
export function createAuth(env) {
  let sessionSecret = env.UPSTRIDE_SESSION_SECRET || "";
  if (!sessionSecret) {
    sessionSecret = b64url(crypto.randomBytes(32));
    console.warn(
      "[upstride] UPSTRIDE_SESSION_SECRET is not set: using a temporary one (everyone is signed out on restart).",
    );
  }

  const sign = (body) =>
    b64url(crypto.createHmac("sha256", sessionSecret).update(body).digest());

  function sessionCookie(req, value, maxAge) {
    const secure = isHttps(req) ? "; Secure" : "";
    return `${SESSION_COOKIE}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax${secure}`;
  }

  return {
    /** { reg, sid } from a valid session cookie, or null. Whether that session is still live: sessions.mjs. */
    currentUser(req) {
      const raw = readCookie(req.headers.cookie, SESSION_COOKIE);
      if (!raw) return null;
      const [body, sig] = raw.split(".");
      if (!body || !sig || !sameText(sig, sign(body))) return null;
      try {
        const data = JSON.parse(b64urlDecode(body).toString("utf8"));
        if (typeof data.reg !== "string" || typeof data.sid !== "string" || typeof data.exp !== "number") return null;
        if (data.exp < Date.now() / 1000) return null;
        return { reg: data.reg, sid: data.sid };
      } catch {
        return null;
      }
    },

    /** Session cookie for a student whose Google sign-in was confirmed (`sid` = the live session in sessions.mjs). */
    startSession(req, res, reg, sid) {
      const body = b64url(
        JSON.stringify({ reg, sid, exp: Math.floor(Date.now() / 1000) + SESSION_LIFE_S }),
      );
      addCookie(res, sessionCookie(req, `${body}.${sign(body)}`, SESSION_LIFE_S));
    },

    logout(req, res) {
      addCookie(res, sessionCookie(req, "", 0));
    },
  };
}
