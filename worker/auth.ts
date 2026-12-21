import { Hono } from "hono"
import { deleteCookie, getCookie, setCookie } from "hono/cookie"
import {
  normalizeUsername,
  pinProblem,
  usernameProblem,
} from "../shared/accounts.ts"
import type { MeResponse } from "../shared/api.ts"
import { hashPin, randomToken, sha256, verifyPin } from "./crypto.ts"
import {
  body,
  fail,
  isRecord,
  limited,
  type AppContext,
  type AppEnv,
  type User,
} from "./http.ts"

export const SESSION_COOKIE = "saunazi_session"
const SESSION_DAYS = 30
const DAY = 86_400_000
const MAX_FAILURES = 5
const LOCK_MINUTES = 15
const MIN_PEPPER = 16

const isSecure = (c: AppContext) => new URL(c.req.url).protocol === "https:"

const credentials = (value: unknown) => {
  if (!isRecord(value)) return null
  const { pin, username } = value
  if (typeof username !== "string" || typeof pin !== "string") return null
  return { pin, username: normalizeUsername(username) }
}

export const loadUser = async (c: AppContext): Promise<User | null> => {
  const token = getCookie(c, SESSION_COOKIE)
  if (!token) return null
  return c.env.DB.prepare(
    `SELECT users.id, users.username FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
  )
    .bind(await sha256(token), Date.now())
    .first<User>()
}

const startSession = async (c: AppContext, user: User) => {
  const token = randomToken()
  const now = Date.now()
  await c.env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
  )
    .bind(await sha256(token), user.id, now, now + SESSION_DAYS * DAY)
    .run()
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    maxAge: SESSION_DAYS * 86_400,
    path: "/api",
    sameSite: "Strict",
    secure: isSecure(c),
  })
  c.set("user", user)
  const response: MeResponse = { user: { username: user.username } }
  return c.json(response)
}

export const auth = new Hono<AppEnv>()

auth.use(async (c, next) => {
  if ((c.env.PIN_PEPPER?.length ?? 0) < MIN_PEPPER)
    return fail(c, 503, "server")
  if (await limited(c.env.AUTH_LIMITER, c)) return fail(c, 429, "busy", 60)
  await next()
})

auth.post("/signup", async (c) => {
  const input = credentials(await body(c))
  if (!input || usernameProblem(input.username) || pinProblem(input.pin))
    return fail(c, 400, "invalid")
  const taken = await c.env.DB.prepare(
    "SELECT 1 AS taken FROM users WHERE username = ?",
  )
    .bind(input.username)
    .first()
  if (taken) return fail(c, 409, "taken")
  const { hash, salt } = await hashPin(input.pin, c.env.PIN_PEPPER)
  const user = await c.env.DB.prepare(
    "INSERT INTO users (username, pin_hash, pin_salt, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id, username",
  )
    .bind(input.username, hash, salt, Date.now())
    .first<User>()
  if (!user) return fail(c, 409, "taken")
  return startSession(c, user)
})

auth.post("/login", async (c) => {
  const input = credentials(await body(c))
  if (!input) return fail(c, 400, "invalid")
  const row = await c.env.DB.prepare(
    "SELECT id, username, pin_hash, pin_salt, failed_attempts, lockouts, locked_until FROM users WHERE username = ?",
  )
    .bind(input.username)
    .first<{
      failed_attempts: number
      id: number
      locked_until: number
      lockouts: number
      pin_hash: string
      pin_salt: string
      username: string
    }>()
  if (!row) return fail(c, 401, "credentials")
  const now = Date.now()
  if (row.locked_until > now)
    return fail(c, 429, "locked", (row.locked_until - now) / 1000)
  const ok =
    pinProblem(input.pin) === null &&
    (await verifyPin(input.pin, c.env.PIN_PEPPER, {
      hash: row.pin_hash,
      salt: row.pin_salt,
    }))
  if (!ok) {
    const failures = row.failed_attempts + 1
    if (failures < MAX_FAILURES) {
      await c.env.DB.prepare(
        "UPDATE users SET failed_attempts = ? WHERE id = ?",
      )
        .bind(failures, row.id)
        .run()
      return fail(c, 401, "credentials")
    }
    const lockMs = LOCK_MINUTES * 60_000 * 2 ** row.lockouts
    await c.env.DB.prepare(
      "UPDATE users SET failed_attempts = 0, lockouts = lockouts + 1, locked_until = ? WHERE id = ?",
    )
      .bind(now + lockMs, row.id)
      .run()
    return fail(c, 429, "locked", lockMs / 1000)
  }
  await c.env.DB.prepare(
    "UPDATE users SET failed_attempts = 0, lockouts = 0, locked_until = 0 WHERE id = ?",
  )
    .bind(row.id)
    .run()
  return startSession(c, { id: row.id, username: row.username })
})

auth.post("/logout", async (c) => {
  const token = getCookie(c, SESSION_COOKIE)
  if (token)
    await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await sha256(token))
      .run()
  deleteCookie(c, SESSION_COOKIE, { path: "/api", secure: isSecure(c) })
  const response: MeResponse = { user: null }
  return c.json(response)
})
