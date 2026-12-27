import { describe, expect, it } from "vitest"
import { propFrames } from "../../scripts/art/props.ts"
import {
  Ambient,
  roofAt,
  VISITORS,
  type View,
  type Visitor,
} from "../../src/ambient.ts"
import { drownedAt } from "../../src/drowned.ts"
import { shine, stars } from "../../src/stars.ts"

const frames = new Set(propFrames().map(({ name }) => name))

const numbers = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

const VIEWS: Record<string, View> = {
  deck: { left: 165, right: 315 },
  hut: { left: 234, right: 384 },
  sauna: { left: 41, right: 191 },
  wide: { left: 0, right: 384 },
}
/** The same, with Tommy in reach and then under the ice. */
const WITH_TOMMY: View[] = ["22:10", "02:00"].flatMap((hour) =>
  Object.values(VIEWS).map((view) => ({ ...view, tommy: drownedAt(hour) })),
)
const everyone = Object.keys(VISITORS) as Visitor[]

describe("ambient", () => {
  it.each(everyone)("%s only uses pictures that there are", (who) => {
    // Gathered first, since a check of every picture as it goes takes seconds.
    const seen = new Set<string>()
    let lost = 0
    let came = 0
    for (const view of [...Object.values(VIEWS), ...WITH_TOMMY])
      for (let seed = 1; seed < 12; seed++) {
        const visit = VISITORS[who](view, numbers(seed))
        if (!visit) continue
        came++
        for (let t = 0; t < visit.s; t += 0.05) {
          for (const { frame, x, y } of visit.draw(t)) {
            seen.add(frame)
            if (!Number.isFinite(x + y)) lost++
          }
          const swan = visit.swan?.(t)
          if (swan) seen.add(swan)
        }
      }
    expect([...seen].filter((frame) => !frames.has(frame))).toEqual([])
    expect(lost).toBe(0)
    expect(came).toBeGreaterThan(0)
  })

  it("never jumps, but moves a little at a time", () => {
    for (const who of ["cat", "duck", "fish", "fox", "hawk"] as const)
      for (const view of [...Object.values(VIEWS), ...WITH_TOMMY])
        for (let seed = 1; seed < 12; seed++) {
          const visit = VISITORS[who](view, numbers(seed))
          if (!visit) continue
          let before = visit.draw(0)[0]
          for (let t = 0.02; t < visit.s; t += 0.02) {
            const now = visit.draw(t)[0]!
            const far = Math.hypot(now.x - before!.x, now.y - before!.y)
            expect(far, `${who} at ${t.toFixed(2)}`).toBeLessThan(6)
            before = now
          }
        }
  })

  it("pulls at Tommy, and always lets go of him", () => {
    const view = { ...VIEWS["deck"]!, tommy: drownedAt("22:10") }
    for (const who of ["fox", "hawk"] as const)
      for (let seed = 1; seed < 12; seed++) {
        const { s, tug } = VISITORS[who](view, numbers(seed))!
        const pulled = Array.from({ length: 200 }, (_, step) => {
          const { x, y } = tug!((step / 200) * s)
          return Math.hypot(x, y)
        })
        expect(Math.max(...pulled)).toBeGreaterThan(2)
        expect(Math.max(...pulled)).toBeLessThan(8)
        expect(pulled[0]).toBe(0)
        expect(Math.hypot(tug!(s).x, tug!(s).y)).toBe(0)
      }
  })

  it("has nothing for the hawk when Tommy is not in reach", () => {
    const view = VIEWS["deck"]!
    expect(VISITORS.hawk(view, numbers(1))).toBeNull()
    const under = { ...view, tommy: drownedAt("02:00") }
    expect(VISITORS.hawk(under, numbers(1))).toBeNull()
  })

  it("lands the duck on the roof, and has it leave the view", () => {
    const visit = VISITORS.duck(VIEWS["sauna"]!, numbers(3))!
    const [there] = visit.draw(6)
    expect(there!.y).toBe(roofAt(there!.x) + 1)
    const [gone] = visit.draw(visit.s)
    expect(Math.abs(gone!.x - there!.x)).toBeGreaterThan(150)
  })

  it("lets one come at a time, with quiet in between", () => {
    const ambient = new Ambient(numbers(5))
    let quiet = 0
    let visits = 0
    let was = false
    for (let t = 0; t < 600; t += 0.05) {
      ambient.step(0.05, VIEWS["sauna"]!)
      if (!ambient.busy) quiet += 0.05
      if (ambient.busy && !was) visits++
      was = ambient.busy
    }
    expect(visits).toBeGreaterThan(12)
    expect(quiet).toBeGreaterThan(300)
  })

  it("is empty at once when it gets dark", () => {
    const ambient = new Ambient(numbers(5))
    ambient.invite("duck", VIEWS["sauna"]!)
    expect(ambient.sprites).toHaveLength(1)
    ambient.clear()
    expect(ambient.sprites).toHaveLength(0)
  })
})

describe("stars", () => {
  it("twinkle, but never go out", () => {
    for (const star of stars()) {
      const seen = Array.from({ length: 400 }, (_, step) =>
        shine(star, step / 10),
      )
      expect(Math.min(...seen)).toBeGreaterThan(star.alpha * 0.5)
      expect(Math.max(...seen)).toBeLessThanOrEqual(1)
    }
  })
})
