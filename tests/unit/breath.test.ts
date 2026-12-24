import { describe, expect, it } from "vitest"
import { Breath } from "../../src/breath.ts"

type Rect = { h: number; w: number; x: number; y: number }

/** Stands in for the layer that the breath is drawn on. */
const drawn = (breath: Breath) => {
  const rects: Rect[] = []
  const layer = {
    clear: () => layer,
    fillRect: (x: number, y: number, w: number, h: number) => {
      rects.push({ h, w, x, y })
      return layer
    },
    fillStyle: () => layer,
  }
  breath.draw(layer as never)
  return rects
}

describe("breath", () => {
  it("drifts away from the face and thins out to nothing", () => {
    const breath = new Breath()
    breath.out({ x: 100, y: 50 }, 1)
    breath.out({ x: 100, y: 50 }, -1)
    breath.step(0.5)
    const xs = drawn(breath).map(({ x }) => x)
    expect(Math.max(...xs)).toBeGreaterThan(104)
    expect(Math.min(...xs)).toBeLessThan(96)
    breath.step(2)
    expect(breath.size).toBe(0)
  })

  it("is drawn in whole pixels", () => {
    const breath = new Breath()
    breath.out({ x: 10, y: 10 }, 1)
    for (let step = 0; step < 8; step++) {
      breath.step(0.13)
      for (const { x, y } of drawn(breath)) {
        expect(Number.isInteger(x)).toBe(true)
        expect(Number.isInteger(y)).toBe(true)
      }
    }
  })
})
