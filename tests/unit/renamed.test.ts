import { describe, expect, it } from "vitest"
import { ENTRIES } from "../../src/notebook.ts"
import {
  askedBefore,
  OPENING,
  updated,
  updatedLine,
} from "../../src/renamed.ts"
import {
  decode,
  encode,
  fingerprint,
  type Move,
  type Run,
} from "../../src/tape.ts"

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
      "tesla",
    ],
    chapter: "ch6",
    flags: { kariFree: 1, voice: 1 },
    looked: { andreas: 2, gustav: 1, vivi: 3 },
    moves: [
      move("evidence", "poemsAndreas+bun"),
      move("evidence", "kari+andreas"),
      move("evidence", "tesla"),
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

  it("leaves out clues that are no longer in the story", () => {
    const book = ["bun", "agdaPrints", "d2143"] as unknown as Run["book"]
    expect(updated({ ...old, book }).book).toEqual(["bun"])
  })

  it("keeps what happened, and who was looked at", () => {
    expect(now.flags).toEqual({ elseMarieFree: 1, voice: 1 })
    expect(now.looked).toEqual({ tommy: 2, gunde: 1, vivi: 3 })
  })

  it("keeps the moves, and leaves what the player wrote alone", () => {
    expect(decode(now.moves!).map(({ value }) => value)).toEqual([
      "poemsTommy+bun",
      "elseMarie+tommy",
      "raceBicycle",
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

describe("a night saved while Tommy was called Attila", () => {
  const old = {
    book: [
      "attilaCounts",
      "attilaGlasses",
      "attilaToes",
      "bareAttila",
      "poemsAttila",
    ],
    chapter: "ch3",
    flags: {},
    looked: { attila: 2 },
    moves: [
      move("evidence", "poemsAttila+bun"),
      move("look", "attila"),
      move("note", "attila"),
    ].join(" "),
    name: "attila",
    words: 4,
  } as unknown as Run
  const now = updated(old)

  it("keeps every clue, and who was looked at", () => {
    expect(new Set(now.book).size).toBe(old.book.length)
    for (const id of now.book) expect(ENTRIES).toHaveProperty(id)
    expect(now.looked).toEqual({ tommy: 2 })
  })

  it("keeps the moves, and leaves what the player wrote alone", () => {
    expect(decode(now.moves!).map(({ value }) => value)).toEqual([
      "poemsTommy+bun",
      "tommy",
      "attila",
    ])
    expect(now.name).toBe("attila")
  })
})

/** A night in the prologue, with moves of these kinds. */
const night = (kinds: Move["kind"][], more: Partial<Run> = {}): Run => ({
  book: [],
  chapter: "prologue",
  flags: {},
  moves: kinds
    .map((kind) => encode({ after: 5, kind, mark: "abc", value: "" }))
    .join(" "),
  name: "",
  words: 0,
  ...more,
})

const kindsOf = (run: Run) => decode(run.moves!).map(({ kind }) => kind)

describe("a night saved while it still opened with only sounds", () => {
  const opening = ["name", "task", "choice", "tap", "title"]

  it("goes on from the same spot", () => {
    const old = night(["level", "title", "title", "name", "tap", "task", "tap"])
    const now = updated(old)
    expect(kindsOf(now)).toEqual(["level", "title", ...opening, "task", "tap"])
    expect(decode(now.moves!)[4]!.mark).toBe(fingerprint(OPENING))
    expect(updated(now)).toEqual(now)
  })

  it("goes on if it had only come to the name", () => {
    const now = updated(night(["title", "title", "name"]))
    expect(kindsOf(now)).toEqual(["title", ...opening])
  })

  it("is left alone if it began later or has the new opening", () => {
    const later = night(["title", "title", "name"], { from: "19:00" })
    expect(updated(later)).toEqual(later)
    const fresh = night(["title", "name", "task", "choice", "tap", "title"])
    expect(updated(fresh)).toEqual(fresh)
  })
})

it("puts the new names in old lines of the log", () => {
  expect(updatedLine("1:02.3 kari: Takk.")).toBe("1:02.3 elseMarie: Takk.")
  expect(updatedLine("1:02.3 olsson: Jaha.")).toBe("1:02.3 kling: Jaha.")
  expect(updatedLine("1:02.3 look at andreas: Attila")).toBe(
    "1:02.3 look at tommy: Attila",
  )
  expect(updatedLine("1:02.3 attila: Tack.")).toBe("1:02.3 tommy: Tack.")
  expect(updatedLine("1:02.3 + bareAttila")).toBe("1:02.3 + bareTommy")
  expect(updatedLine("1:02.3 ** NOTE: attila sits")).toBe(
    "1:02.3 ** NOTE: attila sits",
  )
  expect(updatedLine("1:02.3 + gustavClogs")).toBe("1:02.3 + gundeClogs")
  expect(updatedLine("1:02.3 + tesla")).toBe("1:02.3 + raceBicycle")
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

  it("is still known by the salesman's old name", () => {
    expect(askedBefore("Fråga Pertti | Fråga Bullberg")).toContain(
      "Fråga Pertti | Fråga Kullberg",
    )
  })

  it("knows the choice at the ladder from before", () => {
    expect(askedBefore("”Tommy?” | Säg ingenting.")).toContain(
      "Säg hans namn. | Säg ingenting.",
    )
  })

  it("is still known when only one of its answers was reworded", () => {
    expect(
      askedBefore("Göm Else-Marie. | Ta in Else-Marie som vittne."),
    ).toContain("Göm Else-Marie. | Ta med Else-Marie in som vittne.")
  })

  it("is known by each of the ways it has been asked", () => {
    const asked = askedBefore(
      "Varför trodde mannen att Tommy var Eisvogel? Välj två ledtrådar.",
    )
    expect(asked).toContain(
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

const asked = (kind: Move["kind"], prompt: string, value = "") =>
  encode({ after: 5, kind, mark: fingerprint(prompt), value })
const read = (chapter: Run["chapter"], ...made: string[]) =>
  decode(updated(night([], { chapter, moves: made.join(" ") })).moves!).map(
    ({ kind, mark, value }) => [kind, mark, value],
  )

describe("a night saved while code was thrown by hand", () => {
  const tap = asked("tap", "x")
  const question = ["choice", fingerprint("Ställ samma fråga med vatten."), "0"]

  it("asks with one press, without the throws that went wrong", () => {
    expect(
      read(
        "ch2",
        tap,
        asked("evidence", "morse ..-", "---"),
        tap,
        asked("evidence", "morse ..-", "?"),
        asked("evidence", "morse ..-", "..-"),
        tap,
      ),
    ).toEqual([
      ["tap", fingerprint("x"), ""],
      question,
      ["tap", fingerprint("x"), ""],
    ])
  })

  it("waits for the press if it was never thrown right", () => {
    expect(read("ch2", asked("evidence", "morse ..-", "---"), tap)).toEqual([])
  })

  it("goes on past the answer that is now thrown at once", () => {
    expect(read("epilogue", asked("evidence", "morse -.--", "-.--"))).toEqual(
      [],
    )
    expect(askedBefore("Svara med vatten. | Häng tillbaka skopan.")).toContain(
      "Långt, kort, långt, långt. | Häng tillbaka skopan.",
    )
  })
})
