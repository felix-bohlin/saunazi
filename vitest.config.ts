import { cloudflareTest } from "@cloudflare/vitest-plugin"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
          name: "unit",
        },
      },
      {
        plugins: [
          cloudflareTest({
            config: true,
            miniflare: { bindings: { PIN_PEPPER: "test-pepper-for-vitest" } },
          }),
        ],
        test: {
          include: ["tests/worker/**/*.test.ts"],
          name: "worker",
          setupFiles: ["tests/worker/setup.ts"],
        },
      },
    ],
  },
})
