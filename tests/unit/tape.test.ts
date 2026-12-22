import { describe, expect, it } from "vitest"
import { Clock } from "../../src/clock.ts"
import {
  decode,
  encode,
  LONGEST,
  fingerprint,
  readRuns,
  writeRuns,
  type Move,
  type Run,
} from "../../src/tape.ts"

const MOVES: Move[] = [
  { after: 0, kind: "title", mark: fingerprint("Kapitel I"), value: "" },
  { after: 41, kind: "name", mark: fingerprint("name"), value: "Åsa: Ö & co" },
  { after: 7, kind: "choice", mark: fingerprint("a | b"), value: "1" },
  {
    after: 599,
    kind: "evidence",
    mark: fingerprint("Vad?"),
    value: "bun+krona",
  },
  { after: 12, kind: "tap", mark: fingerprint("”Hej”"), value: "" },
  { after: 3, kind: "pan", mark: "000", value: "212" },
  { after: 80, kind: "note", mark: "000", value: "Fel: skylten + hålet" },
]

describe("tape", () => {
  it("reads back every move it writes", () => {
    expect(decode(MOVES.map(encode).join(" "))).toEqual(MOVES)
    expect(decode("")).toEqual([])
  })

  it("does not record how long the phone was left lying", () => {
    const token = encode({ ...MOVES[0]!, after: 1e9 })
    expect(decode(token)[0]!.after).toBe(LONGEST)
  })

  it("reads pans from before they had a mark", () => {
    for (const [token, after] of [
      ["p5:212", 5],
      ["pgo:212", 600],
    ] as const)
      expect(decode(token)).toEqual([
        { after, kind: "pan", mark: "000", value: "212" },
      ])
    expect(encode({ after: 5, kind: "pan", mark: "", value: "212" })).toBe(
      "p0005:212",
    )
  })

  it("refuses moves it does not know", () => {
    expect(() => decode("?")).toThrow("Bad move")
  })

  it("finds the runs in a pasted log", () => {
    const run: Run = {
      book: ["bun"],
      chapter: "ch2",
      flags: { taught: 1 },
      moves: MOVES.slice(1, 3).map(encode).join(" "),
      name: "Åsa",
      words: 4,
    }
    const log = `Three Ladles log\r\nnow {}\r\n  ${writeRuns([run])}\r\n\r\n0:01.0 == ch2`
    expect(readRuns(log)).toEqual([run])
    expect(() => readRuns("Three Ladles log")).toThrow("no replay line")
  })
})

describe("Clock", () => {
  it("runs waits in order without taking the time", async () => {
    const clock = new Clock(() => false)
    await clock.start()
    const seen: string[] = []
    const wait = async (ms: number, name: string) => {
      await clock.wait(ms)
      seen.push(name)
    }
    const both = Promise.all([
      wait(60_000, "late").then(() => wait(10, "last")),
      wait(20, "early"),
    ])
    const before = performance.now()
    expect(await clock.until(() => seen.length === 3, 0)).toBe(true)
    await both
    expect(seen).toEqual(["early", "late", "last"])
    expect(performance.now() - before).toBeLessThan(5000)
  })

  it("gives up when nothing more will happen", async () => {
    const clock = new Clock(() => false)
    await clock.start()
    expect(await clock.until(() => false, 500)).toBe(false)
  })

  it("goes on when one thing sets off another", async () => {
    let walking = 2
    let arrived: (() => void) | null = null
    const walk = () => {
      walking = 2
      return new Promise<void>((resolve) => {
        arrived = resolve
      })
    }
    const clock = new Clock(() => {
      if (walking > 0 && --walking === 0) arrived?.()
      return walking > 0
    })
    await clock.start()
    let there = false
    void walk()
      .then(walk)
      .then(() => clock.wait(500))
      .then(() => {
        there = true
      })
    expect(await clock.until(() => there, 0)).toBe(true)
  })
})
