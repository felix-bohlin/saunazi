import { Hono } from "hono"
import type { AllyKind } from "../shared/nights.ts"
import { nightById } from "../shared/nights.ts"
import type {
  ClaimRunResponse,
  FinishRunResponse,
  Placement,
  StartRunResponse,
} from "../shared/api.ts"
import {
  boardFor,
  CAMPAIGN_BOARD,
  modeFor,
  type Mode,
} from "../shared/score.ts"
import { TICK_RATE } from "../src/sim/layout.ts"
import { runReplay, starsFor } from "../src/sim/night.ts"
import type { Command } from "../src/sim/types.ts"
import { randomSeed, randomToken } from "./crypto.ts"
import {
  body,
  fail,
  isRecord,
  limited,
  type AppContext,
  type AppEnv,
} from "./http.ts"
import { forget } from "./leaderboard.ts"

const CLAIM_MINUTES = 30
const MAX_COMMANDS = 20_000
const MAX_TICKS = 4 * 60 * 60 * TICK_RATE
const STALE_MS = 86_400_000
const ALLIES: AllyKind[] = ["birgitta", "moose", "pertti", "playlist", "swan"]
const SIMPLE = new Set([
  "bench",
  "bucket",
  "plunge",
  "pole",
  "stove",
  "woodpile",
])

type Run = {
  finished_at: number | null
  id: string
  mode: Mode
  night: number
  score: number | null
  seed: number
  started_at: number
  user_id: number | null
}

const isCount = (value: unknown, max: number): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 0 &&
  value <= max

const parseCommand = (value: unknown): Command | null => {
  if (!isRecord(value) || typeof value["type"] !== "string") return null
  const type = value["type"]
  if (SIMPLE.has(type)) return { type } as Command
  if (type === "ally" && ALLIES.includes(value["ally"] as AllyKind))
    return { ally: value["ally"] as AllyKind, type }
  if (type === "intervene" && isCount(value["naziId"], 1e6))
    return { naziId: value["naziId"], type }
  if (type === "removeObject" && isCount(value["objectId"], 1e6))
    return { objectId: value["objectId"], type }
  return null
}

const parseFinish = (value: unknown) => {
  if (!isRecord(value)) return null
  const { commands, score, ticks } = value
  if (!isCount(ticks, MAX_TICKS) || ticks === 0) return null
  if (typeof score !== "number" || !Number.isFinite(score)) return null
  if (!Array.isArray(commands) || commands.length > MAX_COMMANDS) return null
  const parsed: [number, Command][] = []
  let last = 0
  for (const entry of commands) {
    if (!Array.isArray(entry) || entry.length !== 2) return null
    const [tick, raw] = entry as [unknown, unknown]
    const command = parseCommand(raw)
    if (!isCount(tick, ticks) || tick < last || !command) return null
    last = tick
    parsed.push([tick, command])
  }
  return { commands: parsed, score, ticks }
}

const loadRun = (c: AppContext, id: string) =>
  c.env.DB.prepare(
    "SELECT id, user_id, mode, night, seed, started_at, finished_at, score FROM runs WHERE id = ?",
  )
    .bind(id)
    .first<Run>()

const rankOf = async (
  db: D1Database,
  board: string,
  score: number,
  updatedAt: number,
) => {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS above FROM best_scores WHERE board = ? AND (score > ? OR (score = ? AND updated_at < ?))",
    )
    .bind(board, score, score, updatedAt)
    .first<{ above: number }>()
  return (row?.above ?? 0) + 1
}

export const place = async (
  c: AppContext,
  userId: number,
  run: Run,
  score: number,
): Promise<Placement> => {
  const db = c.env.DB
  const board = boardFor(run.mode, run.night)
  const previous = await db
    .prepare(
      "SELECT score, updated_at FROM best_scores WHERE user_id = ? AND board = ?",
    )
    .bind(userId, board)
    .first<{ score: number; updated_at: number }>()
  const improved = !previous || score > previous.score
  const now = Date.now()
  if (improved) {
    const statements = [
      db
        .prepare(
          `INSERT INTO best_scores (user_id, board, score, run_id, updated_at) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (user_id, board) DO UPDATE SET score = excluded.score, run_id = excluded.run_id, updated_at = excluded.updated_at`,
        )
        .bind(userId, board, score, run.id, now),
    ]
    if (run.mode === "campaign")
      statements.push(
        db
          .prepare(
            `INSERT INTO best_scores (user_id, board, score, run_id, updated_at)
             SELECT ?, ?, SUM(score), NULL, ? FROM best_scores WHERE user_id = ? AND board LIKE 'night:%'
             ON CONFLICT (user_id, board) DO UPDATE SET score = excluded.score, updated_at = excluded.updated_at`,
          )
          .bind(userId, CAMPAIGN_BOARD, now, userId),
      )
    await db.batch(statements)
    c.executionCtx.waitUntil(forget(board, CAMPAIGN_BOARD))
  }
  const best = improved ? score : (previous?.score ?? score)
  const updatedAt = improved ? now : (previous?.updated_at ?? now)
  return {
    best,
    board,
    improved,
    rank: await rankOf(db, board, best, updatedAt),
  }
}

