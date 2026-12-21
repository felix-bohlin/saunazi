import { describe, expect, it } from "vitest"
import { MIN_TELL_SECONDS, naziCount, NIGHTS } from "../../shared/nights.ts"
import { maxScore } from "../../shared/score.ts"
import { GOOD_BOT, playNight } from "../../src/sim/bot.ts"
import { starsFor } from "../../src/sim/night.ts"

const pairs = NIGHTS.slice(1).map(
  (night, index) => [NIGHTS[index]!, night] as const,
)

describe("campaign difficulty", () => {
  it.each(pairs)(
    "night $1.id is no easier than night $0.id",
    (before, after) => {
      expect(after.duration).toBeGreaterThanOrEqual(before.duration)
      expect(after.maxGuests).toBeGreaterThanOrEqual(before.maxGuests)
      expect(after.guestInterval[0]).toBeLessThanOrEqual(
        before.guestInterval[0],
      )
      expect(after.comfortWidth).toBeLessThanOrEqual(before.comfortWidth)
      expect(after.stoveLoss).toBeGreaterThanOrEqual(before.stoveLoss)
      expect(after.tellSeconds).toBeLessThanOrEqual(before.tellSeconds)
      expect(naziCount(after)).toBeGreaterThanOrEqual(naziCount(before))
      for (const antic of before.antics) expect(after.antics).toContain(antic)
      if (naziCount(before) > 0)
        expect(after.naziTolerance).toBeGreaterThanOrEqual(before.naziTolerance)
    },
  )

  it("never asks for a tell shorter than the minimum", () => {
    for (const night of NIGHTS)
      expect(night.tellSeconds).toBeGreaterThanOrEqual(MIN_TELL_SECONDS)
  })

  it("has ascending star thresholds", () => {
    for (const night of NIGHTS) {
      const [one, two, three] = night.stars
      expect(one).toBeLessThan(two)
      expect(two).toBeLessThan(three)
    }
  })
})

describe("campaign balance", () => {
  it.each(NIGHTS)(
    "night $id gives a decent player a star and idling none",
    (night) => {
      const played = playNight(night, 7, GOOD_BOT).state
      const idle = playNight(night, 7, null).state
      expect(starsFor(night, played.score)).toBeGreaterThanOrEqual(1)
      expect(starsFor(night, idle.score)).toBe(0)
      expect(played.score).toBeLessThanOrEqual(maxScore(night, night.duration))
    },
  )
})
