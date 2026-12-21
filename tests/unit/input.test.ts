import { describe, expect, it } from "vitest"
import { nightById } from "../../shared/nights.ts"
import { pick, ZONES } from "../../src/game/input.ts"
import { FLOOR_Y, PLUNGE_X, STOVE_X, WOODPILE_X } from "../../src/sim/layout.ts"
import { createNight } from "../../src/sim/night.ts"
import { spawnNazi } from "../../src/sim/nazis.ts"
import { POLE_X } from "../../src/sim/traditions.ts"

const night = (id: number) => {
  const def = nightById(id)
  if (!def) throw new Error("missing night")
  return createNight(def, 1)
}

describe("pick", () => {
  it("keeps every tap zone at least 24 game pixels each way", () => {
    for (const zone of ZONES) {
      expect(zone.right - zone.left).toBeGreaterThanOrEqual(24)
      expect(zone.bottom - zone.top).toBeGreaterThanOrEqual(24)
    }
  })

  it("maps scenery taps to commands", () => {
    const s = night(1)
    expect(pick(s, STOVE_X, 130)).toEqual({ type: "stove" })
    expect(pick(s, WOODPILE_X, 140)).toEqual({ type: "woodpile" })
    expect(pick(s, PLUNGE_X, 170)).toEqual({ type: "plunge" })
    expect(pick(s, 320, 140)).toEqual({ type: "bench" })
    expect(pick(s, 130, 30)).toBeNull()
  })

  it("taps the maypole only at midsummer", () => {
    expect(pick(night(12), POLE_X, FLOOR_Y - 30)).toEqual({ type: "pole" })
    expect(pick(night(11), POLE_X, FLOOR_Y - 30)).toBeNull()
    expect(pick(night(12), PLUNGE_X, 170)).toEqual({ type: "plunge" })
  })

  it("prefers a winding-up nazi over the scenery behind him", () => {
    const s = night(4)
    const nazi = spawnNazi(s, "soldier", "dinghy", 0)
    nazi.state = "windup"
    nazi.x = WOODPILE_X + 4
    expect(pick(s, WOODPILE_X, FLOOR_Y - 10)).toEqual({
      naziId: nazi.id,
      type: "intervene",
    })
    expect(pick(s, WOODPILE_X + 4, FLOOR_Y - 30)).toEqual({
      naziId: nazi.id,
      type: "intervene",
    })
    nazi.state = "idle"
    expect(pick(s, WOODPILE_X, FLOOR_Y - 10)).toEqual({ type: "woodpile" })
  })

  it("lets objects be removed by tapping them", () => {
    const s = night(9)
    s.objects.push({ id: 99, kind: "gramophone", x: 230 })
    expect(pick(s, 232, FLOOR_Y - 4)).toEqual({
      objectId: 99,
      type: "removeObject",
    })
  })
})
