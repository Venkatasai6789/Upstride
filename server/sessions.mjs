// Upstride SERVER code: one live session per student, and the login log.
//
// Rules (agreed for Upstride):
//   - A session ends after 10 minutes without the student doing anything (IDLE_MS), or 5 minutes after the
//     page stops sending heartbeats, i.e. the tab was closed or the phone put the browser away (CLOSED_MS).
//   - While a session is live, the same account can't sign in on another device (it is refused and logged).
//   - Every session and every refused sign-in is written to Firestore `loginLogs` (kept LOG_KEEP_DAYS; old ones
//     are deleted by cleanup(), run daily by a cron job and at server start).
// Firestore (server only; browsers are denied by firestore.rules) holds ALL the state, so this works when the
// server runs as many short-lived copies (Vercel):
//   activeSessions/{regNo}   the live session; changed only inside transactions
//   loginLogs/{sessionId}    one document per session (id = session id), or an auto id for a refused attempt
// To keep Firestore writes low, heartbeat times are saved at most every PERSIST_EVERY_MS, so a session can end
// up to that much later than the exact limit (10–12 min idle, 5–7 min closed).
import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";

export const IDLE_MS = 10 * 60 * 1000;
export const CLOSED_MS = 5 * 60 * 1000;
const PERSIST_EVERY_MS = 2 * 60 * 1000;
const LOG_KEEP_DAYS = 122; // the 4-month programme
const DAY_MS = 24 * 3600 * 1000;

/** Browser, OS and kind of device from the User-Agent header (best effort). */
export function describeDevice(userAgent) {
  const ua = String(userAgent || "");
  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /CrOS/.test(ua)
            ? "ChromeOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "Unknown";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /Firefox\/|FxiOS/.test(ua)
          ? "Firefox"
          : /Chrome\/|CriOS/.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua)
              ? "Safari"
              : "Unknown";
  const deviceType = /iPad|Tablet/.test(ua) ? "tablet" : /Mobi|iPhone|Android/.test(ua) ? "mobile" : "desktop";
  return { browser, os, deviceType, userAgent: ua.slice(0, 400) };
}

/** Where the request came from (Cloudflare's or Vercel's headers first). */
export function clientInfo(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const country = req.headers["cf-ipcountry"] || req.headers["x-vercel-ip-country"];
  return {
    ip: String(req.headers["cf-connecting-ip"] || fwd || req.socket?.remoteAddress || "unknown"),
    country: country ? String(country) : null,
    ...describeDevice(req.headers["user-agent"]),
  };
}

const END_NOTES = {
  idle_10min: "You were signed out after 10 minutes without activity.",
  tab_closed: "You were signed out because the portal was closed.",
};

const ms = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : Number(v));

