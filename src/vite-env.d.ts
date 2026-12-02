/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_S04_WHATSAPP_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
