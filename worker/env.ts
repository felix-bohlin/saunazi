declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    /** Opens /dev, which is closed without it. */
    DEV_KEY?: string
    LIMITER: RateLimit
    PIN_PEPPER: string
  }
  interface GlobalProps {
    mainModule: typeof import("./index.ts")
  }
}
