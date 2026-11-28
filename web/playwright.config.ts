import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 4175);

// The tests run against the resource folder: the host page (../html) and the
// themes (../themes; npm run build first for the default theme). They talk to
// the pages like client/main.lua does.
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
    command: "node tests/serve.mjs",
    url: `http://localhost:${port}/html/index.html`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(port) },
  },
});
