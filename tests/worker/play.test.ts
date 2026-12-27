import { env, exports } from "cloudflare:workers"
import { beforeEach, expect, it } from "vitest"
import type { PlayBatch, PlayEvent } from "../../src/play-log.ts"
import type { Report } from "../../src/report-format.ts"
import worker from "../../worker/index.ts"
import { tables } from "../../worker/play.ts"
import { report, steps } from "../../worker/report.ts"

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

/** What someone who sends a key is told, when another one was saved. */
const status = async (saved: string, sent: string) => {
  const request = new Request<unknown, IncomingRequestCfProperties>(
    "http://x/api/dev/report",
    { headers: { authorization: `Bearer ${sent}` } },
  )
  return (await worker.fetch(request, { ...env, DEV_KEY: saved })).status
}

const reported = async (asked = "") =>
  (await ask(`report?${asked}`)).json<Report>()

beforeEach(async () => {
  await tables(env.DB)
  await env.DB.batch([
    env.DB.prepare("DELETE FROM play_mine"),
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
  expect(totals).toEqual({
    finished: 0,
    played: 1,
    returned: 0,
    seconds: 70,
    visits: 1,
  })
  expect(chapters).toEqual([
    { chapter: "ch1", left: 0, seconds: 70, started: 1, visits: 1 },
  ])
  expect(questions).toEqual([
    {
      answers: [{ near: false, times: 1, value: "Ladan" }],
      chapter: "ch1",
      helped: 1,
      levels: [{ level: null, struggled: 1, visits: 1 }],
      lost: 0,
      near: 0,
      prompt: QUESTION,
      seconds: 40,
      struggled: 1,
      tries: 2,
      visits: 1,
      wrong: 1,
    },
  ])
  expect(choices).toEqual([
    { chapter: "ch1", prompt: "Ja | Nej", times: 1, value: "Ja" },
  ])
})

it("tells of the salesman by the name he has now", async () => {
  const [before, now] = ["Fråga Kullberg", "Fråga Bullberg"]
  await send({
    events: events(
      { prompt: before, value: before },
      { kind: "note", value: "Kullberg?" },
    ),
  })
  await send({
    events: events({ prompt: now, value: now }),
    visit: other("a"),
  })
  const { choices, notes } = await report(env.DB, {
    days: 7,
    device: "",
    language: "",
    zone: 0,
  })
  expect(choices).toEqual([
    { chapter: "ch1", prompt: now, times: 2, value: now },
  ])
  // What a player wrote is theirs.
  expect(notes[0]?.text).toBe("Kullberg?")
  // Asked for directly, since the page may only be asked so often in a minute.
  const [first] = await steps(env.DB, VISIT)
  expect(first).toMatchObject({ prompt: now, value: now })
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
  expect((await reported()).chapters[0]?.left).toBe(1)
  await send({ events: events({}, {}, { kind: "end", value: "three" }) })
  await env.DB.prepare(
    "UPDATE play_visits SET last_at = last_at - 7200000",
  ).run()
  const { endings, stops } = await reported()
  expect(stops).toEqual([])
  expect(endings).toEqual([{ ending: "three", times: 1 }])
})

/** Another visit, told apart by one letter or number. */
const other = (letter: string) => letter + VISIT.slice(1)

it("tells what is typical, and not what one long night does to it", async () => {
  await send({ events: events({ kind: "start", seconds: 10 }) })
  await send({
    events: events({ kind: "start", seconds: 20 }),
    visit: other("a"),
  })
  await send({
    events: events({ kind: "resume", seconds: 9000 }),
    visit: other("b"),
  })
  const { chapters, totals } = await reported()
  expect(totals).toEqual({
    finished: 0,
    played: 3,
    returned: 1,
    seconds: 20,
    visits: 3,
  })
  expect(chapters[0]).toMatchObject({ seconds: 20, started: 2, visits: 3 })
})

it("knows who came back, also from when that was not told", async () => {
  // How it looked while "resume" went missing: it begins in the middle.
  await send({ events: events({ kind: "evidence" }, { kind: "away" }) })
  await send({
    events: events({ kind: "error" }, { kind: "start" }, { kind: "resume" }),
    visit: other("a"),
  })
  await send({
    events: events({ kind: "open" }, { kind: "start" }, {}),
    visit: other("b"),
  })
  expect((await reported()).totals).toMatchObject({ returned: 1, visits: 3 })
})

it("tells those who only saw the start screen from those who played", async () => {
  const chapter = "prologue"
  await send({
    events: events(
      { chapter, kind: "open", seconds: 1 },
      { chapter, kind: "away", prompt: "the start screen", seconds: 2 },
    ),
  })
  // Leaving at once after having begun is still to have played.
  await send({
    events: events(
      { chapter, kind: "open", seconds: 1 },
      { chapter, kind: "start", seconds: 3 },
      { chapter, kind: "away", prompt: "the story", seconds: 4 },
    ),
    visit: other("a"),
  })
  await env.DB.prepare(
    "UPDATE play_visits SET last_at = last_at - 7200000",
  ).run()
  const { chapters, stops, totals } = await reported()
  expect(totals).toMatchObject({ played: 1, seconds: 8, visits: 2 })
  expect(chapters).toEqual([
    { chapter, left: 1, seconds: 8, started: 1, visits: 1 },
  ])
  expect(stops).toContainEqual({
    chapter,
    prompt: "the start screen",
    visits: 1,
  })
})

it("keeps the language that a visit was changed to", async () => {
  await send({ events: events({ kind: "open" }), language: "en" })
  await send({ events: events({}, { kind: "start" }), language: "sv" })
  const { crowd } = await reported()
  expect(crowd.filter(({ kind }) => kind === "language")).toEqual([
    { finished: 0, kind: "language", name: "sv", visits: 1 },
  ])
})

it("tells about some of the visits", async () => {
  await send({ events: events({ level: 2 }) })
  await send({
    device: "computer",
    events: events({ kind: "end", value: "three" }),
    language: "en",
    visit: other("a"),
  })
  const { crowd, totals } = await reported("device=phone&language=sv")
  expect(totals.visits).toBe(1)
  expect(crowd).toEqual([
    { finished: 0, kind: "device", name: "phone", visits: 1 },
    { finished: 0, kind: "language", name: "sv", visits: 1 },
    { finished: 0, kind: "level", name: "2", visits: 1 },
  ])
  expect((await reported("device=phone&language=en")).totals.visits).toBe(0)
  expect(await (await ask("report.md?device=phone")).text()).toContain(
    "only phone",
  )
})

it("tells when they play, and how that was before", async () => {
  await send({ events: events({ kind: "end", value: "three" }) })
  await send({ events: events({}), visit: other("a") })
  const day = 86_400_000
  await env.DB.prepare(
    "UPDATE play_visits SET started_at = started_at - ? WHERE id = ?",
  )
    .bind(8 * day, other("a"))
    .run()
  const week = await reported("days=7&zone=60")
  expect(week.previous?.visits).toBe(1)
  expect(week.times).toHaveLength(1)
  expect(week.times[0]).toMatchObject({ finished: 1, visits: 1 })
  // The day starts at midnight where the reader is, which is 23:00 in UTC.
  expect((week.times[0]!.at + 3_600_000) % day).toBe(0)
  expect((await reported("days=90")).previous).toBeNull()
})

it("leaves out the visits that were the maker's own", async () => {
  await send({ events: events({ kind: "start" }) })
  const mark = (method: string, key = "test-key-for-vitest") =>
    exports.default.fetch(`http://x/api/dev/visits/${VISIT}/mine`, {
      headers: { authorization: `Bearer ${key}` },
      method,
    })
  expect((await mark("PUT", "wrong")).status).toBe(401)
  expect((await mark("PUT")).status).toBe(204)
  const without = await reported()
  expect(without.totals.visits).toBe(0)
  expect(without.chapters).toEqual([])
  expect(without.times).toEqual([])
  expect(without.visits).toMatchObject([{ id: VISIT, mine: 1 }])
  expect(await (await ask("report.md")).text()).not.toContain("## Visit")
  expect((await mark("DELETE")).status).toBe(204)
  expect((await reported()).totals.visits).toBe(1)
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

it("takes the key however it was saved or typed", async () => {
  const key = "på bryggan 100% 🔥"
  expect(await status(`${key}\n`, encodeURIComponent(key))).toBe(200)
  expect(await status(key, encodeURIComponent(key.normalize("NFD")))).toBe(200)
  expect(await status("a-100%-secret-key", "a-100%-secret-key")).toBe(200)
  expect(await status(key, encodeURIComponent(`${key}x`))).toBe(401)
  expect(await status(" ".repeat(20), "")).toBe(503)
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
