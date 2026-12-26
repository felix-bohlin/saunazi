import { describe, expect, it } from "vitest"
import {
  after,
  ending,
  knownFlags,
  standing,
  suspected,
  suspecting,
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

  it("loses Agda while Else-Marie is locked in", () => {
    expect(standing(night("tookElseMarieIn")).agda).toBe(false)
    expect(ending(night("tookElseMarieIn"))).toBe("three")
  })

  it("wins Agda back when Else-Marie is let out", () => {
    expect(ending(night("tookElseMarieIn", "freedElseMarie"))).toBe("all")
  })

  it("has everyone stand only behind a keeper who proves it", () => {
    expect(ending(night("wonTheDawn"))).toBe("all")
    expect(voices(night("lostTheDawn"))).toBe(0)
    expect(ending(night("lostTheDawn"))).toBe("accident")
  })

  it("lets Kallfors walk from a keeper who proves nothing, whoever was willing", () => {
    expect(ending(night("threatenedViviAndPertti", "lostTheDawn"))).toBe(
      "accident",
    )
    expect(ending(night("exposedAgda", "lostTheDawn"))).toBe("swallow")
  })

  it("wins back a little trust at dawn, but not all of it", () => {
    const twice = ["lostTestimony", "lostTestimony"] as const
    expect(ending(night(...twice, "wonTheDawn"))).toBe("all")
    expect(ending(night(...twice, "lostTestimony", "wonTheDawn"))).toBe("three")
  })

  it("makes every third wrong guess cost some trust", () => {
    expect(night("guessed", "guessed").doubt).toBeUndefined()
    const flags = night("guessed", "guessed", "guessed", "guessed")
    expect(flags).toMatchObject({ doubt: 1, guesses: 4 })
  })

  it("remembers whom the keeper suspected", () => {
    expect(suspected({})).toBeUndefined()
    expect(suspected(suspecting({}, 0))).toBe("kallfors")
    expect(suspected(suspecting({}, 4))).toBe("agda")
  })

  it("survives a doubted keeper only with Agda", () => {
    expect(
      ending(night("tookElseMarieIn", "lostTestimony", "lostTestimony")),
    ).toBe("accident")
  })

  it("lets Kallfors walk when Agda is exposed", () => {
    expect(ending(night("exposedAgda"))).toBe("swallow")
    expect(
      ending(night("tookElseMarieIn", "exposedAgda", "freedElseMarie")),
    ).toBe("swallow")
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
    expect(
      kullberg("caughtOutside", "viviBelievesElseMarie", "lostTestimony"),
    ).toBe(true)
    expect(kullberg("viviBelievesElseMarie", "lostTestimony")).toBe(true)
    expect(kullberg("tookElseMarieIn", "lostTestimony", "freedElseMarie")).toBe(
      false,
    )
    expect(
      night("lostTestimony", "lostTestimony", "lostTestimony", "lostTheDawn")
        .doubt,
    ).toBe(3)
  })

  it("leaves out what the night does not know", () => {
    expect(knownFlags({ doubt: 1, fate: 2, hodl: 1 })).toEqual({ doubt: 1 })
  })
})
