import { describe, expect, it } from "vitest"
import { daysLine, daysOf } from "../../src/days.ts"

describe("the days of an ending", () => {
  it("goes from the murder to a week later, by way of what is shown", () => {
    expect(daysOf(["after", "after"])).toEqual(["murder", "after", "week"])
    expect(daysOf(["monday", "after"])).toEqual([
      "murder",
      "after",
      "monday",
      "week",
    ])
  })

  it("lights up where the story is now", () => {
    const states = [
      ...daysLine(["murder", "after", "week"], "after").matchAll(
        /data-day="(\w+)"/g,
      ),
    ].map(([, state]) => state)
    expect(states).toEqual(["past", "now", "ahead"])
  })
})
