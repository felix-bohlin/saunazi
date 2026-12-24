import { describe, expect, it } from "vitest"
import { Hands, timeOf } from "../../src/hands.ts"

describe("Hands", () => {
  it("only goes as far as the drill did", () => {
    const hands = new Hands("21:28")
    expect(hands.time).toBe("21:45")
    hands.turn(-1)
    expect(hands.time).toBe("21:44")
    hands.turn(60)
    expect(hands.time).toBe("21:50")
    hands.turn(-60)
    expect(hands.time).toBe("21:15")
  })

  it("knows when it was, and when it was too dark", () => {
    const hands = new Hands("21:28")
    expect(hands.set("21:28")).toBe("right")
    expect(hands.set("21:30")).toBe("wrong")
    expect(hands.set("21:31")).toBe("dark")
  })

  it("shows the answer in the end, and goes back to it", () => {
    const hands = new Hands("21:28")
    expect([hands.think(), hands.think()]).toEqual(["hint", "few"])
    expect(hands.time).toBe("21:45")
    expect(hands.think()).toBe("answer")
    expect(hands.time).toBe("21:28")
    hands.turn(5)
    hands.set("21:33")
    expect(hands.time).toBe("21:28")
    expect(hands.forgive(2)).toBeUndefined()
  })

  it("tells those who are helped more each time, but not the answer", () => {
    const steps = ([1, 2, 3] as const).map((level) => {
      const hands = new Hands("21:28")
      return Array.from({ length: 3 }, () => hands.forgive(level))
    })
    expect(steps).toEqual([
      ["few", "few", "few"],
      ["hint", "few", "few"],
      [undefined, undefined, undefined],
    ])
  })
})

describe("timeOf", () => {
  it("goes on past midnight", () => {
    expect([5, 21 * 60 + 5, 24 * 60 + 7].map(timeOf)).toEqual([
      "00:05",
      "21:05",
      "00:07",
    ])
  })
})
