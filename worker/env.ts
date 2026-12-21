export type Env = {
  AUTH_LIMITER: RateLimit
  DB: D1Database
  MIN_PLAY_RATIO: string
  PIN_PEPPER: string
  RUN_LIMITER: RateLimit
}

declare global {
  namespace Cloudflare {
    interface Env {
      AUTH_LIMITER: RateLimit
      DB: D1Database
      MIN_PLAY_RATIO: string
      PIN_PEPPER: string
      RUN_LIMITER: RateLimit
    }
    interface GlobalProps {
      mainModule: typeof import("./index.ts")
    }
  }
}
