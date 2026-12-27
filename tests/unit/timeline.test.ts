import { describe, expect, it } from "vitest"
import type { EntryId } from "../../src/notebook.ts"
import { moments, Timeline } from "../../src/timeline.ts"

const HEARD: EntryId[] = ["bun", "d2131", "d2132", "d2136", "d2140", "d2142"]

describe("Timeline", () => {
  it("only asks about what was heard, and what can be known by now", () => {
    const timeline = new Timeline(moments(HEARD, 1), 1)
    expect(timeline.open.map(({ id }) => id)).toEqual([
      "d2131",
      "d2132",
      "d2136",
    ])
  })

  it("keeps who is right, and asks again about the rest", () => {
    const timeline = new Timeline(moments(HEARD, 1), 1)
    expect(timeline.place(["pertti", "agda", "vivi"])).toBe(1)
    expect(timeline.open.map(({ id }) => id)).toEqual(["d2132"])
    expect(timeline.place(["kullberg"])).toBe(0)
    expect(timeline.open).toEqual([])
  })

  it("asks only about Agda once she is found out", () => {
    const heard: EntryId[] = [...HEARD, "d2138", "d2141"]
    const timeline = new Timeline(moments(heard, 2), 2)
    expect(timeline.placed.get("d2131")).toBe("pertti")
    expect(timeline.open.map(({ id }) => id)).toEqual(["d2138", "d2141"])
    expect(timeline.place(["agda", "agda"])).toBe(0)
  })

  it("has the parts before it in place in the last, and ends with the keeper", () => {
    const timeline = new Timeline(moments(HEARD, 3), 3)
    expect(timeline.placed.get("d2131")).toBe("pertti")
    expect(timeline.open.map(({ who }) => who)).toEqual([
      "tommy",
      "kallfors",
      "keeper",
    ])
  })

  it("gives one away at a time to those who think it over", () => {
    const timeline = new Timeline(moments(HEARD, 1), 1)
    timeline.think()
    expect(timeline.placed.get("d2131")).toBe("pertti")
    expect(timeline.open).toHaveLength(2)
  })

  it("gives one away to those who are often wrong, sooner if it is easy", () => {
    const left = ([1, 2, 3] as const).map((level) => {
      const timeline = new Timeline(moments(HEARD, 1), 1)
      return Array.from({ length: 3 }, () => {
        timeline.forgive(level)
        return timeline.open.length
      })
    })
    expect(left).toEqual([
      [2, 1, 0],
      [3, 2, 1],
      [3, 3, 3],
    ])
  })

  it("takes either of two who walked together", () => {
    for (const who of ["kallfors", "tommy"] as const) {
      const timeline = new Timeline(moments(["d2134"], 3), 3)
      expect(timeline.place([who, "keeper"])).toBe(0)
      expect(timeline.placed.get("d2134")).toBe(who)
    }
  })
})
