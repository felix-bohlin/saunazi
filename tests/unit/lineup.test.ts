import { describe, expect, it } from "vitest"
import { Lineup } from "../../src/lineup.ts"

const lineup = () =>
  new Lineup(["agda", "kallfors", "kullberg", "vivi"], "kullberg")

describe("Lineup", () => {
  it("knows who it was", () => {
    expect(lineup().point("kullberg")).toBe(true)
    expect(lineup().point("agda")).toBe(false)
    expect(lineup().point(undefined)).toBe(false)
  })

  it("gives the hint first, and then leaves two and one", () => {
    const people = lineup()
    expect(people.think()).toBe(true)
    expect(people.people).toHaveLength(4)
    expect(people.think()).toBe(false)
    expect(people.people).toEqual(["agda", "kullberg"])
    expect(people.think()).toBe(false)
    expect(people.people).toEqual(["kullberg"])
  })

  it("leaves those who want it hard to themselves, but shows the help", () => {
    const people = lineup()
    for (const who of ["agda", "vivi"] as const) {
      expect(people.lit).toBe(false)
      people.point(who)
      expect(people.forgive(3)).toBe(false)
    }
    expect(people.people).toHaveLength(4)
    expect(people.lit).toBe(true)
    people.think()
    expect(people.lit).toBe(false)
  })

  it("lets the others forget who it was not, and gives the hint once", () => {
    const people = lineup()
    people.point("agda")
    expect(people.forgive(2)).toBe(true)
    people.point("vivi")
    expect(people.forgive(2)).toBe(false)
    expect(people.people).toEqual(["kallfors", "kullberg"])
  })
})
