// Upstride SERVER code: checks the Google sign-in that the page did through Firebase.
//
// The page sends a Firebase ID token; this checks its signature and project (firebase-admin), then that it is a
// verified Google account @klu.ac.in. Rule 1: only college accounts get in.
import { registerNumber } from "./argus-pass.mjs";

const STUDENT_DOMAIN = "@klu.ac.in";
const NOT_COLLEGE = "Only college accounts (registernumber@klu.ac.in) can sign in to Upstride.";

/**
 * `auth` is firebase-admin's Auth (or null when Firebase isn't set up).
 * check() returns { ok: true, reg, email } or { ok: false, status, detail, reason, email? }.
 */
export function createFirebaseCheck(auth) {
  return {
    async check(idToken) {
      if (!auth) {
        return { ok: false, status: 503, reason: "not_set_up", detail: "Google sign-in isn't set up on this portal yet." };
      }
      if (typeof idToken !== "string" || idToken.length < 20 || idToken.length > 4096) {
        return { ok: false, status: 400, reason: "no_token", detail: "Sign in with Google first." };
      }
      let token;
      try {
        token = await auth.verifyIdToken(idToken);
      } catch {
        return {
          ok: false,
          status: 401,
          reason: "invalid_token",
          detail: "Your Google sign-in could not be confirmed. Try again.",
        };
      }
      const email = String(token.email || "").trim();
      const fromGoogle = token.firebase?.sign_in_provider === "google.com";
      const reg = email.toLowerCase().endsWith(STUDENT_DOMAIN) ? registerNumber(email) : null;
      if (!fromGoogle || token.email_verified !== true || !reg) {
        return { ok: false, status: 403, reason: "not_college_account", detail: NOT_COLLEGE, email };
      }
      // Name and photo from the Google account, shown in the student's own profile.
      const name = typeof token.name === "string" ? token.name.trim().slice(0, 120) : "";
      const picture = typeof token.picture === "string" && token.picture.startsWith("https://") ? token.picture : "";
      return { ok: true, reg, email, name: name || null, picture: picture || null };
    },
  };
}
