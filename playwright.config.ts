import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  globalTeardown: "./e2e/global-teardown.ts",
  timeout: 60_000,
  workers: 1,
  fullyParallel: false,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "./e2e/stack.sh",
    // stack.sh starts rooms -> pages -> vite in order, so Vite (started
    // last) answering means the whole stack is ready.
    url: "http://localhost:5173/",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
