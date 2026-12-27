import { describe, expect, it } from "vitest"
import { costs, LEVELS } from "../../src/level.ts"

describe("what a wrong guess costs", () => {
  it("is nothing, nothing the first time, or something every time", () => {
    const first = LEVELS.map((level) => costs(level, 1))
    const second = LEVELS.map((level) => costs(level, 2))
    expect(first).toEqual([false, false, true])
    expect(second).toEqual([false, true, true])
  })
})
