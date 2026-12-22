import { describe, expect, it } from "vitest"
import {
  after,
  ending,
  knownFlags,
  standing,
  voices,
  type Flags,
  type Happening,
} from "../../src/paths.ts"

const night = (...what: Happening[]) => what.reduce<Flags>(after, {})

describe("paths through the night", () => {
  it("has everyone standing when every secret is kept", () => {
    expect(voices({})).toBe(4)
    expect(ending({})).toBe("all")
  })

  it("loses Agda while Kari is locked in", () => {
    expect(standing(night("tookKariIn")).agda).toBe(false)
    expect(ending(night("tookKariIn"))).toBe("three")
  })

  it("wins Agda back when Kari is let out", () => {
    expect(ending(night("tookKariIn", "freedKari"))).toBe("all")
  })

  it("survives a doubted keeper only with Agda", () => {
    expect(ending(night("lostTheDawn"))).toBe("all")
    expect(ending(night("tookKariIn", "lostTestimony", "lostTestimony"))).toBe(
      "accident",
    )
  })

  it("lets Kallfors walk when Agda is exposed", () => {
    expect(ending(night("exposedAgda"))).toBe("swallow")
    expect(ending(night("tookKariIn", "exposedAgda", "freedKari"))).toBe(
      "swallow",
    )
  })

  it("empties the bench when Vivi and Pertti are forced to speak", () => {
    expect(ending(night("threatenedViviAndPertti"))).toBe("empty")
    expect(ending(night("threatenedViviAndPertti", "exposedAgda"))).toBe(
      "empty",
    )
    expect(
      ending(night("threatenedViviAndPertti", "exposedAgda", "lostTheDawn")),
    ).toBe("swallow")
  })

  it("gives Vivi and Pertti their own will back when released", () => {
    expect(
      ending(night("threatenedViviAndPertti", "releasedViviAndPertti")),
    ).toBe("all")
    expect(
      ending(
        night(
          "threatenedViviAndPertti",
          "exposedAgda",
          "releasedViviAndPertti",
        ),
      ),
    ).toBe("swallow")
  })

  it("adds up the doubt over the night", () => {
    const kullberg = (...what: Happening[]) => standing(night(...what)).kullberg
    expect(kullberg("caughtOutside")).toBe(true)
    expect(kullberg("caughtOutside", "lostTestimony")).toBe(false)
    expect(kullberg("caughtOutside", "viviBelievesKari", "lostTestimony")).toBe(
      true,
    )
    expect(kullberg("viviBelievesKari", "lostTestimony")).toBe(true)
    expect(kullberg("tookKariIn", "lostTestimony", "freedKari")).toBe(false)
    expect(
      night("lostTestimony", "lostTestimony", "lostTestimony", "lostTheDawn")
        .doubt,
    ).toBe(3)
  })

  it("leaves out what the night does not know", () => {
    expect(knownFlags({ doubt: 1, fate: 2, hodl: 1 })).toEqual({ doubt: 1 })
  })
})
