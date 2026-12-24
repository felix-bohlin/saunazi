import { env, exports } from "cloudflare:workers"
import { beforeEach, expect, it } from "vitest"
import type { PlayBatch, PlayEvent } from "../../src/play-log.ts"
import type { Report } from "../../src/report-format.ts"
import { tables } from "../../worker/play.ts"

const VISIT = "0123456789abcdef01234567"
const QUESTION = "Vad motbevisar det här?"

const events = (...made: Partial<PlayEvent>[]): PlayEvent[] =>
  made.map((event, seq) => ({
    at: seq * 10,
    chapter: "ch1",
    kind: "choice",
    level: null,
    prompt: "",
    seconds: 10,
    seq,
    value: "",
    ...event,
  }))

const send = (batch: object, origin = "http://x") =>
  exports.default.fetch("http://x/api/play", {
    body: JSON.stringify({
      build: "abc",
      device: "phone",
      language: "sv",
      visit: VISIT,
      ...batch,
    } satisfies Partial<PlayBatch>),
    headers: { "content-type": "application/json", origin },
    method: "POST",
  })

const ask = (path: string, key = "test-key-for-vitest") =>
  exports.default.fetch(`http://x/api/dev/${path}`, {
    headers: { authorization: `Bearer ${key}` },
  })

const reported = async () => (await ask("report")).json<Report>()

beforeEach(async () => {
  await tables(env.DB)
  await env.DB.batch([
    env.DB.prepare("DELETE FROM play_events"),
    env.DB.prepare("DELETE FROM play_visits"),
  ])
})

it("tells which questions are hard", async () => {
  const sent = await send({
    events: events(
      { kind: "start" },
      { kind: "evidence", prompt: QUESTION, value: "Ladan" },
      { kind: "wrong", prompt: QUESTION, value: "Ladan" },
      { kind: "help", prompt: QUESTION },
      { kind: "evidence", prompt: QUESTION, value: "Stegen" },
      { prompt: "Ja | Nej", value: "Ja" },
      { kind: "away", prompt: "Ja | Nej" },
    ),
  })
  expect(sent.status).toBe(204)
  const { chapters, choices, questions, totals } = await reported()
  expect(totals).toEqual({ finished: 0, seconds: 70, visits: 1 })
  expect(chapters).toEqual([{ chapter: "ch1", seconds: 70, started: 1 }])
  expect(questions).toEqual([
    {
      chapter: "ch1",
      help: 1,
      level: null,
      lost: 0,
      near: 0,
      prompt: QUESTION,
      seconds: 40,
      skip: 0,
      tries: 2,
      visits: 1,
      wrong: 1,
    },
  ])
  expect(choices).toEqual([
    { chapter: "ch1", prompt: "Ja | Nej", times: 1, value: "Ja" },
  ])
})

it("tells where unfinished nights stopped, once they are over", async () => {
  await send({
    events: events({ kind: "start" }, { kind: "away", prompt: QUESTION }),
  })
  expect((await reported()).stops).toEqual([])
  await env.DB.prepare(
    "UPDATE play_visits SET last_at = last_at - 7200000",
  ).run()
  expect((await reported()).stops).toEqual([
    { chapter: "ch1", prompt: QUESTION, visits: 1 },
  ])
  await send({ events: events({}, {}, { kind: "end", value: "three" }) })
  await env.DB.prepare(
    "UPDATE play_visits SET last_at = last_at - 7200000",
  ).run()
  const { endings, stops } = await reported()
  expect(stops).toEqual([])
  expect(endings).toEqual([{ ending: "three", times: 1 }])
})

it("counts what is sent twice only once", async () => {
  await send({ events: events({}, {}) })
  await send({ events: events({}, {}, {}) })
  expect((await (await ask(`visits/${VISIT}`)).json<object[]>()).length).toBe(3)
})

it("throws away what is old", async () => {
  await send({ events: events({}) })
  await env.DB.prepare("UPDATE play_visits SET last_at = 0").run()
  await send({ events: events({}), visit: VISIT.replace("0", "f") })
  const left = await env.DB.prepare("SELECT visit FROM play_events").all()
  expect(left.results).toEqual([{ visit: VISIT.replace("0", "f") }])
})

it("refuses what the game would never send", async () => {
  expect((await send({ events: [] })).status).toBe(400)
  expect((await send({ events: events({}), visit: "me" })).status).toBe(400)
  const long = events({ value: "a".repeat(601) })
  expect((await send({ events: long })).status).toBe(400)
  const odd = [{ ...events({})[0], kind: "drop table" }]
  expect((await send({ events: odd })).status).toBe(400)
  expect((await send({ events: events({}) }, "http://y")).status).toBe(403)
})

it("opens the statistics only with the key", async () => {
  expect((await ask("report", "wrong")).status).toBe(401)
  expect((await ask("report.md", "wrong")).status).toBe(401)
  expect((await ask(`visits/${VISIT}`, "wrong")).status).toBe(401)
  expect((await exports.default.fetch("http://x/api/dev/report")).status).toBe(
    401,
  )
})

it("writes a report for a language model", async () => {
  await send({
    events: events(
      { kind: "start" },
      { kind: "note", value: "För svårt | här" },
    ),
  })
  const text = await (await ask("report.md?days=7")).text()
  expect(text).toContain("last 7 days")
  expect(text).toContain("För svårt / här")
  expect(text).toContain("ch1 note (10s) För svårt | här")
})
