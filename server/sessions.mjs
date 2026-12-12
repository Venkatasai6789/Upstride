// Upstride SERVER code: one live session per student, and the login log.
//
// Rules (agreed for Upstride):
//   - A session ends after 10 minutes without the student doing anything (IDLE_MS), or 5 minutes after the
//     page stops sending heartbeats, i.e. the tab was closed or the phone put the browser away (CLOSED_MS).
//   - While a session is live, the same account can't sign in on another device (it is refused and logged).
//   - Every session and every refused sign-in is written to Firestore `loginLogs` (kept LOG_KEEP_DAYS: this
//     server deletes logs past their `expireAt` at start-up and then daily; Firestore's own TTL needs billing).
// Firestore (server only; browsers are denied by firestore.rules):
//   activeSessions/{regNo}   the live session (survives a server restart)
//   loginLogs/{id}           one document per session or refused attempt
// The live state is kept in memory too, so heartbeats don't cost a Firestore write each time.
import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";

export const IDLE_MS = 10 * 60 * 1000;
export const CLOSED_MS = 5 * 60 * 1000;
const PERSIST_EVERY_MS = 2 * 60 * 1000; // write heartbeat times to Firestore at most this often
const SWEEP_EVERY_MS = 30 * 1000;
const LOG_KEEP_DAYS = 122; // the 4-month programme
const ENDED_NOTE_MS = 60 * 60 * 1000; // remember why a session ended, to tell the student once
const CLEANUP_EVERY_MS = 24 * 3600 * 1000;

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

/** Where the request came from (Cloudflare's headers first, since students arrive through the tunnel). */
export function clientInfo(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return {
    ip: String(req.headers["cf-connecting-ip"] || fwd || req.socket?.remoteAddress || "unknown"),
    country: req.headers["cf-ipcountry"] ? String(req.headers["cf-ipcountry"]) : null,
    ...describeDevice(req.headers["user-agent"]),
  };
}

const END_NOTES = {
  idle_10min: "You were signed out after 10 minutes without activity.",
  tab_closed: "You were signed out because the portal was closed.",
};

