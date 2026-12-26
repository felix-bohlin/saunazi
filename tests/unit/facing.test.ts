import { describe, expect, it } from "vitest"
import { Talk, type Listener, type Standing } from "../../src/facing.ts"

/** The sauna at eleven: the keeper by the stove, Kallfors by the door. */
const inside = [
  { id: "keeper", x: 84 },
  { id: "agda", x: 100 },
  { id: "kullberg", x: 128 },
  { id: "vivi", x: 148 },
  { id: "kallfors", x: 176 },
] as const

const people = [...inside]

/** Which way whoever speaks turns. */
const way = (
  talk: Talk,
  who: Standing["id"],
  text: string,
  on: Standing[],
  to?: Listener,
) => talk.say(who, text, on, to).find(({ id }) => id === who)?.way

describe("Talk", () => {
  it("has whoever speaks to all of them look where most of them are", () => {
    expect(way(new Talk(), "kallfors", "Mina herrar.", people)).toBe("left")
    expect(way(new Talk(), "agda", "Hör på.", people)).toBe("right")
  })

  it("has an answer go to whoever spoke last", () => {
    const talk = new Talk()
    talk.say("vivi", "Vem var det?", people)
    expect(way(talk, "kullberg", "Inte jag!", people)).toBe("right")
    talk.answer()
    expect(way(talk, "kullberg", "Jag då?", people)).toBe("left")
  })

  it("keeps to the same listener for as long as someone goes on", () => {
    const talk = new Talk()
    talk.say("vivi", "Vem var det?", people)
    talk.say("kullberg", "Inte jag!", people)
    expect(way(talk, "kullberg", "Aldrig!", people)).toBe("right")
  })

  it("hears whom a line is said to", () => {
    const talk = new Talk()
    talk.say("agda", "Säg det.", people)
    expect(way(talk, "vivi", "Nej, direktörn.", people)).toBe("right")
    expect(way(talk, "vivi", "Tack, badmästarn.", people)).toBe("left")
  })

  it("goes by whom it is given before anything else", () => {
    const talk = new Talk()
    expect(way(talk, "agda", "Fråga direktörn.", people, "keeper")).toBe("left")
    expect(way(talk, "agda", "Tommy?", people, "tommy")).toBeUndefined()
  })

  it("forgets those who have left the room", () => {
    const talk = new Talk()
    talk.say("kallfors", "Jag går.", people)
    const left = people.map((each) =>
      each.id === "kallfors" ? { ...each, x: 300 } : each,
    )
    expect(way(talk, "vivi", "Äntligen.", left)).toBe("left")
  })

  it("does not turn anyone for someone right in front of them", () => {
    const close = [
      { id: "keeper", x: 128 },
      { id: "kullberg", x: 128 },
    ] as const
    expect(way(new Talk(), "kullberg", "Va?", [...close])).toBeUndefined()
  })

  it("turns the keeper to whoever speaks to them, but nobody else", () => {
    const between = [
      { id: "elseMarie", x: 198 },
      { id: "keeper", x: 222 },
      { id: "kullberg", x: 239 },
    ] satisfies Standing[]
    const talk = new Talk()
    expect(talk.say("kullberg", "Tyska?", between, "keeper")).toEqual([
      { id: "kullberg", way: "left" },
      { id: "keeper", way: "right" },
    ])
    expect(talk.say("elseMarie", "Ja.", between, "kullberg")).toEqual([
      { id: "elseMarie", way: "right" },
    ])
  })
})
