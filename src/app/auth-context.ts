import { createContext, useContext } from "react";
import type { StudentIdentity } from "@/lib/student-identity";

export type AuthStatus = "loading" | "signedIn" | "signedOut";

export interface AuthState {
  status: AuthStatus;
  /** Register number of the signed-in student (from the server session). */
  reg: string | null;
  /** Register number, Google name, email and photo of the signed-in student (null when signed out). */
  identity: StudentIdentity | null;
  /**
   * Google sign-in (college accounts only), then the server opens the portal session.
   * Resolves false when the student closed the Google window; throws an Error with a readable message on failure.
   */
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  /** Why the last session ended on its own (idle 10 min, portal closed), shown once on the landing page. */
  endedNotice: string | null;
  dismissEndedNotice: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
