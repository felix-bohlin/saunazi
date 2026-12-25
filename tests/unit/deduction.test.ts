import { describe, expect, it } from "vitest"
import { Deduction } from "../../src/deduction.ts"
import type { Level } from "../../src/level.ts"
import type { EntryId } from "../../src/notebook.ts"

const BOOK: EntryId[] = [
  "attilaToes",
  "bun",
  "krona",
  "printsBare",
  "raceBicycle",
]

/** Plays a deduction as the story does, asking before each pair. */
const deduce = (level: Level) => {
  const deduction = new Deduction(
    "printsBare",
    ["nineToes", "attilaToes"],
    ["raceBicycle"],
  )
  const ask = () => deduction.ask(level, BOOK)
  return {
    ask,
    deduction,
    join: (...picked: EntryId[]) => {
      ask()
      return deduction.join(picked)
    },
  }
}

describe("Deduction", () => {
  it("takes the two halves in either order", () => {
    const right = { kind: "right" }
    expect(deduce(3).join("printsBare", "attilaToes")).toEqual(right)
    expect(deduce(3).join("nineToes", "printsBare")).toEqual(right)
  })

  it("does not take two of the same half", () => {
    expect(deduce(3).join("nineToes", "attilaToes").kind).toBe("same")
  })

  it("tells when one of the two is right, but not which", () => {
    const half = { hint: false, kind: "half" }
    expect(deduce(3).join("bun", "printsBare")).toEqual(half)
    expect(deduce(3).join("bun", "krona").kind).toBe("wrong")
  })

  it("asks for what the keeper has", () => {
    expect(deduce(3).ask()).toEqual({
      expected: ["printsBare", "attilaToes"],
      lit: false,
    })
  })

  it("gives the hint after two wrong pairs, not after backing out", () => {
    const { ask, join } = deduce(3)
    for (let times = 0; times < 3; times++)
      expect(join()).toEqual({ kind: "none" })
    expect(join("printsBare", "bun")).toMatchObject({ hint: false })
    expect(ask().lit).toBe(false)
    expect(join("printsBare", "krona")).toMatchObject({ hint: true })
    expect(ask().lit).toBe(true)
  })

  it("does not count a good idea as wrong, whatever it is put with", () => {
    const { ask, join } = deduce(2)
    const hunch = { id: "raceBicycle", kind: "hunch" }
    expect(join("printsBare", "raceBicycle")).toEqual(hunch)
    expect(join("raceBicycle", "bun")).toEqual(hunch)
    expect(ask()).not.toHaveProperty("step")
  })

  it("thinks it over one step at a time, without a miss", () => {
    const { ask, deduction } = deduce(3)
    const steps = Array.from({ length: 4 }, () => {
      deduction.think()
      return ask().step
    })
    expect(steps).toEqual(["hint", "few", "answer", "answer"])
    expect(ask().lit).toBe(false)
  })
})

describe("Deduction for those who are helped", () => {
  it("keeps what was right, and narrows down the rest", () => {
    const { ask, join } = deduce(2)
    expect(ask()).not.toHaveProperty("step")
    expect(join("bun", "nineToes")).toEqual({
      hint: false,
      kind: "half",
      right: "nineToes",
    })
    expect(ask()).toEqual({
      expected: ["printsBare", "nineToes"],
      kept: "nineToes",
      lit: false,
      ruledOut: new Set(["bun"]),
      step: "hint",
    })
    expect(join("krona", "bun")).toEqual({ hint: false, kind: "wrong" })
    expect(ask()).toMatchObject({ step: "few" })
    expect(ask()).not.toHaveProperty("kept")
    join("krona", "bun")
    expect(ask()).toMatchObject({ step: "few" })
  })

  it("asks among a few from the start when it should be easy", () => {
    expect(deduce(1).ask()).toMatchObject({ step: "few" })
  })
})
