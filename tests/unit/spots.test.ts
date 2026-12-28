import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CHAPTERS, DARK } from "../../src/chapters.ts"
import { seedBefore } from "../../src/notebook.ts"
import { accused, ending, voices, VOICES, type Flags } from "../../src/paths.ts"
import { canWinDawn } from "../../src/proofs.ts"
import * as saves from "../../src/saves.ts"
import { nightAt, SPOTS } from "../../src/spots.ts"

const kept = new Map<string, string>()

beforeEach(() => {
  kept.clear()
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    removeItem: (key: string) => kept.delete(key),
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})

afterEach(() => vi.unstubAllGlobals())

const mark = (at: (typeof SPOTS)[number], flags: Flags) =>
  saves.saveCrossroad(at, {
    book: ["bun"],
    chapter: at === "dark" ? "prologue" : at,
    flags,
    name: "Saga",
    words: 4,
  })

const LATER = SPOTS.filter((at) => at !== "prologue")

describe("a night that begins in the middle", () => {
  it("can begin at every chapter", () => {
    for (const chapter of CHAPTERS) expect(SPOTS).toContain(chapter)
  })

  it("can be saved and gone on with, wherever it begins", () => {
    for (const at of LATER) {
      saves.save(nightAt(at, "Badmästarn"))
      expect(saves.saved(), at).toEqual(nightAt(at, "Badmästarn"))
      expect(saves.begun(saves.saved()!), at).toBe(true)
    }
    expect(nightAt("dark", "Badmästarn").from).toBe(DARK)
  })

  it("goes by what the player chose, but forgets what they guessed wrong", () => {
    mark("ch6", { doubt: 1, exposed: 1, guessed: 41, hold: 1 })
    const { book, flags, name } = nightAt("ch6", "Badmästarn")
    expect(flags).toMatchObject({ doubt: 1, exposed: 1, guessed: 0, hold: 1 })
    expect(book).toEqual(["bun"])
    expect(name).toBe("Saga")
  })

  it("begins at dawn with the right one to accuse", () => {
    mark("dawn", { accused: 2, guessed: 41 })
    const { flags } = nightAt("dawn", "Badmästarn")
    expect(accused(flags)).toBeUndefined()
    expect(canWinDawn(flags)).toBe(true)
  })

  it("takes away the doubt that guesses used to add", () => {
    mark("ch6", { doubt: 4, guesses: 9 })
    expect(nightAt("ch6", "Badmästarn").flags.doubt).toBe(1)
  })

  it("ends as it did when it begins at the epilogue", () => {
    const flags = { accused: 2, guessed: 41, lost: 1 }
    mark("epilogue", flags)
    expect(ending(nightAt("epilogue", "Badmästarn").flags)).toBe(ending(flags))
  })

  it("can end well at every chapter that was never kept", () => {
    mark("ch2", {})
    for (const at of LATER) {
      const { book, chapter, flags, name } = nightAt(at, "Badmästarn")
      expect(voices(flags), at).toBeGreaterThanOrEqual(VOICES)
      if (at !== "ch2") expect(book).toEqual(seedBefore(chapter))
      expect(name).toBe("Saga")
    }
  })
})

describe("the chapters of a night from before they were kept", () => {
  const run = { book: [], flags: {}, name: "Saga", words: 0 }

  it("are kept once, without what was done in them", () => {
    mark("ch2", { hold: 1 })
    saves.savePast([
      { ...run, chapter: "prologue", moves: "" },
      { ...run, chapter: "ch2", moves: "" },
      { ...run, chapter: "ch3", moves: "" },
    ])
    saves.save({ ...run, chapter: "ch4", moves: "" })
    saves.keepChapters()
    const marks = saves.crossroads()
    expect(Object.keys(marks).toSorted()).toEqual(["ch2", "ch3", "ch4"])
    expect(marks.ch2?.flags).toEqual({ hold: 1 })
    expect(marks.ch3).toEqual({ ...run, chapter: "ch3" })
  })
})
