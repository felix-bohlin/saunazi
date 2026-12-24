import { describe, expect, it } from "vitest"
import { handful, nudged } from "../../src/help.ts"
import { ENTRIES, type EntryId } from "../../src/notebook.ts"

const BOOK = Object.keys(ENTRIES) as EntryId[]

describe("handful", () => {
  it("keeps the answer among a few others, the same each time", () => {
    const few = handful(BOOK, ["gate", "printsClogs"], "Var?")
    expect(few).toHaveLength(6)
    expect(few).toEqual(expect.arrayContaining(["gate", "printsClogs"]))
    expect(handful(BOOK, ["gate", "printsClogs"], "Var?")).toEqual(few)
  })

  it("gives other questions other company", () => {
    expect(handful(BOOK, ["gate"], "Var?")).not.toEqual(
      handful(BOOK, ["gate"], "Vem?"),
    )
  })

  it("makes do with a short book", () => {
    expect(handful(["bun", "gate"], ["gate"], "Var?")).toEqual(["bun", "gate"])
  })
})

describe("nudged", () => {
  it("comes a step closer each time, but never tells", () => {
    expect(nudged()).toBe("hint")
    expect(nudged("hint")).toBe("few")
    expect(nudged("few")).toBe("few")
  })

  it("can go straight to a few to choose among", () => {
    expect(nudged(undefined, "few")).toBe("few")
  })

  it("does not take back what was told", () => {
    expect(nudged("answer")).toBe("answer")
    expect(nudged("answer", "few")).toBe("answer")
  })
})
