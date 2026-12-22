declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    PIN_PEPPER: string
  }
  interface GlobalProps {
    mainModule: typeof import("./index.ts")
  }
}
