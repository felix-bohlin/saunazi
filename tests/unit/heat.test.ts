import { describe, expect, it } from "vitest"
import { Heat } from "../../src/heat.ts"

const SOFT = 1
const HARD = 2

describe("Heat", () => {
  it("shows who is lying after two small throws or one big", () => {
    const small = new Heat()
    expect(small.throw(SOFT)).toBe(false)
    expect(small.tells).toBe(false)
    small.throw(SOFT)
    expect(small.tells).toBe(true)

    const big = new Heat()
    expect(big.throw(HARD)).toBe(false)
    expect(big.tells).toBe(true)
  })

  it("drives everyone out when there is too much, and starts over", () => {
    const heat = new Heat()
    heat.throw(HARD)
    expect(heat.throw(SOFT)).toBe(true)
    expect(heat).toMatchObject({ level: 1, tells: false })
  })

  it("cools, after which a big throw is too much", () => {
    const heat = new Heat()
    heat.throw(HARD)
    heat.cool()
    expect(heat.tells).toBe(false)
    expect(heat.throw(HARD)).toBe(true)
  })
})
