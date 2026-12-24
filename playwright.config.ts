import { defineConfig } from "@playwright/test";

const PORT = 3900;

export default defineConfig({
  timeout: 60_000,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1500, height: 1000 },
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  projects: [
    // Tests of TestPilot itself (Studio, generator API, in-browser runner)
    { name: "app", testDir: "tests/e2e" },
    // The Playwright code TestPilot generated from the example stories (npm run export:specs)
    { name: "generated", testDir: "tests/generated" },
  ],
  // Run `npm run build` first.
  webServer: { command: `npm run start -- -p ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
