import { describe, expect, it } from "vitest"
import {
  after,
  decided,
  ending,
  guessing,
  knownFlags,
  onMySide,
  sides,
  standing,
  suspected,
  suspecting,
  voices,
  type Flags,
  type Happening,
} from "../../src/paths.ts"

const night = (...what: Happening[]) => what.reduce<Flags>(after, {})

const leanings = (flags: Flags) =>
  Object.fromEntries(
    sides(flags).flatMap(({ leaning, who }) =>
      who.map((each) => [each, leaning]),
    ),
  )

const guesses = (count: number, patience: number) =>
  Array.from({ length: count }).reduce<Flags>(
    (flags) => guessing(flags, patience),
    {},
  )

const kullbergAt = (doubt: number) => leanings({ doubt }).kullberg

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
    const twice = ["caughtOutside", "caughtOutside"] as const
    expect(ending(night(...twice, "wonTheDawn"))).toBe("all")
    expect(ending(night(...twice, "caughtOutside", "wonTheDawn"))).toBe("three")
  })

  it("makes one wrong guess too many cost some trust", () => {
    expect(guesses(2, 3).doubt).toBeUndefined()
    expect(guesses(4, 3)).toMatchObject({ doubt: 1, guesses: 4 })
    expect(guesses(4, 2)).toMatchObject({ doubt: 2, guesses: 4 })
  })

  it("lets Kallfors walk from a keeper who has only guessed", () => {
    // Bullberg goes first, and that can still be won without him.
    expect(ending(after(guesses(6, 2), "wonTheDawn"))).toBe("three")
    expect(ending(after(guesses(8, 2), "wonTheDawn"))).toBe("three")
    expect(ending(after(guesses(10, 2), "wonTheDawn"))).toBe("accident")
  })

  it("never has choices alone turn Vivi and Pertti away", () => {
    const doubting = ["caughtOutside", "freedElseMarie"] as const
    expect(standing(night(...doubting)).vivi).toBe(true)
  })

  it("remembers whom the keeper suspected", () => {
    expect(suspected({})).toBeUndefined()
    expect(suspected(suspecting({}, 0))).toBe("kallfors")
    expect(suspected(suspecting({}, 4))).toBe("agda")
  })

  it("survives a doubted keeper only with Agda", () => {
    expect(
      ending(night("tookElseMarieIn", "caughtOutside", "caughtOutside")),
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
    expect(kullberg("caughtOutside", "caughtOutside")).toBe(false)
    expect(
      kullberg("caughtOutside", "viviBelievesElseMarie", "caughtOutside"),
    ).toBe(true)
    expect(kullberg("viviBelievesElseMarie", "caughtOutside")).toBe(true)
    expect(kullberg("tookElseMarieIn", "caughtOutside", "freedElseMarie")).toBe(
      false,
    )
    expect(
      night("caughtOutside", "caughtOutside", "caughtOutside", "lostTheDawn")
        .doubt,
    ).toBe(3)
  })

  it("leaves out what the night does not know", () => {
    expect(knownFlags({ doubt: 1, fate: 2, hodl: 1 })).toEqual({ doubt: 1 })
  })

  describe("who is on the keeper's side", () => {
    it("is everyone on a night where nothing has gone wrong", () => {
      expect(onMySide({})).toBe(4)
      expect(new Set(Object.values(leanings({})))).toEqual(new Set(["with"]))
    })

    it("says beforehand who will speak up if the dawn is won", () => {
      const every = [0, 1]
      for (const doubt of [0, 1, 2, 3, 4, 5, 6])
        for (const exposed of every)
          for (const hold of every)
            for (const released of every)
              for (const elseMarieIn of every)
                for (const elseMarieFree of every) {
                  const flags: Flags = {
                    doubt,
                    elseMarieFree,
                    elseMarieIn,
                    exposed,
                    hold,
                    released,
                  }
                  const won = after(flags, "wonTheDawn")
                  const told = leanings(flags)
                  for (const [who, stands] of Object.entries(standing(won)))
                    expect(told[who] !== "silent", JSON.stringify(flags)).toBe(
                      stands,
                    )
                  expect(onMySide(flags)).toBe(voices(won))
                  // And once it is won, it says what happened.
                  expect(onMySide(won)).toBe(voices(won))
                }
    })

    it("has Bullberg waver one step before he is lost", () => {
      expect([0, 1, 2, 3].map(kullbergAt)).toEqual([
        "with",
        "with",
        "unsure",
        "silent",
      ])
      expect(sides({ doubt: 0 })[1]!.title).not.toBe(
        sides({ doubt: 1 })[1]!.title,
      )
    })

    it("tells a threat apart from trust", () => {
      expect(leanings(night("threatenedViviAndPertti"))).toMatchObject({
        pertti: "held",
        vivi: "held",
      })
      const let_go = night("threatenedViviAndPertti", "releasedViviAndPertti")
      expect(leanings(let_go)).toMatchObject({ pertti: "with", vivi: "with" })
    })

    it("has nobody on the side of a keeper who lost the dawn", () => {
      const lost = night("lostTheDawn")
      expect(decided(lost)).toBe(true)
      expect(voices(lost)).toBe(0)
    })

    it("gives every state words of its own", () => {
      const titles = new Set<string>()
      const whys = new Set<string>()
      for (const flags of [
        {},
        { doubt: 1 },
        { doubt: 2 },
        { doubt: 3 },
        { doubt: 4 },
        { doubt: 5 },
        { exposed: 1 },
        { elseMarieIn: 1 },
        { hold: 1 },
        { exposed: 1, hold: 1 },
        { hold: 1, released: 1 },
      ] satisfies Flags[])
        for (const { title, why } of sides(flags)) {
          titles.add(title)
          whys.add(why)
        }
      expect(titles.size).toBe(10)
      expect(whys.size).toBe(14)
    })
  })
})
