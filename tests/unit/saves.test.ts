import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import * as saves from "../../src/saves.ts"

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

const run = { book: ["bun"], chapter: "ch2", flags: {}, name: "Saga", words: 4 }

describe("what the browser has kept", () => {
  it("gives back a night that was saved", () => {
    kept.set("ladles-save", JSON.stringify(run))
    expect(saves.saved()).toEqual(run)
  })

  it.each([
    ["is cut short", '{"chapter":"ch2"}'],
    ["is not a night", "[]"],
    [
      "is from a chapter that is gone",
      JSON.stringify({ ...run, chapter: "x" }),
    ],
    ["has moves that cannot be read", JSON.stringify({ ...run, moves: 7 })],
    ["is not even JSON", "{"],
  ])("has no night when what is there %s", (_, save) => {
    kept.set("ladles-save", save)
    expect(saves.saved()).toBeNull()
  })

  it("leaves out earlier chapters that cannot be read", () => {
    kept.set("ladles-past", JSON.stringify([{ chapter: "ch1" }, run, null]))
    expect(saves.past()).toEqual([run])
    kept.set("ladles-past", '{"chapter":"ch1"}')
    expect(saves.past()).toEqual([])
  })

  it("leaves out crossroads that cannot be read", () => {
    kept.set("ladles-crossroads", JSON.stringify({ voice: run, hold: 3 }))
    expect(saves.crossroads()).toEqual({ voice: run })
    kept.set("ladles-crossroads", "null")
    expect(saves.crossroads()).toEqual({})
  })

  it("counts an ending even if the old ones cannot be read", () => {
    kept.set("ladles-endings", '"all"')
    expect(saves.see("accident")).toEqual(["accident"])
  })
})
