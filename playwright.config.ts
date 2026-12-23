import { defineConfig, devices } from "@playwright/test"

const PORT = Number(process.env["E2E_PORT"] ?? 5180)

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env["CI"],
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { height: 720, width: 1280 },
      },
    },
    {
      name: "tablet",
      use: { ...devices["iPad (gen 7) landscape"], browserName: "chromium" },
    },
    {
      name: "phone",
      use: { ...devices["iPhone 13 landscape"], browserName: "chromium" },
    },
  ],
  reporter: process.env["CI"] ? "github" : "list",
  testDir: "e2e",
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "sv-SE",
    trace: "off",
  },
  webServer: {
    command: `pnpm build:sprites && pnpm exec vite dev --port ${PORT} --strictPort`,
    reuseExistingServer: !process.env["CI"],
    timeout: 120_000,
    url: `http://localhost:${PORT}/api/health`,
  },
})
