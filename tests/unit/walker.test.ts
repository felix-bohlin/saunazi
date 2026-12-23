import { describe, expect, it } from "vitest"
import { FLOOR_Y } from "../../src/layout.ts"
import { nearestFree, Walker } from "../../src/walker.ts"

const floor = (x: number) => ({ x, y: FLOOR_Y })

const run = (walker: Walker, seconds: number) => {
  for (let steps = Math.round(seconds / 0.05); steps > 0; steps--)
    walker.step(0.05)
}

/** Says whether the walk has ended, once everything waiting for it has run. */
const watch = (walk: Promise<void>) => {
  let ended = false
  void walk.then(() => {
    ended = true
  })
  return async () => {
    await Promise.resolve()
    return ended
  }
}

describe("Walker", () => {
  it("ends a walk on arrival, facing the way it was told to", async () => {
    const walker = new Walker(floor(100))
    const ended = watch(walker.walk(floor(146), true))
    run(walker, 0.5)
    expect(await ended()).toBe(false)
    expect(walker).toMatchObject({ flip: false, walking: true })
    run(walker, 1)
    expect(await ended()).toBe(true)
    expect(walker).toMatchObject({ flip: true, walking: false, x: 146 })
  })

  it("steps down from one seat and up to another", () => {
    const walker = new Walker({ x: 100, y: 126 })
    void walker.walk({ x: 120, y: 136 })
    const heights = new Set<number>()
    while (walker.walking) {
      walker.step(0.05)
      if (walker.x > 100 && walker.x < 120) heights.add(walker.y)
    }
    expect(walker).toMatchObject({ x: 120, y: 136 })
    expect(Math.max(...heights)).toBe(FLOOR_Y)
  })

  it.each([
    ["taken off the set", (walker: Walker) => walker.stop(), 123],
    ["put elsewhere", (walker: Walker) => walker.place(floor(200)), 200],
    ["sent elsewhere", (walker: Walker) => void walker.walk(floor(0)), 123],
  ])("ends a walk when the walker is %s", async (_, interrupt, x) => {
    const walker = new Walker(floor(100))
    const ended = watch(walker.walk(floor(300), true))
    run(walker, 0.5)
    interrupt(walker)
    expect(await ended()).toBe(true)
    expect(walker.flip).toBe(false)
    expect(walker.x).toBeCloseTo(x)
  })
})

describe("nearestFree", () => {
  it("stays put when there is room", () => {
    expect(nearestFree(100, [{ room: 14, x: 120 }])).toBe(100)
  })

  it("steps aside so as not to hide anyone", () => {
    expect(nearestFree(128, [{ room: 14, x: 128 }])).toBe(142)
    expect(
      nearestFree(
        176,
        [
          { room: 14, x: 176 },
          { room: 8, x: 164 },
        ],
        (x) => x < 186,
      ),
    ).toBe(156)
  })

  it("gives up in a crowd", () => {
    const crowd = Array.from({ length: 12 }, (_, i) => ({
      room: 14,
      x: i * 10,
    }))
    expect(nearestFree(50, crowd)).toBe(50)
  })
})
