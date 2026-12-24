import { describe, expect, test } from "vitest"
import { Music, type Mood } from "../../src/audio/music.ts"
import {
  midiToHz,
  type Synth,
  type ToneOptions,
} from "../../src/audio/synth.ts"

/** What `mood` writes in `seconds`, without anything being heard. */
const written = (mood: Mood, seconds: number, stakes = 0) => {
  const tones: ToneOptions[] = []
  const synth = {
    ctx: { currentTime: 0 },
    noise: () => {},
    tone: (tone: ToneOptions) => tones.push(tone),
  } as unknown as Synth
  const music = new Music(synth, () => true)
  music.play(mood, stakes)
  music.ahead(seconds)
  return tones
}

describe("the music of the night", () => {
  test.each(["dawn", "ice", "night", "poem", "trial"] as const)(
    "%s goes on, soft and within reach of a phone",
    (mood) => {
      const tones = written(mood, 180)
      expect(tones.length).toBeGreaterThan(30)
      expect(tones.at(-1)!.at).toBeGreaterThan(170)
      for (const { from, gain } of tones) {
        expect(from).toBeGreaterThan(midiToHz(40))
        expect(from).toBeLessThan(midiToHz(95))
        expect(gain).toBeLessThanOrEqual(0.1)
      }
    },
  )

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
