import { describe, expect, it } from "vitest"
import {
  DAYS_AFTER,
  LAST_EVENING,
  program,
  type Outcome,
} from "../../src/shots.ts"

const outcomes: Outcome[] = [
  { line: "He took a train.", shot: "train" },
  { line: "She came with a bun.", shot: "bunFromAgda" },
  { line: "He never spoke.", shot: "silentBullberg" },
  { line: "Only you know." },
]

describe("program", () => {
  it("shows the days after in the order that they happened", () => {
    expect(program(DAYS_AFTER, outcomes)).toEqual(["silentBullberg", "train"])
  })

  it("leaves the last evening until the story has come to it", () => {
    expect(program(LAST_EVENING, outcomes)).toEqual(["bunFromAgda"])
  })
})
