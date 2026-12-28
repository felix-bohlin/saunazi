import { describe, expect, it } from "vitest"
import {
  DISCOVERIES,
  knownAt,
  untilRight,
  Whereabouts,
  type PlaceId,
} from "../../src/places.ts"

const who = (places: Whereabouts, at: PlaceId) =>
  places.at(at).map((each) => each.who)

describe("Whereabouts", () => {
  it("moves someone from where they said to where they were", () => {
    const places = new Whereabouts()
    places.claims("kullberg", "deck", "Där!")
    places.settle("kullberg", "lockers")
    expect(who(places, "deck")).toEqual([])
    expect(places.at("lockers")).toEqual([{ sure: true, who: "kullberg" }])
  })

  it("keeps someone who lies where they say they were", () => {
    const places = knownAt("ch5")
    expect(places.at("lockers")).toContainEqual(
      expect.objectContaining({ lies: true, who: "kallfors" }),
    )
  })

  it("helps by itself, sooner if it is easy, and only when asked if it is hard", () => {
    const helped = ([1, 2, 3] as const).map((level) => {
      const places = new Whereabouts()
      const all = [places.help(level)]
      for (const at of ["deck", "sauna"] as const) {
        places.ask(at)
        all.push(places.help(level))
      }
      return all
    })
    expect(helped).toEqual([
      ["hint", "place", "place"],
      [undefined, "hint", "place"],
      [undefined, undefined, undefined],
    ])
    const hard = new Whereabouts()
    hard.think()
    expect(hard.help(3)).toBe("hint")
  })

  it("forgets the tries once there is a new question", () => {
    const places = new Whereabouts()
    places.ask("deck")
    places.begin()
    expect(places.help(2)).toBeUndefined()
    expect(places.asked.size).toBe(0)
  })
})

describe("what is known at each hour", () => {
  it("has everyone in one place by dawn, and nobody without a face", () => {
    const places = knownAt("dawn")
    const all = [...places.people.values()].flat()
    expect(all.every(({ lies, sure }) => sure && !lies)).toBe(true)
    expect(new Set(all.map((each) => each.who)).size).toBe(all.length)
    expect(all).toHaveLength(8)
    expect(who(places, "ladder")).toEqual(["tommy", "kallfors"])
    expect(places.stranger).toBeNull()
  })

  it("does not say who was at the ladder before the keeper knows", () => {
    for (const chapter of ["ch2", "ch3", "ch4", "ch5", "ch6"] as const) {
      const places = knownAt(chapter)
      expect(places.stranger).toBe("ladder")
      expect(who(places, "ladder")).toEqual(["tommy"])
    }
  })
})

describe("asking until the right place is pointed out", () => {
  it("replies to every wrong place, and stops at the right one", async () => {
    const tries: PlaceId[] = ["deck", "sauna", "deck", "ladder", "lockers"]
    const said: string[] = []
    await untilRight(
      "ladder",
      {
        deck: "Inte där.",
        lockers: "Inte där heller.",
        sauna: async () => {
          said.push("Nej, sa Agda.")
        },
        woodshed: "Där var jag.",
      },
      async () => tries.shift()!,
      async (text) => {
        said.push(text)
      },
      async () => {},
    )
    expect(said).toEqual(["Inte där.", "Nej, sa Agda.", "Inte där."])
    expect(tries).toEqual(["lockers"])
  })

  it("goes on from another place, if that is enough", async () => {
    const tries: PlaceId[] = ["sauna", "deck", "ladder"]
    await untilRight(
      "ladder",
      {
        deck: async () => "enough",
        lockers: "Nej.",
        sauna: "Nej.",
        woodshed: "Nej.",
      },
      async () => tries.shift()!,
      async () => {},
      async () => {},
    )
    expect(tries).toEqual(["ladder"])
  })

  it("does not count as a miss where every place has the same reply", async () => {
    const tries: PlaceId[] = ["sauna", "deck", "woodshed"]
    const missed: string[] = []
    const thought: string[] = []
    await untilRight(
      "woodshed",
      "Nej. Där var jag inte.",
      async () => tries.shift()!,
      async (text) => void missed.push(text),
      async (text) => void thought.push(text),
    )
    expect(missed).toEqual([])
    expect(thought).toHaveLength(2)
  })
})

describe("what only passes", () => {
  it("is in the picture for the rest of the chapter, and not the next", () => {
    const places = knownAt("ch2")
    DISCOVERIES.viviHeardKallfors.learn(places)
    const notes = places.notes.get("lockers")!
    expect(notes.at(-1)).toMatch(/^Vivi säger/)
    expect(knownAt("ch3").notes.get("lockers")).not.toContain(notes.at(-1))
  })
})
