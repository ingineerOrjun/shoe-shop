import { defineConfig, devices } from "@playwright/test";
import { rmSync } from "node:fs";

// Tests run against the dev server with a throwaway local database in .data-test/ (reset before each run).
export const ADMIN_PASSWORD = "playwright-test-password";
// To run parts of the suite side by side, give each its own TEST_PORT: it then gets its own server and database.
const PORT = Number(process.env.TEST_PORT || 5175);
const DATA_DIR = PORT === 5175 ? ".data-test" : `.data-test-${PORT}`;
// Fresh sample catalogue for every run. Done here, before the test server starts.
if (!process.env.TEST_WORKER_INDEX) rmSync(DATA_DIR, { recursive: true, force: true });

export default defineConfig({
  testDir: "tests",
  outputDir: PORT === 5175 ? "test-results" : `test-results/${PORT}`,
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
    env: { LOCAL_DATA_DIR: DATA_DIR, ADMIN_PASSWORD, ADMIN_SESSION_SECRET: "x".repeat(40), SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "", TELEGRAM_BOT_TOKEN: "", TELEGRAM_CHAT_ID: "", ORDER_LIMIT_PER_CONNECTION: "1000" },
  },
});
