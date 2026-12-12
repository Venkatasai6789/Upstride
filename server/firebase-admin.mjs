// Upstride SERVER code: one Firebase Admin app for the server (Google sign-in checks + Firestore).
//
// Settings (.env, server only):
//   VITE_FIREBASE_PROJECT_ID (or FIREBASE_PROJECT_ID)  the Firebase project, upstride-154bc
//   FIREBASE_SERVICE_ACCOUNT   path to the project's service-account key file (JSON). Needed for Firestore
//                              (sessions and login logs). Keep it OUTSIDE the project folder; never commit it.
//   FIREBASE_SERVICE_ACCOUNT_JSON   the same key's contents (raw JSON or base64), for hosts without files
//                              (Vercel environment variable). Used when set.
//   VITE_FIREBASE_EMULATORS=true   use the local emulators instead (development; no key needed)
import { existsSync, readFileSync } from "node:fs";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const APP_NAME = "upstride";

/** Returns { projectId, auth, db, problem } — db is null (with `problem` saying why) when Firestore can't be used. */
export function firebaseAdmin(env) {
  const projectId = (env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID || "").trim();
  if (!projectId) {
    return { projectId: "", auth: null, db: null, problem: "Google sign-in isn't set up on this portal yet." };
  }
  const emulators = env.VITE_FIREBASE_EMULATORS === "true";
  if (emulators) {
    // firebase-admin reads these from the process environment.
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099";
    process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
  }

  let credential;
  let problem = null;
  const keyPath = (env.FIREBASE_SERVICE_ACCOUNT || "").trim();
  const keyText = (env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (!emulators && keyText) {
    try {
      const key = JSON.parse(keyText.startsWith("{") ? keyText : Buffer.from(keyText, "base64").toString("utf8"));
      if (key.project_id !== projectId) problem = `The service-account key belongs to ${key.project_id}, not ${projectId}.`;
      else credential = cert(key);
    } catch {
      problem = "Sign-in storage isn't set up on this server yet (FIREBASE_SERVICE_ACCOUNT_JSON can't be read).";
    }
  } else if (!emulators) {
    if (!keyPath) {
      problem = "Sign-in storage isn't set up on this server yet (FIREBASE_SERVICE_ACCOUNT is missing).";
    } else if (!existsSync(keyPath)) {
      problem = "Sign-in storage isn't set up on this server yet (the service-account key file was not found).";
    } else {
      try {
        const key = JSON.parse(readFileSync(keyPath, "utf8"));
        if (key.project_id !== projectId) {
          problem = `The service-account key belongs to ${key.project_id}, not ${projectId}.`;
        } else {
          credential = cert(key);
        }
      } catch {
        problem = "Sign-in storage isn't set up on this server yet (the service-account key file can't be read).";
      }
    }
  }

  const app =
    getApps().find((a) => a.name === APP_NAME) ??
    initializeApp(credential ? { projectId, credential } : { projectId }, APP_NAME);
  if (problem) console.warn(`[upstride] ${problem}`);
  if (emulators) console.warn("[upstride] Using the Firebase emulators (Auth 127.0.0.1:9099, Firestore 127.0.0.1:8080).");

  return {
    projectId,
    // Checking Google ID tokens needs only the project ID, so it works even without the key.
    auth: getAuth(app),
    db: problem ? null : getFirestore(app),
    problem,
  };
}
