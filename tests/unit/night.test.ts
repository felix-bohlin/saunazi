import { describe, expect, it } from "vitest"
import { CHAPTERS } from "../../src/chapters.ts"
import { tellNight } from "../../src/night.ts"
import { ENTRIES } from "../../src/notebook.ts"
import { CROSSROADS, ending, ENDINGS } from "../../src/paths.ts"
import { dice, StandIn, type Player } from "./stand-in.ts"

const play = async (story: StandIn) => {
  const night = tellNight({ scene: story.scene, story }, "prologue")
  await Promise.race([night, story.over])
  return story
}

/** Many nights, played by as many different people. */
const nights = (count: number, how: Partial<Player> = {}) =>
  Promise.all(
    Array.from({ length: count }, (_, seed) =>
      play(new StandIn({ ...dice(seed), ...how })),
    ),
  )

const played = await nights(300)
const thorough = await nights(100, { looks: () => true })

describe("a night", () => {
  it("is told to the end, whatever the player does", () => {
    for (const { endings, flags, told } of played) {
      expect(told).toEqual(CHAPTERS)
      expect(endings).toEqual([ending(flags)])
    }
  })

  it.each(["Agda", "Attila", "Kallfors", "Kling", "Pertti", "Schwalbe"])(
    "is told to the end to someone called %s",
    async (name) => {
      for (const { endings, told } of await nights(20, { name })) {
        expect(told).toEqual(CHAPTERS)
        expect(endings).toHaveLength(1)
      }
    },
  )

  it("can end in every way", () => {
    const endings = new Set(played.flatMap(({ endings: all }) => all))
    expect([...endings].toSorted()).toEqual(Object.keys(ENDINGS).toSorted())
  })

  it("has every clue somewhere to be found", () => {
    const found = new Set<string>(played.flatMap(({ book }) => book))
    expect(Object.keys(ENTRIES).filter((id) => !found.has(id))).toEqual([])
  })

  it("never has to remind someone who looks at everything", () => {
    expect(thorough.flatMap(({ reminded }) => reminded)).toEqual([])
  })

  it("lets the player look at everything there is to see", () => {
    const missed = played.flatMap(({ outOfReach }) => outOfReach)
    // Nothing in chapter V lets the player look at anyone, so these two are a
    // mistake. Once they can be seen, or are gone, this list is to be empty.
    expect([...new Set(missed)]).toEqual([
      "ch5: agdaScarf on agda",
      "ch5: agdaRope on agda",
    ])
  })

  it.each(CROSSROADS)("can go back to %s and end again", async (at) => {
    const { endings, told } = await play(new StandIn(dice(1), [at]))
    const again = at === "dark" ? "prologue" : at
    expect(told).toEqual([
      ...CHAPTERS,
      ...CHAPTERS.slice(CHAPTERS.indexOf(again)),
    ])
    expect(endings).toHaveLength(2)
  })
})
