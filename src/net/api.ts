import { version } from "../../package.json"
import type {
  ApiErrorCode,
  ClaimRunResponse,
  FinishRunRequest,
  FinishRunResponse,
  LeaderboardResponse,
  MeResponse,
  StartRunResponse,
} from "../../shared/api.ts"

export type Failure = { error: ApiErrorCode; ok: false; retryAfter?: number }
export type Result<T> = Failure | { ok: true; value: T }

const TIMEOUT = 10_000
const START_TIMEOUT = 2500

const ERRORS = new Set<string>([
  "busy",
  "credentials",
  "expired",
  "finished",
  "invalid",
  "locked",
  "mismatch",
  "notFound",
  "server",
  "taken",
  "tooFast",
  "unauthorized",
])

const failure = (data: unknown, status: number): Failure => {
  const record =
    typeof data === "object" && data !== null
      ? (data as Record<string, unknown>)
      : {}
  const code = record["error"]
  const retryAfter = record["retryAfter"]
  return {
    error:
      typeof code === "string" && ERRORS.has(code)
        ? (code as ApiErrorCode)
        : status >= 500
          ? "server"
          : "invalid",
    ok: false,
    ...(typeof retryAfter === "number" ? { retryAfter } : {}),
  }
}

const request = async <T>(
  method: "GET" | "POST",
  path: string,
  payload?: unknown,
  timeout = TIMEOUT,
): Promise<Result<T>> => {
  try {
    const response = await fetch(`/api${path}`, {
      credentials: "same-origin",
      method,
      signal: AbortSignal.timeout(timeout),
      ...(method === "POST"
        ? {
            body: JSON.stringify(payload ?? {}),
            headers: { "content-type": "application/json" },
          }
        : {}),
    })
    const data: unknown = await response.json().catch(() => null)
    if (response.ok && data !== null) return { ok: true, value: data as T }
    return failure(data, response.status)
  } catch {
    return { error: "network", ok: false }
  }
}

export const me = () => request<MeResponse>("GET", "/me")

export const signup = (username: string, pin: string) =>
  request<MeResponse>("POST", "/auth/signup", { pin, username })

export const login = (username: string, pin: string) =>
  request<MeResponse>("POST", "/auth/login", { pin, username })

export const logout = () => request<MeResponse>("POST", "/auth/logout")

export const startRun = (night: number) =>
  request<StartRunResponse>("POST", "/runs", { night, version }, START_TIMEOUT)

export const finishRun = (id: string, run: FinishRunRequest) =>
  request<FinishRunResponse>(
    "POST",
    `/runs/${encodeURIComponent(id)}/finish`,
    run,
  )

export const claimRun = (id: string) =>
  request<ClaimRunResponse>("POST", `/runs/${encodeURIComponent(id)}/claim`)

export const leaderboard = (board: string) =>
  request<LeaderboardResponse>(
    "GET",
    `/leaderboard?board=${encodeURIComponent(board)}`,
  )
