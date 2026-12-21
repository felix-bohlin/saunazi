import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin"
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
          cloudflareTest(async () => ({
            miniflare: {
              bindings: {
                PIN_PEPPER: "test-pepper",
                TEST_MIGRATIONS: await readD1Migrations("migrations"),
              },
            },
            config: true,
          })),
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
