import { describe, expect, test } from "vitest"
import { SFX, type SfxName } from "../../src/audio/sfx.ts"
import type { NoiseOptions, Synth, ToneOptions } from "../../src/audio/synth.ts"

/** How long a sound lasts with so much to it, without anything being heard. */
const lengthOf = (name: SfxName, amount: number) => {
  const parts: (NoiseOptions | ToneOptions)[] = []
  const synth = {
    noise: (noise: NoiseOptions) => parts.push(noise),
    tone: (tone: ToneOptions) => parts.push(tone),
  } as unknown as Synth
  SFX[name](synth, 0, amount, 0)
  return Math.max(
    ...parts
      // The small chime after the water is not what tells how long it was.
      .filter(({ gain }) => gain > 0.06)
      .map(({ at, duration, release = 0.05 }) => at + duration + release),
  )
}

/** As the story makes them: so much of it, and so long until the next. */
const LONG = { amount: 1, wait: 0.7 }
const SHORT = { amount: 0.4, wait: 0.32 }

describe.each(["rap", "schhh"] as const)(
  "what is said in long and short with a %s",
  (name) => {
    test("lasts well over twice as long when it is long", () => {
      expect(lengthOf(name, LONG.amount)).toBeGreaterThan(
        lengthOf(name, SHORT.amount) * 2.5,
      )
    })

    test.each([LONG, SHORT])(
      "is over before the next one, at $amount",
      ({ amount, wait }) => {
        expect(lengthOf(name, amount)).toBeLessThan(wait - 0.05)
      },
    )
  },
)
