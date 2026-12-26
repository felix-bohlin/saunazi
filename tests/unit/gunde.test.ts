import { expect, test } from "vitest"
import type { Cue } from "../../src/acting.ts"
import { FLOOR_Y } from "../../src/layout.ts"
import { slip } from "../../src/moments.ts"
import type { LadlesScene } from "../../src/scene.ts"

const timed = (all: Cue[]) => {
  let at = 0
  return all.map((cue) => {
    const from = at
    at += cue.s
    return { ...cue, at: from }
  })
}

/** What each of them does, and when it begins. */
const attack = async () => {
  const cues: Record<"gunde" | "kallfors", Cue[]> = { gunde: [], kallfors: [] }
  const known = {
    anchor: () => ({ x: 262, y: 152 }),
    perform: async (_id: string, all: Cue[]) => void (cues.kallfors = all),
    performSwan: async (all: Cue[]) => void (cues.gunde = all),
    position: () => ({ x: 230, y: FLOOR_Y }),
  }
  await slip(known as unknown as LadlesScene, { x: 244, y: FLOOR_Y })
  return { gunde: timed(cues.gunde), kallfors: timed(cues.kallfors) }
}

const when = (cues: { at: number; pose?: string }[], pose: string) =>
  cues.find((cue) => cue.pose === pose)?.at

test("Kallfors yelps just as Gunde bites, and falls just as he lets go", async () => {
  const { gunde, kallfors } = await attack()
  expect(when(kallfors, "hit")).toBeCloseTo(when(gunde, "bite")!)
  expect(when(kallfors, "slip")).toBeCloseTo(when(gunde, "won")!)
})

test("Gunde ends up in the water again, and Kallfors where he freezes fast", async () => {
  const { gunde, kallfors } = await attack()
  expect(gunde.at(-1)?.pose).toBe("swim")
  expect(gunde.findLast(({ to }) => to)?.to).toEqual({ x: 262, y: 168 })
  expect(kallfors.findLast(({ to }) => to)?.to).toEqual({ x: 244, y: FLOOR_Y })
})
