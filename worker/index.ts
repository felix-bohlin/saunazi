import { KEPT_DAYS } from "../src/play-log.ts"
import { keep } from "./play.ts"
import type { Asked } from "../src/report-format.ts"
import { forModel, report, setMine, steps } from "./report.ts"

const SHORTEST_KEY = 16

const fail = (error: string, status: number) =>
  Response.json({ error }, { status })

const digest = (text: string) =>
  crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))

/** A key as it was meant, whatever was typed or pasted around it. */
const tidy = (key = "") => key.trim().normalize("NFC")

/** The page sends the key encoded, since a header only holds plain letters. */
const decoded = (key: string) => {
  try {
    return decodeURIComponent(key)
  } catch {
    return key
  }
}

const opens = async (request: Request, key: string) => {
  const [, given = ""] =
    /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "") ?? []
  const right = await digest(key)
  const same = async (text: string) =>
    crypto.subtle.timingSafeEqual(await digest(tidy(text)), right)
  // Someone who asks without the page may send it just as it is.
  return (await same(decoded(given))) || (await same(given))
}

/** Lets nobody send, or guess the key, too often. The address is not kept. */
const tooOften = async (request: Request, env: Cloudflare.Env, what: string) =>
  !(
    await env.LIMITER.limit({
      key: `${what} ${request.headers.get("cf-connecting-ip") ?? "local"}`,
    })
  ).success

const askedFor = (params: URLSearchParams): Asked => {
  const number = (name: string, usual: number, least: number, most: number) =>
    Math.max(
      least,
      Math.min(most, Math.round(Number(params.get(name) ?? usual)) || usual),
    )
  return {
    days: number("days", 30, 1, KEPT_DAYS),
    device: params.get("device") ?? "",
    language: params.get("language") ?? "",
    zone: number("zone", 0, -840, 840),
  }
}

const dev = async (request: Request, url: URL, env: Cloudflare.Env) => {
  const key = tidy(env.DEV_KEY)
  if (key.length < SHORTEST_KEY) return fail("closed", 503)
  if (await tooOften(request, env, "dev")) return fail("busy", 429)
  if (!(await opens(request, key))) return fail("key", 401)
  const [, visit, mine] =
    /^\/api\/dev\/visits\/(\w+)(\/mine)?$/.exec(url.pathname) ?? []
  if (visit && mine && ["DELETE", "PUT"].includes(request.method)) {
    await setMine(env.DB, visit, request.method === "PUT")
    return new Response(null, { status: 204 })
  }
  if (request.method !== "GET" || mine) return fail("notFound", 404)
  const asked = askedFor(url.searchParams)
  const answer = visit
    ? Response.json(await steps(env.DB, visit))
    : url.pathname === "/api/dev/report"
      ? Response.json(await report(env.DB, asked))
      : url.pathname === "/api/dev/report.md"
        ? new Response(await forModel(env.DB, asked), {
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
    if (pathname.startsWith("/api/dev/")) return dev(request, url, env)
    return fail("notFound", 404)
  },
} satisfies ExportedHandler<Cloudflare.Env>
