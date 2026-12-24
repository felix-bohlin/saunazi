import { describe, expect, it } from "vitest"
import { program, type Outcome } from "../../src/shots.ts"

const outcomes: Outcome[] = [
  { line: "He took a train.", shot: "train" },
  { line: "He never spoke.", shot: "silentKullberg" },
  { line: "Only you know.", shot: "alone" },
  { line: "She came with a bun.", shot: "bunFromAgda" },
]

describe("program", () => {
  it("shows every outcome once, in the order that it happened", () => {
    expect(program(outcomes, {})).toEqual([
      "alone",
      "silentKullberg",
      "train",
      "bunFromAgda",
    ])
  })

  it("begins with the suspicion, if there was one", () => {
    expect(program([outcomes[0]!], { suspect: 2 })).toEqual([
      "suspicion",
      "train",
    ])
  })
})
