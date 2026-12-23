import { describe, expect, it } from "vitest"
import { FLOOR_Y } from "../../src/layout.ts"
import { nearestFree, stepAll, Walker } from "../../src/walker.ts"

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

/** Walks until all have arrived, and reports each step along the way. */
const stroll = (walkers: Walker[], onStep: () => void) => {
  for (let steps = 0; walkers.some(({ walking }) => walking); steps++) {
    expect(steps).toBeLessThan(400)
    stepAll(walkers, 0.05)
    onStep()
  }
}

describe("stepAll", () => {
  it("keeps a distance between two who go the same way", () => {
    const [first, second] = [new Walker(floor(100)), new Walker(floor(100))]
    void first.walk(floor(200))
    void second.walk(floor(180))
    const gaps: number[] = []
    stroll([first, second], () => {
      if (second.x > 100) gaps.push(first.x - second.x)
    })
    expect(Math.min(...gaps)).toBeGreaterThan(14)
    expect([first.x, second.x]).toEqual([200, 180])
  })

  it("steps aside to pass someone who stands still, and back again", () => {
    const [walker, other] = [new Walker(floor(100)), new Walker(floor(150))]
    void walker.walk(floor(220))
    let passing = 0
    stroll([walker, other], () => {
      if (Math.abs(walker.x - other.x) < 10) passing = walker.aside
    })
    expect(passing).toBe(1)
    expect([walker.aside, other.aside]).toEqual([0, 0])
  })

  it("lets only one of two who meet step aside", () => {
    const [left, right] = [new Walker(floor(100)), new Walker(floor(200))]
    void left.walk(floor(200))
    void right.walk(floor(100))
    let passing: number[] = []
    stroll([left, right], () => {
      if (Math.abs(left.x - right.x) < 5) passing = [left.aside, right.aside]
    })
    expect(passing).toEqual([1, 0])
  })

  it("waits for someone to come by before going around another", () => {
    const [first, other] = [new Walker(floor(100)), new Walker(floor(150))]
    const second = new Walker(floor(205))
    void first.walk(floor(220))
    void second.walk(floor(80))
    stroll([first, other, second], () => {
      if (Math.abs(first.x - second.x) < 10)
        expect(Math.abs(first.aside - second.aside)).toBe(1)
    })
    expect([first.x, second.x]).toEqual([220, 80])
  })

  it("lets nobody get stuck in a crowd", () => {
    const crowd = [100, 105, 110, 150, 160, 200, 205].map(
      (x) => new Walker(floor(x)),
    )
    for (const [index, walker] of crowd.entries())
      if (index % 3) void walker.walk(floor(index % 2 ? 90 : 230))
    stroll(crowd, () => {})
    expect(crowd.every(({ walking }) => !walking)).toBe(true)
  })

  it("does not step aside for someone they are on their way to", () => {
    const [walker, other] = [new Walker(floor(100)), new Walker(floor(150))]
    void walker.walk(floor(136))
    stroll([walker, other], () => expect(walker.aside).toBe(0))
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
