import { describe, expect, test } from "vitest"
import { Music, type Lead, type Mood } from "../../src/audio/music.ts"
import {
  midiToHz,
  type Synth,
  type ToneOptions,
} from "../../src/audio/synth.ts"

/** What `mood` writes in `seconds`, without anything being heard. */
const written = (
  mood: Mood,
  seconds: number,
  stakes = 0,
  { depth = 0, lead = null }: { depth?: number; lead?: Lead | null } = {},
) => {
  const tones: ToneOptions[] = []
  const synth = {
    ctx: { currentTime: 0 },
    noise: () => {},
    tone: (tone: ToneOptions) => tones.push(tone),
  } as unknown as Synth
  const music = new Music(synth, () => true)
  music.depth = depth
  music.lead = lead
  music.play(mood, stakes)
  music.ahead(seconds)
  return tones
}

/** Soft, and within reach of a phone. */
const reachable = (tones: ToneOptions[]) => {
  for (const { from, gain } of tones) {
    expect(from).toBeGreaterThan(midiToHz(40))
    expect(from).toBeLessThan(midiToHz(95))
    expect(gain).toBeLessThanOrEqual(0.1)
  }
}

describe("the music of the night", () => {
  test.each(["dawn", "finale", "ice", "night", "poem", "trial"] as const)(
    "%s goes on, soft and within reach of a phone",
    (mood) => {
      const tones = written(mood, 180)
      expect(tones.length).toBeGreaterThan(30)
      expect(tones.at(-1)!.at).toBeGreaterThan(170)
      reachable(tones)
    },
  )

  test.each([
    "agda",
    "elseMarie",
    "kallfors",
    "kullberg",
    "pertti",
    "vivi",
  ] as const)("%s has music of their own, which stays in key", (lead) => {
    const plain = written("trial", 60, 3).length
    const tones = written("trial", 60, 3, { lead })
    expect(tones.length).toBeGreaterThan(plain)
    reachable(tones)
    const night = written("night", 60, 0, { lead })
    // The notes of D minor, and the C sharp and B that lead back to it.
    const pitches = new Set(
      night.map(({ from }) => Math.round(69 + 12 * Math.log2(from / 440)) % 12),
    )
    for (const pitch of [3, 6, 8]) expect([...pitches]).not.toContain(pitch)
  })

  test("there is more to it the closer they get to the truth", () => {
    const counts = [0, 1, 2, 3].map((depth) => {
      const tones = written("night", 60, 0, { depth })
      reachable(tones)
      return tones.length
    })
    expect(counts).toEqual(counts.toSorted((a, b) => a - b))
    expect(new Set(counts).size).toBe(4)
  })

  test("every ladle adds to the last scene", () => {
    const counts = [0, 1, 2, 3].map((stakes) => {
      const tones = written("finale", 60, stakes)
      reachable(tones)
      return tones.length
    })
    expect(new Set(counts).size).toBe(4)
    expect(counts).toEqual(counts.toSorted((a, b) => a - b))
  })

  test("the night does not repeat itself every four bars", () => {
    const four = 32 * 0.46
    const [first, second] = [0, four].map((start) =>
      written("night", 60)
        .filter(({ at }) => at >= start && at < start + four - 0.1)
        .map((tone) => tone.from),
    )
    expect(first).not.toEqual(second)
  })

  test("a trial gets faster the more is at stake", () => {
    expect(written("trial", 20, 3).length).toBeGreaterThan(
      written("trial", 20).length,
    )
  })

  test("silence writes nothing", () => {
    expect(written("none", 20)).toEqual([])
  })
})
