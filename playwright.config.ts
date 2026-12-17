import { defineConfig, devices } from "@playwright/test";
import { rmSync } from "node:fs";

// Tests run against the dev server with a throwaway local database in .data-test/ (reset before each run).
export const ADMIN_PASSWORD = "playwright-test-password";
// Fresh sample catalogue for every run. Done here, before the test server starts.
if (!process.env.TEST_WORKER_INDEX) rmSync(".data-test", { recursive: true, force: true });
const PORT = 5175;

export default defineConfig({
  testDir: "tests",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", channel: process.env.PW_CHANNEL || undefined },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, testIgnore: /mobile\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}/api/catalog`,
    reuseExistingServer: false,
    env: { LOCAL_DATA_DIR: ".data-test", ADMIN_PASSWORD, ADMIN_SESSION_SECRET: "x".repeat(40), SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "", TELEGRAM_BOT_TOKEN: "", TELEGRAM_CHAT_ID: "", ORDER_LIMIT_PER_CONNECTION: "1000" },
  },
});
