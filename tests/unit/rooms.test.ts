import { describe, expect, test } from "vitest"
import { answer, SPACES } from "../../src/audio/rooms.ts"

const RATE = 8000

/** Enough of a context to make a buffer in. */
const ctx = {
  createBuffer: (channels: number, length: number) => {
    const data = Array.from(
      { length: channels },
      () => new Float32Array(length),
    )
    return { getChannelData: (channel: number) => data[channel], length }
  },
  sampleRate: RATE,
} as unknown as BaseAudioContext

/** How much there is in a stretch of it, in decibels. */
const level = (data: Float32Array, from: number, to: number) => {
  let sum = 0
  for (let index = from; index < to; index++) sum += (data[index] ?? 0) ** 2
  return 10 * Math.log10(sum / (to - from))
}

describe.each(Object.entries(SPACES))(
  "what comes back in the %s",
  (_, space) => {
    const data = answer(ctx, space).getChannelData(0)
    const wait = Math.round(RATE * space.far)

    test("is as much as went out", () => {
      const energy = data.reduce((sum, value) => sum + value * value, 0)
      expect(energy).toBeCloseTo(1, 2)
    })

    test("waits for as long as the walls are far off", () => {
      expect(data.slice(0, wait).every((value) => value === 0)).toBe(true)
    })

    test("has died away at the end", () => {
      const tenth = Math.round((data.length - wait) / 10)
      const first = level(data, wait, wait + tenth)
      const last = level(data, data.length - tenth, data.length)
      expect(first - last).toBeGreaterThan(45)
    })

    test("is the same every time", () => {
      expect(answer(ctx, space).getChannelData(1)).toEqual(
        answer(ctx, space).getChannelData(1),
      )
    })
  },
)
