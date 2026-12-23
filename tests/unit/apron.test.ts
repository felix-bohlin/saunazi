import { describe, expect, it } from "vitest"
import { sections } from "../../src/apron.ts"
import { CHAPTERS } from "../../src/chapters.ts"
import {
  ENTRIES,
  entry,
  SAYS_IT_ALL,
  seedBefore,
  type EntryId,
} from "../../src/notebook.ts"

const ALL = Object.keys(ENTRIES) as EntryId[]

const under = (book: EntryId[], id: string) =>
  sections(book).find((section) => section.id === id)?.ids ?? []

describe("sections", () => {
  it("shows everything in the apron exactly once", () => {
    for (const book of [ALL, ...CHAPTERS.map(seedBefore)])
      expect(
        sections(book)
          .flatMap(({ ids }) => ids)
          .toSorted(),
      ).toEqual(book.toSorted())
  })

  it("puts clues away once something says it all", () => {
    const book: EntryId[] = ["printsBare", "nineToes", "printsClogs"]
    expect(under(book, "used")).toEqual([])
    expect(under([...book, "bareAndreas"], "used")).toEqual([
      "printsBare",
      "nineToes",
    ])
    expect(under([...book, "bareAndreas"], "known")).toEqual(["bareAndreas"])
    expect(under([...book, "bareAndreas"], "ladder")).toEqual(["printsClogs"])
  })

  it("keeps the sounds from the dark in order", () => {
    expect(under(["d2143", "d2131", "d2138"], "dark")).toEqual([
      "d2131",
      "d2138",
      "d2143",
    ])
  })

  it("never puts away what says it all", () => {
    const used = Object.values(SAYS_IT_ALL).flat()
    for (const id of Object.keys(SAYS_IT_ALL)) expect(used).not.toContain(id)
    expect(new Set(used).size).toBe(used.length)
  })
})

describe("titles", () => {
  it("are short, and no two are the same", () => {
    const titles = ALL.map((id) => entry(id).title)
    expect(new Set(titles).size).toBe(titles.length)
    for (const title of titles) expect(title.length).toBeLessThanOrEqual(32)
  })
})
