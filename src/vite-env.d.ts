/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_S04_WHATSAPP_URL?: string;
  /** Argus (face-attendance) https address, e.g. its Cloudflare tunnel. Public, not a secret. */
  readonly VITE_ARGUS_URL?: string;
  /** Firebase web config for project upstride-154bc (public by design: it only names the project). */
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  /** "true" = use the local Firebase emulators (development only). */
  readonly VITE_FIREBASE_EMULATORS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
