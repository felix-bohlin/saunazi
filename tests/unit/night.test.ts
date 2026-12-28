import { describe, expect, it, vi } from "vitest"
import { CHAPTERS } from "../../src/chapters.ts"
import { DOOR_X } from "../../src/layout.ts"
import { tellNight } from "../../src/night.ts"
import { ENTRIES } from "../../src/notebook.ts"
import { CROSSROADS, ending, ENDINGS } from "../../src/paths.ts"
import { DISCOVERIES, type Discovery } from "../../src/places.ts"
import { QUESTIONS } from "../../src/proofs.ts"
import { dice, StandIn, type Player } from "./stand-in.ts"

/** Drawings are slow to make, and the same every night, so each is made once. */
function once<Given extends unknown[]>(draw: (...given: Given) => string) {
  const drawn = new Map<string, string>()
  return (...given: Given) => {
    const key = JSON.stringify(given)
    const drawing = drawn.get(key) ?? draw(...given)
    drawn.set(key, drawing)
    return drawing
  }
}

vi.mock(import("../../src/art.ts"), async (original) => {
  const art = await original()
  return {
    ...art,
    bun: once(art.bun),
    hands: once(art.hands),
    ledger: once(art.ledger),
    poem: once(art.poem),
    scarf: once(art.scarf),
  }
})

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

/** Whether it is still known in the chapters to come. */
const lasts = (what: Discovery) => !("passes" in DISCOVERIES[what])

const played = await nights(300)

describe("a night", () => {
  it("is told to the end, whatever the player does", () => {
    for (const { endings, flags, told } of played) {
      expect(told).toEqual(CHAPTERS)
      expect(endings).toEqual([ending(flags)])
    }
  })

  it.each(["Agda", "Tommy", "Kallfors", "Kling", "Pertti", "Eisvogel"])(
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

  it("counts guesses at everything there is to work out", () => {
    const asked = new Set(played.flatMap((story) => [...story.asked]))
    expect([...asked].toSorted()).toEqual(
      QUESTIONS.map(([prompt]) => prompt).toSorted(),
    )
  })

  it("ends badly for whoever settles on the wrong one", () => {
    const wrongly = played.filter(({ flags }) => flags.accused)
    expect(new Set(wrongly.map(({ flags }) => flags.accused)).size).toBe(4)
    for (const { flags } of wrongly)
      expect(ending(flags)).toBe(flags.exposed ? "swallow" : "accident")
  })

  it("has every clue somewhere to be found", () => {
    const found = new Set<string>(played.flatMap(({ book }) => book))
    expect(Object.keys(ENTRIES).filter((id) => !found.has(id))).toEqual([])
  })

  it("learns all there is to know of the whereabouts, when it is said to", () => {
    // Later chapters begin with it, whether the one before told it or not.
    const all = Object.keys(DISCOVERIES) as Discovery[]
    const inChapter = (chapter: string) =>
      all.filter((what) => DISCOVERIES[what].chapter === chapter)
    // Someone who settles on the wrong one never learns who it was.
    for (const { learnt, told } of played.filter(({ flags }) => !flags.accused))
      for (const [index, chapter] of told.entries()) {
        if (chapter === "prologue") continue
        const here = learnt[index] ?? []
        expect(here.filter(lasts)).toEqual(inChapter(chapter).filter(lasts))
        expect(inChapter(chapter)).toEqual(expect.arrayContaining(here))
      }
  })

  it("tells whose clogs are the largest to someone who looks at nothing", async () => {
    // The clogs in chapter VI are asked about as if that were in the apron.
    for (const { book } of await nights(20, { looks: () => false }))
      expect(book).toContain("kallfors46")
  })

  it("lets the player look at everything there is to see", () => {
    const missed = played.flatMap(({ outOfReach }) => outOfReach)
    expect([...new Set(missed)]).toEqual([])
  })

  it("has nobody talk with their back to all the others", () => {
    const turned = played.flatMap(({ lines }) =>
      lines
        .filter(({ flip, people, who, x }) => {
          const near = people.filter(
            (other) => other.id !== who && other.x < DOOR_X === x < DOOR_X,
          )
          return (
            near.length > 0 &&
            near.every((other) => (flip ? other.x > x : other.x < x))
          )
        })
        .map(({ text, who }) => `${who}: ${text}`),
    )
    expect([...new Set(turned)].toSorted()).toEqual([
      // It is said to the ice, where Tommy is.
      "keeper: Tommy?",
    ])
  })

  it("has them look at whoever they call by name or title", () => {
    const turned = played.flatMap(({ lines }) =>
      lines
        .filter(({ flip, people, text, who, x }) => {
          const keeper = people.find(({ id }) => id === "keeper")
          return (
            who !== "keeper" &&
            /, (badmästarn|\{name\})[.!?,]/.test(text) &&
            keeper &&
            (flip ? keeper.x > x : keeper.x < x)
          )
        })
        .map(({ text, who }) => `${who}: ${text}`),
    )
    expect([...new Set(turned)]).toEqual([])
  })

  it("has the keeper look at whoever talks to them", () => {
    const turned = played.flatMap(({ lines }) =>
      lines
        .filter(({ keeper, people, text, who, x }) => {
          if (!keeper || who === "keeper") return false
          const near = people.filter(
            (other) => other.id !== who && other.x < DOOR_X === x < DOOR_X,
          )
          const alone = near.length === 1 && near[0]?.id === "keeper"
          const called = /, (badmästarn|\{name\})[.!?,]/.test(text)
          return (
            (alone || called) && (keeper.flip ? x > keeper.x : x < keeper.x)
          )
        })
        .map(({ text, who }) => `${who}: ${text}`),
    )
    expect([...new Set(turned)]).toEqual([])
  })

  it("has no face give a lie away while the player looks for it", () => {
    expect([...new Set(played.flatMap(({ nervous }) => nervous))]).toEqual([])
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
