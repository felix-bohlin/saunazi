import { describe, expect, it } from "vitest"
import {
  isUnlocked,
  nextNight,
  parseProgress,
  recordNight,
} from "../../src/save.ts"

describe("progress", () => {
  it("starts with only night 1 unlocked", () => {
    const progress = parseProgress(null)
    expect(isUnlocked(progress, 1)).toBe(true)
    expect(isUnlocked(progress, 2)).toBe(false)
    expect(isUnlocked(progress, 0)).toBe(false)
    expect(nextNight(progress)).toBe(1)
  })

  it("unlocks the next night with one star and keeps the best", () => {
    let progress = parseProgress(null)
    progress = recordNight(progress, 1, 800, 2).progress
    const worse = recordNight(progress, 1, 300, 0)
    expect(worse.newBest).toBe(false)
    expect(worse.progress.best["1"]).toBe(800)
    expect(worse.progress.stars["1"]).toBe(2)
    expect(isUnlocked(worse.progress, 2)).toBe(true)
    expect(nextNight(worse.progress)).toBe(2)
  })

  it("ignores broken saves", () => {
    expect(parseProgress("{nope")).toEqual({ best: {}, stars: {} })
    expect(parseProgress('{"best":null}')).toEqual({ best: {}, stars: {} })
  })
})
