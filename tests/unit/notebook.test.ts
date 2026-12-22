import { describe, expect, it } from "vitest"
import { CHAPTERS, ENTRIES, entry, seedBefore } from "../../src/notebook.ts"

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

  it("holds everything by the epilogue", () => {
    expect(seedBefore("epilogue")).toHaveLength(Object.keys(ENTRIES).length)
  })
})
