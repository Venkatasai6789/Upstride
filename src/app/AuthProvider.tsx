import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { LandingPage } from "@/pages/LandingPage";
import type { StudentIdentity } from "@/lib/student-identity";
import { AuthContext, useAuth, type AuthState, type AuthStatus } from "./auth-context";

/** The server's /api/me and /api/session answer: register number plus name, email and photo from Google. */
function toIdentity(body: unknown): StudentIdentity | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const reg = text(b.reg);
  return reg ? { reg, name: text(b.name), email: text(b.email), picture: text(b.picture) } : null;
}

async function readDetail(res: Response, fallback: string) {
  try {
    const body = (await res.json()) as { detail?: unknown };
    return typeof body.detail === "string" ? body.detail : fallback;
  } catch {
    return fallback;
  }
}

const HEARTBEAT_MS = 60 * 1000;
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

/**
 * While signed in, tell the server every 60 s that the page is still open, and whether the student did anything.
 * The server ends the session after 10 min without activity or 5 min without heartbeats (tab closed), and when
 * it does, the next heartbeat gets 401 and `onEnded` runs with the reason.
 */
function useHeartbeat(enabled: boolean, onEnded: (detail: string | null) => void) {
  useEffect(() => {
    if (!enabled) return;
    let active = false;
    let stopped = false;
    const markActive = () => {
      active = true;
    };
    const beat = async () => {
      if (stopped) return;
      const wasActive = active;
      active = false;
      try {
        const res = await fetch("/api/heartbeat", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active: wasActive }),
        });
        if (res.status === 401 && !stopped) {
          stopped = true;
          onEnded(await readDetail(res, ""));
        }
      } catch {
        active ||= wasActive; // offline for a moment: try again on the next beat
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        markActive();
        void beat(); // back from another app or tab: find out at once if the session ended meanwhile
      }
    };
    for (const name of ACTIVITY_EVENTS) window.addEventListener(name, markActive, { passive: true, capture: true });
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(beat, HEARTBEAT_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, markActive, { capture: true });
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, onEnded]);
}

/** Session lives in an HttpOnly cookie set by the server; the page only asks who is signed in. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [identity, setIdentity] = useState<StudentIdentity | null>(null);
  const reg = identity?.reg ?? null;
  const [endedNotice, setEndedNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { credentials: "same-origin" })
      .then(async (res) => (res.ok ? toIdentity(await res.json()) : null))
      .catch(() => null)
      .then((me) => {
        if (!alive) return;
        setIdentity(me);
        setStatus(me ? "signedIn" : "signedOut");
      });
    return () => {
      alive = false;
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const firebase = await import("@/lib/firebase");
    const idToken = await firebase.signInWithGoogle();
    if (!idToken) return false; // closed the Google window
    let res: Response;
    try {
      res = await fetch("/api/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
    } catch {
      throw new Error("Could not reach the portal. Check your connection and try again.");
    }
    if (!res.ok) {
      const detail = await readDetail(res, "Sign-in failed. Try again.");
      await firebase.signOutOfGoogle(); // let them pick another account next time
      throw new Error(detail);
    }
    setIdentity(toIdentity(await res.json()));
    setEndedNotice(null);
    setStatus("signedIn");
    return true;
  }, []);

  const onEnded = useCallback((detail: string | null) => {
    setIdentity(null);
    setEndedNotice(detail || "Your session has ended. Sign in again to continue.");
    setStatus("signedOut");
  }, []);
  useHeartbeat(status === "signedIn", onEnded);
  const dismissEndedNotice = useCallback(() => setEndedNotice(null), []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
      await import("@/lib/firebase").then((f) => f.signOutOfGoogle()).catch(() => undefined);
    } finally {
      setIdentity(null);
      setStatus("signedOut");
    }
  }, []);

  const value = useMemo<AuthState>(
    () => ({ status, reg, identity, signInWithGoogle, logout, endedNotice, dismissEndedNotice }),
    [status, reg, identity, signInWithGoogle, logout, endedNotice, dismissEndedNotice],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Route guard: signed-out visitors see the landing page at "/"; any other portal page sends them there.
 */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas" role="status">
        <Loader2
          className="size-5 animate-spin text-icon motion-reduce:animate-none"
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <span className="sr-only">Loading the portal…</span>
      </div>
    );
  }
  if (status === "signedOut") {
    if (location.pathname === "/") return <LandingPage />;
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
