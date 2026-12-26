import { describe, expect, test } from "vitest"
import { SFX } from "../../src/audio/sfx.ts"
import type { NoiseOptions, Synth } from "../../src/audio/synth.ts"

/** The hiss of water on the stones, without anything being heard. */
const hissOf = (amount: number) => {
  const hisses: NoiseOptions[] = []
  const synth = {
    noise: (noise: NoiseOptions) => hisses.push(noise),
    tone: () => {},
  } as unknown as Synth
  SFX.schhh(synth, 0, amount, 0)
  const [hiss] = hisses
  return (hiss?.duration ?? 0) + (hiss?.release ?? 0)
}

/** As the story throws them: so much water, and so long until the next. */
const LONG = { amount: 1, wait: 0.7 }
const SHORT = { amount: 0.4, wait: 0.32 }

describe("water on the stones", () => {
  test("hisses about three times as long for a long throw as for a short", () => {
    expect(hissOf(LONG.amount)).toBeGreaterThan(hissOf(SHORT.amount) * 2.5)
  })

  test.each([LONG, SHORT])(
    "is over before the next throw, with $amount of the ladle",
    ({ amount, wait }) => {
      expect(hissOf(amount)).toBeLessThan(wait - 0.05)
    },
  )
})
