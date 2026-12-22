import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test"
import { env, exports } from "cloudflare:workers"
import { describe, expect, it } from "vitest"
import type {
  ClaimRunResponse,
  FinishRunRequest,
  FinishRunResponse,
  LeaderboardResponse,
  MeResponse,
  StartRunResponse,
} from "../../shared/api.ts"
import { nightById } from "../../shared/nights.ts"
import { decide, GOOD_BOT } from "../../src/sim/bot.ts"
import { createNight, step } from "../../src/sim/night.ts"
import type { Command } from "../../src/sim/types.ts"
import app from "../../worker/index.ts"

let ips = 0

type Call = {
  body?: unknown
  cookie?: string
  ip?: string
  method?: string
}

const call = async (path: string, options: Call = {}) => {
  const headers = new Headers({
    "cf-connecting-ip": options.ip ?? `10.0.0.${++ips}`,
  })
  if (options.body !== undefined)
    headers.set("content-type", "application/json")
  if (options.cookie) headers.set("cookie", options.cookie)
  const res = await exports.default.fetch(`http://x/api${path}`, {
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    headers,
    method: options.method ?? (options.body === undefined ? "GET" : "POST"),
  })
  const cookie = res.headers.get("set-cookie")?.split(";")[0] ?? ""
  return { cookie, json: (await res.json()) as unknown, status: res.status }
}

const signup = async (username: string, pin = "4821") => {
  const res = await call("/auth/signup", { body: { pin, username } })
  expect(res.status).toBe(200)
  return res.cookie
}

const play = (night: number, seed: number) => {
  const def = nightById(night)!
  const s = createNight(def, seed)
  const commands: [number, Command][] = []
  while (!s.ended) {
    const command = decide(s, GOOD_BOT)
    if (command) commands.push([s.tick, command])
    step(s, command ? [command] : [])
  }
  return {
    commands,
    score: Math.round(s.score),
    ticks: s.tick,
  } satisfies FinishRunRequest
}

const start = async (night: number, cookie?: string) => {
  const res = await call("/runs", { body: { night, version: "test" }, cookie })
  expect(res.status).toBe(201)
  return res.json as StartRunResponse
}

const attempt = (pin: string) =>
  call("/auth/login", { body: { pin, username: "techbro" } })

describe("accounts", () => {
  it("signs up, remembers the session and logs out", async () => {
    const cookie = await signup("Birgitta_84")
    expect(cookie).toMatch(/^saunazi_session=/)
    const me = await call("/me", { cookie })
    expect(me.json).toEqual({ user: { username: "birgitta_84" } })
    await call("/auth/logout", { body: {}, cookie })
    expect((await call("/me", { cookie })).json).toEqual({ user: null })
  })

  it("refuses taken, blocked and malformed names", async () => {
    await signup("pertti")
    expect(
      (
        await call("/auth/signup", {
          body: { pin: "1234", username: "PERTTI" },
        })
      ).json,
    ).toEqual({ error: "taken" })
    for (const username of ["h1tler", "x", "a b", "1488er"])
      expect(
        (await call("/auth/signup", { body: { pin: "1234", username } }))
          .status,
      ).toBe(400)
    expect(
      (await call("/auth/signup", { body: { pin: "12", username: "okname" } }))
        .status,
    ).toBe(400)
  })

  it("logs in with the right PIN only", async () => {
    await signup("hipster", "9081")
    const wrong = await call("/auth/login", {
      body: { pin: "9082", username: "hipster" },
    })
    expect(wrong.status).toBe(401)
    const right = await call("/auth/login", {
      body: { pin: "9081", username: "Hipster" },
    })
    expect(right.status).toBe(200)
    expect((await call("/me", { cookie: right.cookie })).json).toEqual({
      user: { username: "hipster" },
    } satisfies MeResponse)
  })

  it("locks a name after five wrong PINs, even with the right one", async () => {
    await signup("techbro", "5555")
    for (let index = 0; index < 4; index++)
      expect((await attempt("0000")).status).toBe(401)
    const locked = await attempt("0000")
    expect(locked.status).toBe(429)
    expect(locked.json).toMatchObject({ error: "locked" })
    expect((locked.json as { retryAfter: number }).retryAfter).toBe(900)
    expect((await attempt("5555")).status).toBe(429)
  })

  it("slows down a flood of attempts from one address", async () => {
    const statuses: number[] = []
    for (let index = 0; index < 25; index++)
      statuses.push(
        (
          await call("/auth/login", {
            body: { pin: "0000", username: "nobody" },
            ip: "10.9.9.9",
          })
        ).status,
      )
    expect(statuses).toContain(429)
  })

  it("refuses accounts without a proper pepper", async () => {
    const ctx = createExecutionContext()
    const res = await app.fetch(
      new Request("http://x/api/auth/signup", {
        body: JSON.stringify({ pin: "1234", username: "nopepper" }),
        headers: { "content-type": "application/json" },
        method: "POST",
      }),
      { ...env, PIN_PEPPER: "short" },
      ctx,
    )
    await waitOnExecutionContext(ctx)
    expect(res.status).toBe(503)
  })
})

