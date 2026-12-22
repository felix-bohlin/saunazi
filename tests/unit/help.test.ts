import { describe, expect, it } from "vitest"
import { handful } from "../../src/help.ts"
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
