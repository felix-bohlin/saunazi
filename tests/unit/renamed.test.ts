import { describe, expect, it } from "vitest"
import { ENTRIES } from "../../src/notebook.ts"
import { askedBefore, updated, updatedLine } from "../../src/renamed.ts"
import { decode, encode, fingerprint, type Run } from "../../src/tape.ts"

const move = (kind: "evidence" | "look" | "name" | "note", value: string) =>
  encode({ after: 1, kind, mark: fingerprint(kind), value })

describe("a night saved before people were renamed", () => {
  const old = {
    book: [
      "gustavClogs",
      "andreasCounts",
      "bareAndreas",
      "kariRuhig",
      "perfectSchwalbe",
      "bun",
    ],
    chapter: "ch6",
    flags: { kariFree: 1, voice: 1 },
    looked: { andreas: 2, gustav: 1, vivi: 3 },
    moves: [
      move("evidence", "poemsAndreas+bun"),
      move("evidence", "kari+andreas"),
      move("look", "gustav"),
      move("name", "kari"),
      move("note", "andreas+kari"),
    ].join(" "),
    name: "gustav",
    words: 4,
  } as unknown as Run
  const now = updated(old)

  it("keeps every clue", () => {
    expect(now.book).toHaveLength(old.book.length)
    for (const id of now.book) expect(ENTRIES).toHaveProperty(id)
  })

  it("keeps what happened, and who was looked at", () => {
    expect(now.flags).toEqual({ elseMarieFree: 1, voice: 1 })
    expect(now.looked).toEqual({ attila: 2, gunde: 1, vivi: 3 })
  })

  it("keeps the moves, and leaves what the player wrote alone", () => {
    expect(decode(now.moves!).map(({ value }) => value)).toEqual([
      "poemsAttila+bun",
      "elseMarie+attila",
      "gunde",
      "kari",
      "andreas+kari",
    ])
    expect(now.name).toBe("gustav")
  })

  it("does nothing to a new one", () => {
    expect(updated(now)).toEqual(now)
  })
})

it("puts the new names in old lines of the log", () => {
  expect(updatedLine("1:02.3 kari: Takk.")).toBe("1:02.3 elseMarie: Takk.")
  expect(updatedLine("1:02.3 olsson: Jaha.")).toBe("1:02.3 kling: Jaha.")
  expect(updatedLine("1:02.3 look at andreas: Attila")).toBe(
    "1:02.3 look at attila: Attila",
  )
  expect(updatedLine("1:02.3 + gustavClogs")).toBe("1:02.3 + gundeClogs")
  expect(updatedLine("1:02.3 ** NOTE: kari sits")).toBe(
    "1:02.3 ** NOTE: kari sits",
  )
})

describe("a question that has been reworded", () => {
  it("is still known by how it was asked before", () => {
    expect(askedBefore("Kallfors | Vivi Stern")).toContain(
      "Kallfors | Vivi Strand",
    )
    expect(new Set(askedBefore("Vem äger träskorna?"))).toEqual(
      new Set(["Vem äger träskorna?"]),
    )
  })

  it("is known by each of the ways it has been asked", () => {
    const asked = askedBefore(
      "Varför trodde mannen att Attila var Eisvogel? Välj två ledtrådar.",
    )
    expect(asked).toContain(
      "Varför trodde mannen att Attila var Schwalbe? Välj två ledtrådar.",
    )
    expect(asked).toContain(
      "Vad trodde han att han hade hört? Välj två ledtrådar.",
    )
  })
})
