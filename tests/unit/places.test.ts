import { describe, expect, it } from "vitest"
import { knownAt, Whereabouts, type PlaceId } from "../../src/places.ts"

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
