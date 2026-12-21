import { describe, expect, it } from "vitest"
import { NIGHTS } from "../../shared/nights.ts"
import { DT } from "../../src/sim/layout.ts"
import {
  addLog,
  createSauna,
  felt,
  firePower,
  throwWater,
  updateSauna,
} from "../../src/sim/sauna.ts"

const night = NIGHTS[0]!

const run = (sauna: ReturnType<typeof createSauna>, secondsToRun: number) => {
  for (let tick = 0; tick < secondsToRun / DT; tick++) updateSauna(sauna, night)
}

describe("sauna", () => {
  it("cools down when nobody feeds the stove", () => {
    const sauna = createSauna()
    const start = sauna.air
    run(sauna, 120)
    expect(firePower(sauna)).toBe(0)
    expect(sauna.air).toBeLessThan(start - 10)
  })

  it("heats up with more logs", () => {
    const fed = createSauna()
    const starved = createSauna()
    for (let index = 0; index < 3; index++) addLog(fed)
    run(fed, 30)
    run(starved, 30)
    expect(fed.stones).toBeGreaterThan(starved.stones)
    expect(fed.air).toBeGreaterThan(starved.air)
  })

  it("makes more steam on hotter stones", () => {
    const hot = createSauna()
    const cold = createSauna()
    hot.stones = 320
    cold.stones = 120
    expect(throwWater(hot)).toBeGreaterThan(throwWater(cold))
  })

  it("lets the steam fade", () => {
    const sauna = createSauna()
    throwWater(sauna)
    const steam = sauna.steam
    run(sauna, 10)
    expect(sauna.steam).toBeLessThan(steam / 2)
  })

  it("feels hotter on the upper bench and in steam", () => {
    const sauna = createSauna()
    const lower = felt(sauna, 0)
    expect(felt(sauna, 1)).toBeGreaterThan(lower)
    throwWater(sauna)
    expect(felt(sauna, 0)).toBeGreaterThan(lower)
  })
})
