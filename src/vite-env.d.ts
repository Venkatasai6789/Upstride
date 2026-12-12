/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_S04_WHATSAPP_URL?: string;
  /** Argus (face-attendance) https address, e.g. its Cloudflare tunnel. Public, not a secret. */
  readonly VITE_ARGUS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
