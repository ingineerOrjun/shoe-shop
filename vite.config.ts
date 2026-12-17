import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { apiPlugin } from "./server/dev-plugin.ts";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode, command }) => {
  // The dev server may use the local JSON store; production builds never set this
  if (command === "serve") process.env.REELO_LOCAL_STORE ??= "1";
  // Server-side settings from .env (database, admin password, Telegram) for the local API
  for (const [k, v] of Object.entries(loadEnv(mode, root, ""))) process.env[k] ??= v;
  return {
    root,
    plugins: [react(), apiPlugin()],
  };
});