export const runs = new Hono<AppEnv>()

runs.post("/", async (c) => {
  const input = await body(c)
  const night = isRecord(input) ? input["night"] : null
  const version = isRecord(input) ? input["version"] : null
  if (
    typeof night !== "number" ||
    !nightById(night) ||
    typeof version !== "string" ||
    version.length > 40
  )
    return fail(c, 400, "invalid")
  if (await limited(c.env.RUN_LIMITER, c)) return fail(c, 429, "busy", 60)
  const id = randomToken(16)
  const seed = randomSeed()
  const now = Date.now()
  await c.env.DB.prepare(
    "INSERT INTO runs (id, user_id, mode, night, seed, client_version, started_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(id, c.var.user?.id ?? null, modeFor(night), night, seed, version, now)
    .run()
  if (Math.random() < 0.02)
    c.executionCtx.waitUntil(
      c.env.DB.prepare(
        "DELETE FROM runs WHERE started_at < ? AND (finished_at IS NULL OR user_id IS NULL)",
      )
        .bind(now - STALE_MS)
        .run(),
    )
  const response: StartRunResponse = { runId: id, seed }
  return c.json(response, 201)
})

runs.post("/:id/finish", async (c) => {
  const run = await loadRun(c, c.req.param("id"))
  if (!run) return fail(c, 404, "notFound")
  if (run.finished_at !== null) return fail(c, 409, "finished")
  const input = parseFinish(await body(c))
  const def = nightById(run.night)
  if (!input || !def) return fail(c, 400, "invalid")
  const ratio = Number(c.env.MIN_PLAY_RATIO) || 0
  const now = Date.now()
  if (now - run.started_at < (input.ticks / TICK_RATE) * 1000 * ratio)
    return fail(c, 422, "tooFast")
  const s = runReplay(def, run.seed, input.commands, input.ticks)
  const score = Math.round(s.score)
  if (
    !s.ended ||
    s.tick !== input.ticks ||
    Math.abs(score - Math.round(input.score)) > 1
  )
    return fail(c, 422, "mismatch")
  const stars = starsFor(def, score)
  const userId = run.user_id ?? c.var.user?.id ?? null
  const result = await c.env.DB.prepare(
    "UPDATE runs SET finished_at = ?, score = ?, stars = ?, user_id = ? WHERE id = ? AND finished_at IS NULL",
  )
    .bind(now, score, stars, userId, run.id)
    .run()
  if (result.meta.changes !== 1) return fail(c, 409, "finished")
  const response: FinishRunResponse = {
    placement: userId === null ? null : await place(c, userId, run, score),
    score,
    stars,
  }
  return c.json(response)
})

runs.post("/:id/claim", async (c) => {
  const user = c.var.user
  if (!user) return fail(c, 401, "unauthorized")
  const run = await loadRun(c, c.req.param("id"))
  if (!run) return fail(c, 404, "notFound")
  if (run.finished_at === null || run.score === null)
    return fail(c, 409, "invalid")
  if (run.user_id !== null && run.user_id !== user.id)
    return fail(c, 409, "finished")
  if (run.user_id === null) {
    if (Date.now() - run.finished_at > CLAIM_MINUTES * 60_000)
      return fail(c, 410, "expired")
    const result = await c.env.DB.prepare(
      "UPDATE runs SET user_id = ? WHERE id = ? AND user_id IS NULL",
    )
      .bind(user.id, run.id)
      .run()
    if (result.meta.changes !== 1) return fail(c, 409, "finished")
  }
  const response: ClaimRunResponse = {
    placement: await place(c, user.id, run, run.score),
  }
  return c.json(response)
})
