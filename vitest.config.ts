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
            miniflare: {
              bindings: {
                DEV_KEY: "test-key-for-vitest",
                PIN_PEPPER: "test-pepper-for-vitest",
              },
            },
          }),
        ],
        test: {
          include: ["tests/worker/**/*.test.ts"],
          name: "worker",
        },
      },
    ],
  },
})
