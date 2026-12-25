import { describe, expect, it } from "vitest"
import { bridgeAt } from "../../src/bridge.ts"
import { snowCaps, underRoof, weatherAt } from "../../src/weather.ts"

describe("the weather of the night", () => {
  it("goes from dusk to snow to the first light", () => {
    expect(weatherAt("16:00").dusk).toBe(1)
    expect(weatherAt("00:30")).toMatchObject({ dusk: 0, light: 0, snow: 1 })
    expect(weatherAt("06:30")).toMatchObject({ light: 1, snow: 0 })
  })

  it("is clear when they speak of the stars", () => {
    for (const time of ["21:30", "21:40", "03:00", "03:30"])
      expect(weatherAt(time)).toMatchObject({ dusk: 0, light: 0, snow: 0 })
  })

  it("never takes any of the snow away before morning", () => {
    let lying = 0
    for (let minute = 16 * 60; minute < 31 * 60; minute += 10) {
      const time = `${String(Math.floor(minute / 60) % 24).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`
      const now = weatherAt(time)
      expect(now.lying, time).toBeGreaterThanOrEqual(lying)
      for (const part of Object.values(now)) {
        expect(part, time).toBeGreaterThanOrEqual(0)
        expect(part, time).toBeLessThanOrEqual(1)
      }
      lying = now.lying
    }
    // By then the steamer is on her way as well.
    expect(bridgeAt("06:30")).toBe("closed")
  })

  it("does not snow indoors, nor hang ice in front of the sign or the switch", () => {
    expect(underRoof(113, 120)).toBe(true)
    expect(underRoof(250, 120)).toBe(false)
    expect(snowCaps(0)).toEqual([])
    const icicles = snowCaps(1).filter(
      ({ x, y }) => y > 58 && x > 97 && x < 131,
    )
    expect(icicles.every(({ y }) => y < 64)).toBe(true)
    const overSwitch = snowCaps(1).filter(
      ({ h, x, y }) => x >= 219 && x < 225 && y + h > 121,
    )
    expect(overSwitch).toEqual([])
  })
})
