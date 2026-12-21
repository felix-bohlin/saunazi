export type Env = {
  AUTH_LIMITER: RateLimit
  DB: D1Database
  PIN_PEPPER: string
}

declare global {
  namespace Cloudflare {
    interface Env {
      AUTH_LIMITER: RateLimit
      DB: D1Database
      PIN_PEPPER: string
      TEST_MIGRATIONS: import("cloudflare:test").D1Migration[]
    }
    interface GlobalProps {
      mainModule: typeof import("./index.ts")
    }
  }
}
