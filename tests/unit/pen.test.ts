import { describe, expect, it } from "vitest"
import { measure, write, type Hand } from "../../src/pen.ts"

const HAND: Hand = { lean: 0.3, nib: [0.8, 1.3], wide: 1 }

/** How many pixels of ink there are in a text. */
const area = (text: string) =>
  [...(write(text, 0, 20, 8, HAND)?.ink ?? "").matchAll(/h(\d+)v1/g)].reduce(
    (sum, [, w]) => sum + Number(w),
    0,
  )

describe("the pen", () => {
  it("knows the letters of the names that people here have", () => {
    for (const name of [
      "Åsa Öberg",
      "Zoë",
      "José",
      "Łukasz",
      "Đorđe",
      "Søren",
      "Ægir",
      "Anne-Marie",
      "O'Neill",
      "Šárka",
    ])
      expect(write(name, 0, 20, 8, HAND)?.ink).toMatch(/^M/)
  })

  it("says so when it does not know one", () => {
    expect(write("Юля", 0, 20, 8, HAND)).toBeNull()
    expect(measure("美咲", 8, HAND)).toBeNull()
  })

  it("writes the ring of an o, and does not take it for a dot", () => {
    expect(area("o")).toBeGreaterThan(area(".") * 4)
    expect(area(".")).toBeGreaterThan(0)
  })

  it("is as wide as it measures", () => {
    expect(write("Saga", 0, 20, 8, HAND)?.width).toBeCloseTo(
      measure("Saga", 8, HAND) ?? 0,
    )
  })
})
