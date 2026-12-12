import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
// Plain ESM server module shared with server/index.mjs (types in server/api.d.mts).
import { createApi } from "./server/api.mjs";

/** Serves /api/* (sign-in, Argus pass) in `vite dev` and `vite preview`, so secrets stay on the server. */
function upstrideApi(env: Record<string, string>): Plugin {
  const api = createApi(env);
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!api(req, res)) next();
  };
  return {
    name: "upstride-api",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(({ mode }) => {
  // Loads every .env key for the server side only; the browser still only sees VITE_* keys.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss(), upstrideApi(env)],
    // Let Cloudflare Tunnel addresses reach the dev/preview server (Vite blocks unknown hostnames).
    server: { allowedHosts: [".trycloudflare.com"] },
    preview: { allowedHosts: [".trycloudflare.com"] },
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
