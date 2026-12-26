import { expect, test } from "vitest"
import { BAND, VOICES } from "../../src/audio/band.ts"
import { SPACES } from "../../src/audio/rooms.ts"
import { ROOM } from "../../src/audio/hall.ts"

/** How far back someone sits. */
const back = (voice: keyof typeof BAND) => BAND[voice].seat[1]

test("everyone in the band has a seat in the hall", () => {
  for (const voice of VOICES) {
    const [side, far] = BAND[voice].seat
    // Nobody is all the way out in one speaker, where a phone on its side
    // would lose them.
    expect(Math.abs(side), voice).toBeLessThanOrEqual(0.5)
    expect(far, voice).toBeGreaterThan(0)
    expect(far, voice).toBeLessThanOrEqual(1)
  }
})

test("the piano and the bass sit in front, and the long notes at the back", () => {
  for (const front of ["piano", "bass"] as const)
    for (const behind of ["strings", "bowed", "glass"] as const)
      expect(back(front)).toBeLessThan(back(behind))
})

test("they sit on both sides of the middle", () => {
  const sides = VOICES.map((voice) => BAND[voice].seat[0])
  expect(sides.filter((side) => side < 0).length).toBeGreaterThan(5)
  expect(sides.filter((side) => side > 0).length).toBeGreaterThan(5)
})

test("the hall is larger than anywhere in the story", () => {
  for (const space of Object.values(SPACES))
    expect(ROOM.long).toBeGreaterThan(space.long)
})
