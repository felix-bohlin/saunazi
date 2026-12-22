import { describe, expect, it } from "vitest"
import { ENDLESS, NIGHTS, nightById } from "../../shared/nights.ts"
import {
  clockHour,
  daylight,
  ENDLESS_DAY_SECONDS,
  formatClock,
} from "../../src/sim/daylight.ts"

const night = (id: number) => {
  const def = nightById(id)
  if (!def) throw new Error(`no night ${id}`)
  return def
}

describe("clockHour", () => {
  it("runs from opening to closing over a shift", () => {
    const def = night(4)
    expect(clockHour(def, 0)).toBe(def.hours[0])
    expect(clockHour(def, def.duration)).toBeCloseTo(def.hours[1] % 24)
  })

  it("wraps past midnight", () => {
    const def = night(12)
    expect(clockHour(def, def.duration)).toBeCloseTo(4)
  })

  it("loops a whole day in the endless shift", () => {
    expect(clockHour(ENDLESS, ENDLESS_DAY_SECONDS)).toBeCloseTo(
      ENDLESS.hours[0],
    )
  })
})

describe("daylight", () => {
  it("is bright at noon and dark at midnight in spring", () => {
    expect(daylight("spring", 13).elevation).toBeGreaterThan(0.6)
    expect(daylight("spring", 1).elevation).toBeLessThan(-0.5)
  })

  it("is dark by 16:00 in winter", () => {
    expect(daylight("winter", 16.5).elevation).toBeLessThan(-0.1)
    expect(daylight("winter", 16.5).sun).toBeNull()
  })

  it("never gets fully dark at midsummer", () => {
    for (let hour = 0; hour < 24; hour += 0.25)
      expect(daylight("midsummer", hour).elevation).toBeGreaterThan(-0.35)
  })

  it("rises and sets continuously", () => {
    for (const season of [
      "autumn",
      "lucia",
      "midsummer",
      "spring",
      "winter",
    ] as const)
      for (let hour = 0; hour < 24; hour += 0.05) {
        const step = Math.abs(
          daylight(season, hour + 0.05).elevation -
            daylight(season, hour).elevation,
        )
        expect(step).toBeLessThan(0.05)
      }
  })

  it("plays most shifts partly in daylight", () => {
    const sunny = NIGHTS.filter((def) =>
      Array.from({ length: 9 }, (_, index) =>
        daylight(def.season, clockHour(def, (def.duration * index) / 8)),
      ).some((light) => light.elevation > 0.1),
    )
    expect(sunny.length).toBeGreaterThanOrEqual(NIGHTS.length - 2)
  })
})

describe("formatClock", () => {
  it("rounds down to ten minutes", () => {
    expect(formatClock(7.99)).toBe("07:50")
    expect(formatClock(24.5)).toBe("00:30")
  })
})
