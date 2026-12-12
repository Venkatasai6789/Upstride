import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
// Plain ESM server module shared with server/index.mjs (types in server/argus-pass.d.mts).
import { ARGUS_PASS_PATH, argusPassHandler } from "./server/argus-pass.mjs";

/** Serves POST /api/argus-pass in `vite dev` and `vite preview`, so the secret stays on the server. */
function argusPass(env: Record<string, string>): Plugin {
  const handler = argusPassHandler(env);
  return {
    name: "upstride-argus-pass",
    configureServer(server) {
      server.middlewares.use(ARGUS_PASS_PATH, handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(ARGUS_PASS_PATH, handler);
    },
  };
}

export default defineConfig(({ mode }) => {
  // Loads every .env key for the server side only; the browser still only sees VITE_* keys.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss(), argusPass(env)],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
