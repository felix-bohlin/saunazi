import { describe, expect, it } from "vitest"
import { CHAPTERS } from "../../src/chapters.ts"
import { ENTRIES, entry, seedBefore, type EntryId } from "../../src/notebook.ts"

describe("seedBefore", () => {
  it("starts the night with an empty apron", () => {
    expect(seedBefore("prologue")).toEqual([])
  })

  it("holds only what earlier chapters give", () => {
    for (const chapter of CHAPTERS)
      for (const id of seedBefore(chapter))
        expect(CHAPTERS.indexOf(entry(id).chapter)).toBeLessThan(
          CHAPTERS.indexOf(chapter),
        )
  })

  it("holds everything but the branches by the epilogue", () => {
    const ids = Object.keys(ENTRIES) as EntryId[]
    expect(seedBefore("epilogue")).toEqual(
      ids.filter((id) => !entry(id).branch),
    )
  })
})
