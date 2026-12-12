// Firebase in the browser: Google sign-in only. Loaded on demand (dynamic import) so the landing page stays light.
// The server still decides who is signed in: it checks the Google ID token and sets the portal's session cookie.
import { initializeApp } from "firebase/app";
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";

/** Students sign in with their college account: <register number>@klu.ac.in. */
export const STUDENT_DOMAIN = "klu.ac.in";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/** Signals a sign-in that should show a message to the student (not a crash). */
export class SignInError extends Error {}

let auth: Auth | null = null;

function getFirebaseAuth(): Auth {
  if (auth) return auth;
  if (!config.apiKey || !config.authDomain || !config.projectId || !config.appId) {
    throw new SignInError("Google sign-in isn't set up on this portal yet.");
  }
  auth = getAuth(initializeApp(config));
  if (import.meta.env.VITE_FIREBASE_EMULATORS === "true") {
    // Local development: fake Google accounts from the Auth emulator (`firebase emulators:start`).
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return auth;
}

function isStudent(user: User) {
  return Boolean(user.emailVerified && user.email?.toLowerCase().endsWith(`@${STUDENT_DOMAIN}`));
}

/** The college account Firebase still remembers in this browser, if any (for "Continue as …"). */
export async function rememberedStudent(): Promise<User | null> {
  const a = getFirebaseAuth();
  await a.authStateReady();
  return a.currentUser && isStudent(a.currentUser) ? a.currentUser : null;
}

/**
 * Google sign-in popup limited to college accounts. Returns a fresh Google ID token for the server to check.
 * Returns null when the student closed the popup.
 */
export async function signInWithGoogle(): Promise<string | null> {
  const a = getFirebaseAuth();
  let user = a.currentUser && isStudent(a.currentUser) ? a.currentUser : null;
  if (!user) {
    const provider = new GoogleAuthProvider();
    // Ask Google to offer college accounts; the server still checks the domain itself.
    provider.setCustomParameters({ hd: STUDENT_DOMAIN, prompt: "select_account" });
    try {
      user = (await signInWithPopup(a, provider)).user;
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return null;
      if (code === "auth/popup-blocked") {
        throw new SignInError("Your browser blocked the Google window. Allow pop-ups for this site and try again.");
      }
      if (code === "auth/network-request-failed") {
        throw new SignInError("Could not reach Google. Check your connection and try again.");
      }
      throw new SignInError("Google sign-in didn't work. Try again.");
    }
    if (!isStudent(user)) {
      await signOut(a);
      throw new SignInError(`Use your college account (registernumber@${STUDENT_DOMAIN}) to sign in.`);
    }
  }
  return user.getIdToken(true);
}

/** Forget the Google account in this browser too (portal sign-out). */
export async function signOutOfGoogle(): Promise<void> {
  let a: Auth;
  try {
    a = getFirebaseAuth();
  } catch {
    return; // Firebase isn't set up: nothing to sign out of
  }
  await signOut(a);
}
