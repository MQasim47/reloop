import { defineConfig, devices } from "@playwright/test";

/**
 * One full-loop test. By default it builds and starts the production app on port 3210.
 * Set PW_BASE_URL to test an app that is already running (e.g. `npm run dev`).
 * Set CHROME_PATH to use an already-installed Chromium instead of `npx playwright install chromium`.
 */
const PORT = 3210;
const baseURL = process.env.PW_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : undefined,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 860 } } }],
  webServer: process.env.PW_BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run start -- -p ${PORT}`,
        url: baseURL,
        // Always demo data, whatever .env.local says: the test must never touch a live project.
        env: { NEXT_PUBLIC_DATA_MODE: "demo" },
        timeout: 300_000,
        reuseExistingServer: !process.env.CI,
      },
});
