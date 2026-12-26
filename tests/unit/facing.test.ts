import { describe, expect, it } from "vitest"
import { Talk } from "../../src/facing.ts"

/** The sauna at eleven: the keeper by the stove, Kallfors by the door. */
const inside = [
  { id: "keeper", x: 84 },
  { id: "agda", x: 100 },
  { id: "kullberg", x: 128 },
  { id: "vivi", x: 148 },
  { id: "kallfors", x: 176 },
] as const

const people = [...inside]

describe("Talk", () => {
  it("has whoever speaks to all of them look where most of them are", () => {
    expect(new Talk().say("kallfors", "Mina herrar.", people)).toBe("left")
    expect(new Talk().say("agda", "Hör på.", people)).toBe("right")
  })

  it("has an answer go to whoever spoke last", () => {
    const talk = new Talk()
    talk.say("vivi", "Vem var det?", people)
    expect(talk.say("kullberg", "Inte jag!", people)).toBe("right")
    talk.answer()
    expect(talk.say("kullberg", "Jag då?", people)).toBe("left")
  })

  it("keeps to the same listener for as long as someone goes on", () => {
    const talk = new Talk()
    talk.say("vivi", "Vem var det?", people)
    talk.say("kullberg", "Inte jag!", people)
    expect(talk.say("kullberg", "Aldrig!", people)).toBe("right")
  })

  it("hears whom a line is said to", () => {
    const talk = new Talk()
    talk.say("agda", "Säg det.", people)
    expect(talk.say("vivi", "Nej, direktörn.", people)).toBe("right")
    expect(talk.say("vivi", "Tack, badmästarn.", people)).toBe("left")
  })

  it("goes by whom it is given before anything else", () => {
    const talk = new Talk()
    expect(talk.say("agda", "Fråga direktörn.", people, "keeper")).toBe("left")
    expect(talk.say("agda", "Tommy?", people, "tommy")).toBeNull()
  })

  it("forgets those who have left the room", () => {
    const talk = new Talk()
    talk.say("kallfors", "Jag går.", people)
    const left = people.map((each) =>
      each.id === "kallfors" ? { ...each, x: 300 } : each,
    )
    expect(talk.say("vivi", "Äntligen.", left)).toBe("left")
  })

  it("does not turn anyone for someone right in front of them", () => {
    const close = [
      { id: "keeper", x: 128 },
      { id: "kullberg", x: 128 },
    ] as const
    expect(new Talk().say("kullberg", "Va?", [...close])).toBeNull()
  })
})
