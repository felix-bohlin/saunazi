import type { Context } from "hono"
import type { ContentfulStatusCode } from "hono/utils/http-status"
import type { ApiErrorCode } from "../shared/api.ts"
import type { Env } from "./env.ts"

export type User = { id: number; username: string }

export type AppEnv = { Bindings: Env; Variables: { user: User | null } }

export type AppContext = Context<AppEnv>

export const fail = (
  c: AppContext,
  status: ContentfulStatusCode,
  error: ApiErrorCode,
  retryAfter?: number,
) => {
  if (retryAfter !== undefined)
    c.header("Retry-After", String(Math.ceil(retryAfter)))
  return c.json(
    retryAfter === undefined ? { error } : { error, retryAfter },
    status,
  )
}

export const body = async (c: AppContext): Promise<unknown> =>
  c.req.json().catch(() => null)

export const clientIp = (c: AppContext) =>
  c.req.header("cf-connecting-ip") ?? "local"

export const limited = async (limiter: RateLimit, c: AppContext) =>
  !(await limiter.limit({ key: clientIp(c) })).success

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
