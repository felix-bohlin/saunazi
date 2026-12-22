import { Hono } from "hono"
import type { LeaderboardEntry, LeaderboardResponse } from "../shared/api.ts"
import { BOARDS } from "../shared/score.ts"
import { fail, type AppEnv } from "./http.ts"

const TOP = 50
const CACHE_SECONDS = 30

const cacheKey = (board: string) =>
  new Request(`https://leaderboard.saunazi.internal/${board}`)

export const forget = async (...boards: string[]) => {
  await Promise.all(
    boards.map((board) => caches.default.delete(cacheKey(board))),
  )
}

const top = async (db: D1Database, board: string) => {
  const { results } = await db
    .prepare(
      `SELECT users.username, best_scores.score FROM best_scores
       JOIN users ON users.id = best_scores.user_id
       WHERE best_scores.board = ?
       ORDER BY best_scores.score DESC, best_scores.updated_at ASC
       LIMIT ?`,
    )
    .bind(board, TOP)
    .all<{ score: number; username: string }>()
  return results.map((row, index): LeaderboardEntry => ({
    rank: index + 1,
    ...row,
  }))
}

export const leaderboard = new Hono<AppEnv>()

leaderboard.get("/", async (c) => {
  const board = c.req.query("board") ?? ""
  if (!BOARDS.includes(board)) return fail(c, 400, "invalid")
  const key = cacheKey(board)
  const hit = await caches.default.match(key)
  let entries: LeaderboardEntry[]
  if (hit) entries = await hit.json()
  else {
    entries = await top(c.env.DB, board)
    c.executionCtx.waitUntil(
      caches.default.put(
        key,
        Response.json(entries, {
          headers: { "Cache-Control": `max-age=${CACHE_SECONDS}` },
        }),
      ),
    )
  }
  let me: LeaderboardEntry | null = null
  const user = c.var.user
  if (user) {
    const row = await c.env.DB.prepare(
      `SELECT score, (
         SELECT COUNT(*) FROM best_scores AS other
         WHERE other.board = mine.board
           AND (other.score > mine.score OR (other.score = mine.score AND other.updated_at < mine.updated_at))
       ) AS above
       FROM best_scores AS mine WHERE mine.user_id = ? AND mine.board = ?`,
    )
      .bind(user.id, board)
      .first<{ above: number; score: number }>()
    if (row)
      me = { rank: row.above + 1, score: row.score, username: user.username }
  }
  c.header("Cache-Control", "private, no-store")
  const response: LeaderboardResponse = { board, entries, me }
  return c.json(response)
})
