// Upstride SERVER code: where Argus (face check) is reachable right now.
//
// Argus runs on the organiser's laptop behind a Cloudflare quick tunnel whose address changes on every start.
// Argus reports its new address itself: POST /api/argus-url { url, ts, sig } where
//   sig = base64url(HMAC-SHA256(UPSTRIDE_SECRET, "argus-url.v1." + url + "." + ts))
// (the same secret Argus already shares with Upstride for check-in passes). It is stored in Firestore
// config/argus, and the check-in page asks GET /api/argus-config for it, so no rebuild or redeploy is needed.
// ARGUS_URL / VITE_ARGUS_URL in the environment is the fallback until Argus has reported.
import crypto from "node:crypto";

const MAX_SKEW_S = 5 * 60;

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function sameText(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** The address as Upstride stores it: https origin only (no path), or null if it isn't one. */
export function cleanArgusUrl(raw) {
  try {
    const u = new URL(String(raw));
    if (u.protocol !== "https:" || u.username || u.password) return null;
    return u.origin;
  } catch {
    return null;
  }
}

export function signArgusUrl(secret, url, ts) {
  return b64url(crypto.createHmac("sha256", secret).update(`argus-url.v1.${url}.${ts}`).digest());
}

export function createArgusAddress(env, db) {
  const secret = env.UPSTRIDE_SECRET || "";
  const fallback = cleanArgusUrl((env.ARGUS_URL || env.VITE_ARGUS_URL || "").trim());
  const doc = db?.collection("config").doc("argus");

  return {
    /** Returns { ok: true, url } or { ok: false, status, detail }. */
    async report(body, nowMs = Date.now()) {
      if (!secret || !doc) return { ok: false, status: 503, detail: "Upstride isn't set up to receive the Argus address." };
      const url = cleanArgusUrl(body?.url);
      const ts = Number(body?.ts);
      if (!url || !Number.isFinite(ts) || typeof body?.sig !== "string") {
        return { ok: false, status: 400, detail: "Send url (https), ts and sig." };
      }
      if (Math.abs(nowMs / 1000 - ts) > MAX_SKEW_S) {
        return { ok: false, status: 401, detail: "Timestamp too old or in the future (check the laptop's clock)." };
      }
      if (!sameText(body.sig, signArgusUrl(secret, url, ts))) {
        return { ok: false, status: 401, detail: "Bad signature (UPSTRIDE_SECRET differs between Argus and Upstride)." };
      }
      await doc.set({ url, updatedAt: new Date(nowMs) });
      return { ok: true, url };
    },

    /** The current Argus address, or null when none is known. */
    async current() {
      if (doc) {
        const snap = await doc.get();
        const url = snap.exists ? cleanArgusUrl(snap.get("url")) : null;
        if (url) return url;
      }
      return fallback;
    },
  };
}
