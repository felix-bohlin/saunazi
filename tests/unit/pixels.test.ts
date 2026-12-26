import { expect, test } from "vitest"
import { pixelsFor } from "../../src/pixels.ts"

const SCREENS = [
  { column: 320, density: 2, height: 568 },
  { column: 360, density: 3, height: 740 },
  { column: 390, density: 3, height: 844 },
  { column: 430, density: 3, height: 932 },
  { column: 555, density: 3, height: 390 },
  { column: 555, density: 2, height: 1180 },
  { column: 555, density: 1, height: 720 },
]

test("the art is in whole pixels, and the benches fit across", () => {
  for (const { column, density, height } of SCREENS) {
    const { dots, zoom } = pixelsFor(column, height, density)
    expect(Number.isInteger(dots) && Number.isInteger(zoom)).toBe(true)
    expect(zoom).toBeGreaterThanOrEqual(3)
    expect(zoom).toBeLessThanOrEqual(7)
    const size = (dots * zoom) / density
    expect(column / size).toBeGreaterThanOrEqual(126)
    expect(height / size).toBeGreaterThanOrEqual(96)
  }
})

test("a size that would take too fine a canvas gives way to a smaller one", () => {
  expect(pixelsFor(126 * 11, 2000, 1)).toEqual({ dots: 2, zoom: 5 })
})

test("a tiny window still gets a picture", () => {
  expect(pixelsFor(100, 60, 1)).toEqual({ dots: 1, zoom: 1 })
})
