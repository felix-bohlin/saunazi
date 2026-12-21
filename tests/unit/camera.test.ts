import { describe, expect, it } from "vitest"
import { nightById } from "../../shared/nights.ts"
import {
  focusX,
  MIN_VIEW,
  scrollFor,
  scrollTop,
  settle,
  viewWidth,
  visible,
} from "../../src/game/camera.ts"
import {
  DOOR_X,
  HEIGHT,
  PLUNGE_X,
  STOVE_X,
  WIDTH,
} from "../../src/sim/layout.ts"
import { createNight } from "../../src/sim/night.ts"
import { spawnNazi } from "../../src/sim/nazis.ts"

const night = (id: number) => {
  const def = nightById(id)
  if (!def) throw new Error("missing night")
  return createNight(def, 1)
}

describe("portrait camera", () => {
  it("sizes the view to the screen, within limits", () => {
    expect(viewWidth(390, 400, 184)).toBe(179)
    expect(viewWidth(390, 1200, 184)).toBe(MIN_VIEW)
    expect(viewWidth(1600, 400)).toBe(WIDTH)
    expect(scrollTop(184)).toBeGreaterThan(0)
    expect(scrollTop(HEIGHT)).toBe(0)
  })

  it("never scrolls outside the world", () => {
    expect(scrollFor(0, 180)).toBe(0)
    expect(scrollFor(WIDTH, 180)).toBe(WIDTH - 180)
    expect(scrollFor(200, WIDTH)).toBe(0)
  })

  it("frames the area the host is in or walking to", () => {
    const s = night(4)
    s.host.x = STOVE_X
    s.host.state = "idle"
    const inside = focusX(s)
    expect(inside).toBeLessThan(DOOR_X)
    s.host.state = "walk"
    s.host.targetX = PLUNGE_X
    expect(focusX(s)).toBeGreaterThan(DOOR_X)
    const view = 180
    const scroll = scrollFor(inside, view)
    expect(visible(STOVE_X, scroll, view)).toBe(true)
    expect(visible(DOOR_X - 10, scroll, view)).toBe(true)
  })

  it("pans to a vibe-killer winding up elsewhere", () => {
    const s = night(4)
    s.host.x = STOVE_X
    s.host.state = "idle"
    const nazi = spawnNazi(s, "soldier", "dinghy", 0)
    nazi.state = "windup"
    nazi.x = PLUNGE_X
    const scroll = scrollFor(focusX(s), 180)
    expect(visible(PLUNGE_X, scroll, 180)).toBe(true)
  })

  it("settles smoothly and then exactly", () => {
    const halfway = settle(0, 100, 0.1)
    expect(halfway).toBeGreaterThan(0)
    expect(halfway).toBeLessThan(100)
    expect(settle(99.8, 100, 0.1)).toBe(100)
  })
})
