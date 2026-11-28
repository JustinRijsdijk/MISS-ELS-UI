import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 4175);

// The tests run against the production build in ../html (npm run build first),
// served by `vite preview`; they talk to it like client/main.lua does.
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}/`,
    trace: "on-first-retry",
    // FiveM's NUI runs at 1920x1080 for most players
    viewport: { width: 1920, height: 1080 },
    launchOptions: {
      // lets a machine with a pre-installed Chromium skip `playwright install`
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    },
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1920, height: 1080 },
      },
    },
  ],
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: !process.env.CI,
  },
});
