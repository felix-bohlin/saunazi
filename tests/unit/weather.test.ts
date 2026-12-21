import { describe, expect, it } from "vitest"
import { BLEND_SECONDS, forecast, weatherAt } from "../../src/sim/weather.ts"

describe("weather", () => {
  it("is the same for the same seed", () => {
    expect(forecast("autumn", 42)).toEqual(forecast("autumn", 42))
    expect(forecast("autumn", 42)).not.toEqual(forecast("autumn", 43))
  })

  it("never snows at midsummer or in spring", () => {
    for (let seed = 0; seed < 40; seed++)
      for (const season of ["midsummer", "spring"] as const)
        expect(forecast(season, seed).some((s) => s.kind === "snow")).toBe(
          false,
        )
  })

  it("changes weather during a shift", () => {
    const segments = forecast("winter", 7)
    expect(
      segments.filter((segment) => segment.from < 300).length,
    ).toBeGreaterThan(1)
    for (let index = 1; index < segments.length; index++)
      expect(segments[index]?.kind).not.toBe(segments[index - 1]?.kind)
  })

  it("blends smoothly between spells", () => {
    const segments = forecast("autumn", 3)
    const change = segments[1]?.from ?? 0
    for (let t = change - 1; t < change + BLEND_SECONDS + 1; t += 0.1) {
      const a = weatherAt(segments, t)
      const b = weatherAt(segments, t + 0.1)
      expect(Math.abs(a.cloud - b.cloud)).toBeLessThan(0.05)
      expect(Math.abs(a.rain - b.rain)).toBeLessThan(0.05)
    }
  })
})
