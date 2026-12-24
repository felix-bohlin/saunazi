import { KEPT_DAYS } from "../src/play-log.ts"
import { keep } from "./play.ts"
import { forModel, report, steps } from "./report.ts"

const SHORTEST_KEY = 16

const fail = (error: string, status: number) =>
  Response.json({ error }, { status })

const digest = (text: string) =>
  crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))

const opens = async (request: Request, key: string) => {
  const [, given = ""] =
    /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "") ?? []
  return crypto.subtle.timingSafeEqual(await digest(given), await digest(key))
}

/** Lets nobody send, or guess the key, too often. The address is not kept. */
const tooOften = async (request: Request, env: Cloudflare.Env, what: string) =>
  !(
    await env.LIMITER.limit({
      key: `${what} ${request.headers.get("cf-connecting-ip") ?? "local"}`,
    })
  ).success

const dev = async (request: Request, url: URL, env: Cloudflare.Env) => {
  if ((env.DEV_KEY?.length ?? 0) < SHORTEST_KEY) return fail("closed", 503)
  if (await tooOften(request, env, "dev")) return fail("busy", 429)
  if (!(await opens(request, env.DEV_KEY!))) return fail("key", 401)
  const asked = Math.round(Number(url.searchParams.get("days") ?? 30)) || 30
  const days = Math.max(1, Math.min(KEPT_DAYS, asked))
  const [, visit] = /^\/api\/dev\/visits\/(\w+)$/.exec(url.pathname) ?? []
  const answer = visit
    ? Response.json(await steps(env.DB, visit))
    : url.pathname === "/api/dev/report"
      ? Response.json(await report(env.DB, days))
      : url.pathname === "/api/dev/report.md"
        ? new Response(await forModel(env.DB, days), {
            headers: { "content-type": "text/markdown; charset=utf-8" },
          })
        : fail("notFound", 404)
  answer.headers.set("cache-control", "private, no-store")
  return answer
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const { pathname } = url
    if (pathname === "/api/health") return Response.json({ ok: true })
    if (pathname === "/api/play" && request.method === "POST") {
      // Only the game itself sends this, never a page on another site.
      if (request.headers.get("origin") !== url.origin)
        return fail("origin", 403)
      if (await tooOften(request, env, "play")) return fail("busy", 429)
      return keep(request, env.DB)
    }
    if (pathname.startsWith("/api/dev/") && request.method === "GET")
      return dev(request, url, env)
    return fail("notFound", 404)
  },
} satisfies ExportedHandler<Cloudflare.Env>
