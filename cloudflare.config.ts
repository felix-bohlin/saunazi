import { bindings, defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    compatibilityDate: "2026-12-01",
    entrypoint: "./worker/index.ts",
    env: {
      AUTH_LIMITER: bindings.rateLimit({
        namespace: "1001",
        simple: { limit: 20, period: 60 },
      }),
      DB: bindings.d1({ name: "saunazi" }),
      PIN_PEPPER: bindings.secret(),
    },
    name: "saunazi",
    observability: { enabled: true },
  },
})
