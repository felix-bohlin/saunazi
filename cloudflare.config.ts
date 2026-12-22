import { bindings, defineConfig } from "cf/config"

export default defineConfig((ctx) => ({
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
      MIN_PLAY_RATIO: bindings.text(ctx.mode === "production" ? "0.9" : "0"),
      PIN_PEPPER: bindings.secret(),
      RUN_LIMITER: bindings.rateLimit({
        namespace: "1002",
        simple: { limit: 30, period: 60 },
      }),
    },
    name: "saunazi",
    observability: { enabled: true },
  },
}))
