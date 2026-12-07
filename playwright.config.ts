import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:41741",
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: "DEMO_FAST=1 DEMO_MODE=scripted npm run dev -- -p 41741 -H 127.0.0.1",
    url: "http://127.0.0.1:41741",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