describe("runs", () => {
  it("verifies a run by replaying it, then lets a guest claim it", async () => {
    const { runId, seed } = await start(1)
    const run = play(1, seed)
    const finished = await call(`/runs/${runId}/finish`, { body: run })
    expect(finished.status).toBe(200)
    const result = finished.json as FinishRunResponse
    expect(result.score).toBe(run.score)
    expect(result.stars).toBeGreaterThan(0)
    expect(result.placement).toBeNull()
    expect((await call(`/runs/${runId}/finish`, { body: run })).json).toEqual({
      error: "finished",
    })
    expect((await call(`/runs/${runId}/claim`, { body: {} })).status).toBe(401)
    const cookie = await signup("moose")
    const claimed = await call(`/runs/${runId}/claim`, { body: {}, cookie })
    expect(claimed.status).toBe(200)
    expect((claimed.json as ClaimRunResponse).placement).toMatchObject({
      best: run.score,
      board: "night:1",
      improved: true,
    })
    const other = await signup("swan")
    expect(
      (await call(`/runs/${runId}/claim`, { body: {}, cookie: other })).json,
    ).toEqual({ error: "finished" })
  })

  it("posts straight away for a logged-in player and keeps the best", async () => {
    const cookie = await signup("kaltfuss_fan")
    const first = await start(2, cookie)
    const good = play(2, first.seed)
    const placed = (
      await call(`/runs/${first.runId}/finish`, { body: good, cookie })
    ).json as FinishRunResponse
    expect(placed.placement).toMatchObject({ best: good.score, improved: true })
    const second = await start(2, cookie)
    const idle = { commands: [], score: 0, ticks: 0 }
    const s = createNight(nightById(2)!, second.seed)
    while (!s.ended) step(s, [])
    idle.score = Math.round(s.score)
    idle.ticks = s.tick
    const worse = (
      await call(`/runs/${second.runId}/finish`, { body: idle, cookie })
    ).json as FinishRunResponse
    expect(worse.placement).toMatchObject({
      best: good.score,
      improved: false,
    })
  })

  it("rejects a score the replay does not reach", async () => {
    const { runId, seed } = await start(1)
    const run = play(1, seed)
    const res = await call(`/runs/${runId}/finish`, {
      body: { ...run, score: run.score + 500 },
    })
    expect(res.status).toBe(422)
    expect(res.json).toEqual({ error: "mismatch" })
  })

  it("rejects malformed commands", async () => {
    const { runId } = await start(1)
    for (const commands of [
      [[0, { type: "teleport" }]],
      [
        [5, { type: "stove" }],
        [2, { type: "stove" }],
      ],
      [[0, { ally: "dragon", type: "ally" }]],
    ])
      expect(
        (
          await call(`/runs/${runId}/finish`, {
            body: { commands, score: 0, ticks: 1500 },
          })
        ).status,
      ).toBe(400)
  })

  it("rejects a run that finished faster than it can be played", async () => {
    const { runId, seed } = await start(1)
    const run = play(1, seed)
    const ctx = createExecutionContext()
    const res = await app.fetch(
      new Request(`http://x/api/runs/${runId}/finish`, {
        body: JSON.stringify(run),
        headers: { "content-type": "application/json" },
        method: "POST",
      }),
      { ...env, MIN_PLAY_RATIO: "0.9" },
      ctx,
    )
    await waitOnExecutionContext(ctx)
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: "tooFast" })
  })

  it("lets a claim expire after half an hour", async () => {
    const { runId, seed } = await start(1)
    await call(`/runs/${runId}/finish`, { body: play(1, seed) })
    await env.DB.prepare("UPDATE runs SET finished_at = ? WHERE id = ?")
      .bind(Date.now() - 31 * 60_000, runId)
      .run()
    const cookie = await signup("late_larry")
    expect(
      (await call(`/runs/${runId}/claim`, { body: {}, cookie })).json,
    ).toEqual({ error: "expired" })
  })

  it("only accepts JSON posts", async () => {
    const res = await exports.default.fetch("http://x/api/runs", {
      body: "night=1",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      method: "POST",
    })
    expect(res.status).toBe(415)
  })
})

describe("leaderboard", () => {
  it("ranks the best scores and finds your own place", async () => {
    const scores: Record<string, number> = {}
    for (const name of ["anna_ek", "bo_lund", "cia_berg"]) {
      const cookie = await signup(name)
      const { runId, seed } = await start(3, cookie)
      const run = play(3, seed)
      scores[name] = run.score
      await call(`/runs/${runId}/finish`, { body: run, cookie })
    }
    const cookie = (
      await call("/auth/login", { body: { pin: "4821", username: "bo_lund" } })
    ).cookie
    const res = await call("/leaderboard?board=night:3", { cookie })
    const board = res.json as LeaderboardResponse
    const ours = board.entries.filter((entry) => entry.username in scores)
    expect(ours.map((entry) => entry.score)).toEqual(
      Object.values(scores).toSorted((a, b) => b - a),
    )
    expect(board.me).toMatchObject({
      score: scores["bo_lund"],
      username: "bo_lund",
    })
    expect(
      board.entries.find((entry) => entry.username === "bo_lund")?.rank,
    ).toBe(board.me?.rank)
    const campaign = (await call("/leaderboard?board=campaign", { cookie }))
      .json as LeaderboardResponse
    expect(campaign.me?.score).toBe(scores["bo_lund"])
  })

  it("refuses unknown boards", async () => {
    expect((await call("/leaderboard?board=night:99")).status).toBe(400)
  })
})