/** `db` is firebase-admin's Firestore, or null when it isn't set up (then every sign-in is refused). */
export function createSessions(db, opts = {}) {
  const idleMs = opts.idleMs ?? IDLE_MS;
  const closedMs = opts.closedMs ?? CLOSED_MS;
  const persistEveryMs = opts.persistEveryMs ?? PERSIST_EVERY_MS;
  const now = opts.now ?? (() => Date.now());

  const live = new Map(); // regNo -> session
  const ended = new Map(); // sid -> { reason, at }
  const locks = new Map(); // regNo -> promise (one change at a time per student)

  const sessionsCol = db?.collection("activeSessions");
  const logsCol = db?.collection("loginLogs");
  const expireAt = (t) => new Date(t + LOG_KEEP_DAYS * DAY_MS);

  // Restore live sessions after a server restart.
  const loaded = db
    ? sessionsCol.get().then((snap) => {
        for (const doc of snap.docs) {
          const d = doc.data();
          live.set(doc.id, {
            sid: d.sessionId,
            deviceId: d.deviceId,
            logId: d.logId,
            startedAt: d.startedAt.toMillis(),
            lastSeenAt: d.lastSeenAt.toMillis(),
            lastActiveAt: d.lastActiveAt.toMillis(),
            persistedAt: d.lastSeenAt.toMillis(),
          });
        }
      })
    : Promise.resolve();
  loaded.catch((err) => console.error("[upstride] Could not load live sessions from Firestore", err));

  function withLock(reg, fn) {
    const prev = locks.get(reg) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    locks.set(
      reg,
      next.catch(() => undefined).finally(() => {
        if (locks.get(reg) === next) locks.delete(reg);
      }),
    );
    return next;
  }

  /** Which rule ended this session, and when it ended, or null while it is live. */
  function expiry(s, t = now()) {
    const closedAt = s.lastSeenAt + closedMs;
    const idleAt = s.lastActiveAt + idleMs;
    if (t < closedAt && t < idleAt) return null;
    return closedAt <= idleAt
      ? { reason: "tab_closed", endedAt: s.lastSeenAt }
      : { reason: "idle_10min", endedAt: idleAt };
  }

  async function finish(reg, s, reason, endedAt) {
    live.delete(reg);
    ended.set(s.sid, { reason, at: now() });
    const batch = db.batch();
    batch.delete(sessionsCol.doc(reg));
    batch.update(logsCol.doc(s.logId), {
      status: "ended",
      endReason: reason,
      endedAt: new Date(endedAt),
      lastSeenAt: new Date(s.lastSeenAt),
      lastActiveAt: new Date(s.lastActiveAt),
      durationSec: Math.max(0, Math.round((endedAt - s.startedAt) / 1000)),
    });
    await batch.commit();
  }

  async function endIfExpired(reg) {
    const s = live.get(reg);
    if (!s) return null;
    const e = expiry(s);
    if (!e) return null;
    await finish(reg, s, e.reason, e.endedAt);
    return e.reason;
  }

  async function persist(reg, s) {
    s.persistedAt = now();
    await sessionsCol.doc(reg).update({ lastSeenAt: new Date(s.lastSeenAt), lastActiveAt: new Date(s.lastActiveAt) });
  }

  // End sessions whose tab was closed or that went idle, even if that student never comes back.
  const sweeper = db
    ? setInterval(() => {
        for (const reg of [...live.keys()]) {
          withLock(reg, () => endIfExpired(reg)).catch((err) =>
            console.error("[upstride] Could not end an expired session", err),
          );
        }
        for (const [sid, note] of ended) if (now() - note.at > ENDED_NOTE_MS) ended.delete(sid);
      }, SWEEP_EVERY_MS)
    : null;
  sweeper?.unref?.();

  /** Delete login logs past their `expireAt` (the 4-month retention). Returns how many were deleted. */
  async function deleteExpiredLogs() {
    let total = 0;
    for (;;) {
      const snap = await logsCol.where("expireAt", "<", new Date(now())).limit(400).get();
      if (snap.empty) return total;
      const batch = db.batch();
      for (const doc of snap.docs) batch.delete(doc.ref);
      await batch.commit();
      total += snap.size;
    }
  }
  const runCleanup = () =>
    deleteExpiredLogs()
      .then((n) => n && console.log(`[upstride] Deleted ${n} login log${n === 1 ? "" : "s"} past the 4-month retention.`))
      .catch((err) => console.error("[upstride] Could not delete old login logs", err));
  if (db && opts.cleanup !== false) runCleanup();
  const cleaner = db && opts.cleanup !== false ? setInterval(runCleanup, CLEANUP_EVERY_MS) : null;
  cleaner?.unref?.();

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

  return {
    ready: Boolean(db),
    logRefused,

    /**
     * Start a session for `reg` on `deviceId`. Returns { ok: true, sid } or { ok: false, status, detail }.
     * Refused (and logged) while the account is live on another device.
     */
    start({ reg, email, deviceId, client }) {
      if (!db) {
        return Promise.resolve({ ok: false, status: 503, detail: "Sign-in storage isn't set up on this server yet." });
      }
      return withLock(reg, async () => {
        await loaded;
        await endIfExpired(reg);
        const current = live.get(reg);
        if (current && current.deviceId !== deviceId) {
          await logRefused({ reason: "other_device_active", reg, email, deviceId, client });
          return {
            ok: false,
            status: 409,
            detail:
              "This account is already signed in on another device. Sign out there, or wait until it has been inactive for 10 minutes.",
          };
        }
        if (current) await finish(reg, current, "signed_in_again", now()); // same browser signing in again

        const t = now();
        const sid = crypto.randomBytes(18).toString("base64url");
        const logRef = logsCol.doc();
        const s = { sid, deviceId, logId: logRef.id, startedAt: t, lastSeenAt: t, lastActiveAt: t, persistedAt: t };
        const batch = db.batch();
        batch.set(sessionsCol.doc(reg), {
          sessionId: sid,
          deviceId,
          logId: logRef.id,
          email,
          startedAt: new Date(t),
          lastSeenAt: new Date(t),
          lastActiveAt: new Date(t),
          ip: client.ip,
          device: `${client.browser} on ${client.os} (${client.deviceType})`,
        });
        batch.set(logRef, {
          event: "session",
          status: "active",
          regNo: reg,
          email,
          startedAt: new Date(t),
          endedAt: null,
          durationSec: null,
          endReason: null,
          deviceId,
          ...client,
          expireAt: expireAt(t),
          createdAt: FieldValue.serverTimestamp(),
        });
        await batch.commit();
        live.set(reg, s);
        return { ok: true, sid };
      });
    },

    /**
     * Is this the student's live session? Counts as "seen" (the page is open); `active` = the student did
     * something since the last heartbeat. Returns { ok: true } or { ok: false, note } (why it ended, if known).
     */
    touch(reg, sid, { active = false } = {}) {
      if (!db) return Promise.resolve({ ok: false, note: null });
      return withLock(reg, async () => {
        await loaded;
        await endIfExpired(reg);
        const s = live.get(reg);
        if (!s || s.sid !== sid) return { ok: false, note: END_NOTES[ended.get(sid)?.reason] ?? null };
        const t = now();
        s.lastSeenAt = t;
        if (active) s.lastActiveAt = t;
        if (t - s.persistedAt >= persistEveryMs) await persist(reg, s);
        return { ok: true };
      });
    },

    /** Sign-out button. */
    signOut(reg, sid) {
      if (!db) return Promise.resolve();
      return withLock(reg, async () => {
        await loaded;
        const s = live.get(reg);
        if (s && s.sid === sid) await finish(reg, s, "signed_out", now());
      });
    },

    deleteExpiredLogs,

    /** Stop the background timers (tests). */
    close() {
      if (sweeper) clearInterval(sweeper);
      if (cleaner) clearInterval(cleaner);
    },
  };
}