/** `db` is firebase-admin's Firestore, or null when it isn't set up (then every sign-in is refused). */
export function createSessions(db, opts = {}) {
  const idleMs = opts.idleMs ?? IDLE_MS;
  const closedMs = opts.closedMs ?? CLOSED_MS;
  const persistEveryMs = opts.persistEveryMs ?? PERSIST_EVERY_MS;
  const now = opts.now ?? (() => Date.now());

  const sessionsCol = db?.collection("activeSessions");
  const logsCol = db?.collection("loginLogs");
  const expireAt = (t) => new Date(t + LOG_KEEP_DAYS * DAY_MS);

  /** Which rule ended this session (Firestore data), and when, or null while it is live. */
  function expiry(d, t = now()) {
    const lastSeen = ms(d.lastSeenAt);
    const lastActive = ms(d.lastActiveAt);
    // + persistEveryMs: the saved times can be that old, so the limits are never shorter than agreed.
    const closedAt = lastSeen + closedMs + persistEveryMs;
    const idleAt = lastActive + idleMs + persistEveryMs;
    if (t < closedAt && t < idleAt) return null;
    return closedAt <= idleAt ? { reason: "tab_closed", endedAt: lastSeen } : { reason: "idle_10min", endedAt: lastActive + idleMs };
  }

  /** Inside a transaction: remove the live session and close its log. */
  function finishIn(tx, reg, d, reason, endedAt) {
    tx.delete(sessionsCol.doc(reg));
    tx.set(
      logsCol.doc(d.sessionId),
      {
        status: "ended",
        endReason: reason,
        endedAt: new Date(endedAt),
        lastSeenAt: d.lastSeenAt,
        lastActiveAt: d.lastActiveAt,
        durationSec: Math.max(0, Math.round((endedAt - ms(d.startedAt)) / 1000)),
      },
      { merge: true },
    );
  }

  /** Log a refused sign-in (wrong account, bad token, or already live on another device). */
  async function logRefused({ reason, reg = null, email = null, deviceId, client }) {
    if (!db) return;
    const t = now();
    await logsCol.add({
      event: "refused",
      refusedReason: reason,
      regNo: reg,
      email,
      at: new Date(t),
      deviceId: deviceId ?? null,
      ...client,
      expireAt: expireAt(t),
    });
  }

  /** End every session whose time is up (for students who never came back), and delete expired logs. */
  async function cleanup() {
    if (!db) return { ended: 0, deletedLogs: 0 };
    let ended = 0;
    const live = await sessionsCol.get();
    for (const doc of live.docs) {
      const done = await db.runTransaction(async (tx) => {
        const snap = await tx.get(doc.ref);
        if (!snap.exists) return false;
        const e = expiry(snap.data());
        if (!e) return false;
        finishIn(tx, doc.id, snap.data(), e.reason, e.endedAt);
        return true;
      });
      if (done) ended += 1;
    }
    let deletedLogs = 0;
    for (;;) {
      const snap = await logsCol.where("expireAt", "<", new Date(now())).limit(400).get();
      if (snap.empty) break;
      const batch = db.batch();
      for (const d of snap.docs) batch.delete(d.ref);
      await batch.commit();
      deletedLogs += snap.size;
    }
    return { ended, deletedLogs };
  }

  return {
    ready: Boolean(db),
    logRefused,
    cleanup,

    /**
     * Start a session for `reg` on `deviceId`. Returns { ok: true, sid } or { ok: false, status, detail }.
     * Refused (and logged) while the account is live on another device.
     */
    async start({ reg, email, name = null, picture = null, deviceId, client }) {
      if (!db) return { ok: false, status: 503, detail: "Sign-in storage isn't set up on this server yet." };
      const t = now();
      const sid = crypto.randomBytes(18).toString("base64url");
      const outcome = await db.runTransaction(async (tx) => {
        const ref = sessionsCol.doc(reg);
        const snap = await tx.get(ref);
        if (snap.exists) {
          const d = snap.data();
          const e = expiry(d, t);
          if (!e && d.deviceId !== deviceId) return "other_device";
          if (e) finishIn(tx, reg, d, e.reason, e.endedAt);
          else finishIn(tx, reg, d, "signed_in_again", t); // the same browser signing in again
        }
        tx.set(ref, {
          sessionId: sid,
          deviceId,
          email,
          name,
          picture,
          startedAt: new Date(t),
          lastSeenAt: new Date(t),
          lastActiveAt: new Date(t),
          ip: client.ip,
          device: `${client.browser} on ${client.os} (${client.deviceType})`,
        });
        tx.set(logsCol.doc(sid), {
          event: "session",
          status: "active",
          regNo: reg,
          email,
          name,
          startedAt: new Date(t),
          endedAt: null,
          durationSec: null,
          endReason: null,
          deviceId,
          ...client,
          expireAt: expireAt(t),
          createdAt: FieldValue.serverTimestamp(),
        });
        return "started";
      });
      if (outcome === "other_device") {
        await logRefused({ reason: "other_device_active", reg, email, deviceId, client });
        return {
          ok: false,
          status: 409,
          detail:
            "This account is already signed in on another device. Sign out there, or wait until it has been inactive for 10 minutes.",
        };
      }
      return { ok: true, sid };
    },

    /**
     * Is this the student's live session? Counts as "seen" (the page is open); `active` = the student did
     * something since the last heartbeat. Returns { ok: true, profile } (name, email and photo from their Google
     * account) or { ok: false, note } (why it ended, if known).
     */
    async touch(reg, sid, { active = false } = {}) {
      if (!db) return { ok: false, note: null };
      const ref = sessionsCol.doc(reg);
      const t = now();
      const snap = await ref.get();
      const d = snap.exists ? snap.data() : null;
      if (!d || d.sessionId !== sid) {
        const log = await logsCol.doc(sid).get();
        return { ok: false, note: END_NOTES[log.exists ? log.get("endReason") : ""] ?? null };
      }
      if (expiry(d, t)) {
        const reason = await db.runTransaction(async (tx) => {
          const again = await tx.get(ref);
          if (!again.exists || again.get("sessionId") !== sid) return null;
          const e = expiry(again.data(), t);
          if (!e) return null;
          finishIn(tx, reg, again.data(), e.reason, e.endedAt);
          return e.reason;
        });
        if (reason) return { ok: false, note: END_NOTES[reason] ?? null };
      }
      // Save heartbeat times only every couple of minutes (Firestore write budget).
      const update = {};
      if (t - ms(d.lastSeenAt) >= persistEveryMs) update.lastSeenAt = new Date(t);
      if (active && t - ms(d.lastActiveAt) >= persistEveryMs) update.lastActiveAt = new Date(t);
      if (Object.keys(update).length) {
        // Only if it is still this session (a sign-out may have happened meanwhile).
        await db.runTransaction(async (tx) => {
          const again = await tx.get(ref);
          if (again.exists && again.get("sessionId") === sid) tx.update(ref, update);
        });
      }
      return { ok: true, profile: { name: d.name ?? null, email: d.email ?? null, picture: d.picture ?? null } };
    },

    /** Sign-out button. */
    async signOut(reg, sid) {
      if (!db) return;
      const t = now();
      await db.runTransaction(async (tx) => {
        const ref = sessionsCol.doc(reg);
        const snap = await tx.get(ref);
        if (snap.exists && snap.get("sessionId") === sid) finishIn(tx, reg, snap.data(), "signed_out", t);
      });
    },
  };
}
