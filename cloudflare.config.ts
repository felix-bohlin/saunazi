import { bindings, defineConfig } from "cf/config"

/**
 * What opens /dev. A deploy without it still goes through, and then the page
 * stays closed, since a secret that is named here has to have been set.
 */
const devKey = (mode?: string) =>
  mode !== "production" || process.env["DEV_KEY"]
    ? { DEV_KEY: bindings.secret() }
    : {}

export default defineConfig((ctx) => ({
  worker: {
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    compatibilityDate: "2026-12-01",
    entrypoint: "./worker/index.ts",
    env: {
      ...devKey(ctx.mode),
      // Holds how nights are played, in the tables that begin with play_. The
      // others belong to the shift game that was removed, as does PIN_PEPPER.
      // They are kept so that its accounts, PINs and scores are left alone.
      DB: bindings.d1({ name: "saunazi" }),
      LIMITER: bindings.rateLimit({
        namespace: "1003",
        simple: { limit: 30, period: 60 },
      }),
      PIN_PEPPER: bindings.secret(),
    },
    name: "saunazi",
    observability: { enabled: true },
    // Only bastumord.com is open, since the blocking of AI crawlers is set
    // there. Without these lines a deploy would open the workers.dev address.
    previewUrls: false,
    workersDev: false,
  },
}))
