import { bindings, defineConfig } from "cf/config"

export default defineConfig(() => ({
  worker: {
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    compatibilityDate: "2026-12-01",
    entrypoint: "./worker/index.ts",
    env: {
      // Unused since the shift game was removed. Kept so a deploy leaves its
      // accounts, PINs and scores alone.
      DB: bindings.d1({ name: "saunazi" }),
      PIN_PEPPER: bindings.secret(),
    },
    name: "saunazi",
    observability: { enabled: true },
  },
}))
