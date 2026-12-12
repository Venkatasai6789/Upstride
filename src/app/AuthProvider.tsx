import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { LandingPage } from "@/pages/LandingPage";
import { AuthContext, useAuth, type AuthState, type AuthStatus } from "./auth-context";

async function readDetail(res: Response, fallback: string) {
  try {
    const body = (await res.json()) as { detail?: unknown };
    return typeof body.detail === "string" ? body.detail : fallback;
  } catch {
    return fallback;
  }
}

/** Session lives in an HttpOnly cookie set by the server; the page only asks who is signed in. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [reg, setReg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { credentials: "same-origin" })
      .then(async (res) => (res.ok ? ((await res.json()) as { reg: string }) : null))
      .catch(() => null)
      .then((me) => {
        if (!alive) return;
        setReg(me?.reg ?? null);
        setStatus(me ? "signedIn" : "signedOut");
      });
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    let res: Response;
    try {
      res = await fetch("/api/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
    } catch {
      throw new Error("Could not reach the portal. Check your connection and try again.");
    }
    if (!res.ok) throw new Error(await readDetail(res, "Sign-in failed. Try again."));
    const body = (await res.json()) as { reg: string };
    setReg(body.reg);
    setStatus("signedIn");
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      setReg(null);
      setStatus("signedOut");
    }
  }, []);

  const value = useMemo<AuthState>(
    () => ({ status, reg, login, logout }),
    [status, reg, login, logout],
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
