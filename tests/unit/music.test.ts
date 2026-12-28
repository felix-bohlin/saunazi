import { describe, expect, test, vi } from "vitest"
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

/** Which note it is, where 60 is the C in the middle of a piano. */
const midiOf = ({ from }: ToneOptions) =>
  Math.round(69 + 12 * Math.log2(from / 440))

/** The notes of the piano, which is who has the tune. */
const sung = (tones: ToneOptions[]) =>
  tones.filter(({ voice }) => voice === "piano").map(midiOf)

/** When the strings change chords, going by how slowly they come in. */
const bowings = (tones: ToneOptions[]) => [
  ...new Set(
    tones
      .filter(({ attack = 0, voice }) => voice === "strings" && attack > 1)
      .map(({ at }) => at),
  ),
]

/** What is written when every hand is as late and as soft as it gets, or not at all. */
const hands = (most: boolean, ...how: Parameters<typeof written>) => {
  const random = vi.spyOn(Math, "random").mockReturnValue(most ? 1 : 0)
  try {
    return written(...how)
  } finally {
    random.mockRestore()
  }
}

/** How late a voice is at the most in a trial, for all that chance can do. */
const late = (voice: string) => {
  const [on, off] = [false, true].map((most) =>
    hands(most, "trial", 60, 3, { lead: "vivi" }).filter(
      (tone) => tone.voice === voice,
    ),
  )
  return Math.max(...on!.map(({ at }, index) => off![index]!.at - at))
}

describe("the music of the night", () => {
  test.each([
    "dawn",
    "finale",
    "ice",
    "night",
    "poem",
    "trial",
    "uneasy",
  ] as const)("%s goes on, soft and within reach of a phone", (mood) => {
    const tones = written(mood, 180)
    expect(tones.length).toBeGreaterThan(30)
    expect(tones.at(-1)!.at).toBeGreaterThan(170)
    reachable(tones)
  })

  test("the harp of the poem stays below the clarinet that sings", () => {
    const tones = hands(true, "poem", 50)
    const heard = (voice: string) =>
      tones.filter((tone) => tone.voice === voice)
    const loud = heard("harp").filter(({ gain }) => gain > 0.03)
    expect(Math.max(...loud.map(({ from }) => from))).toBeLessThan(
      Math.min(...heard("clarinet").map(({ from }) => from)),
    )
  })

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

  test("after the murder the strings are at odds, and the tune stops short", () => {
    const half = 0.5 * 8 * 16 - 0.2
    const [night, uneasy] = (["night", "uneasy"] as const).map((mood) =>
      written(mood, half),
    )
    // One note of it is flat, and there is far less of it.
    expect(sung(uneasy!).slice(0, 3)).toEqual([62, 65, 68])
    expect(sung(uneasy!).length).toBeLessThan(sung(night!).length * 0.7)
    // Somewhere in every chord are two notes a semitone or a tritone apart.
    const held = uneasy!.filter(({ voice }) => voice === "strings")
    const bars = [...new Set(held.map(({ at }) => at))]
    expect(bars.length).toBeGreaterThan(3)
    for (const bar of bars) {
      const chord = held.filter(({ at }) => at === bar).map(midiOf)
      const apart = chord.flatMap((low) =>
        chord.map((high) => (((high - low) % 12) + 12) % 12),
      )
      expect(apart.some((steps) => steps === 1 || steps === 6)).toBe(true)
    }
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

  test("the strings hold a whole chord, and move as little as they can", () => {
    // Held notes come in slowly, which is how they are told from the rest.
    const held = written("night", 0.46 * 8 * 16 - 0.2).filter(
      ({ attack = 0, voice }) => voice === "strings" && attack > 1,
    )
    const chords: number[][] = []
    for (const start of new Set(held.map(({ at }) => at)))
      chords.push(
        held
          .filter(({ at }) => at === start)
          .map(({ from }) => Math.round(69 + 12 * Math.log2(from / 440))),
      )
    expect(chords.length).toBeGreaterThan(3)
    // Three different notes: a triad.
    for (const chord of chords)
      expect(new Set(chord.map((midi) => midi % 12)).size).toBe(3)
    for (const [index, chord] of chords.entries()) {
      const next = chords[index + 1]
      for (const [voice, midi] of chord.entries())
        if (next)
          expect(Math.abs((next[voice] ?? 0) - midi)).toBeLessThanOrEqual(3)
    }
  })

  test("the tune is played by a hand: after the beat, and never twice alike", () => {
    const tune = written("night", 120).filter(({ voice }) => voice === "piano")
    expect(tune.length).toBeGreaterThan(40)
    expect(new Set(tune.map(({ gain }) => gain)).size).toBe(tune.length)
    const [on, off] = [false, true].map((most) =>
      hands(most, "night", 120).filter(({ voice }) => voice === "piano"),
    )
    for (const [index, tone] of on!.entries()) {
      const after = off![index]!.at - tone.at
      expect(after).toBeGreaterThan(0.005)
      expect(after).toBeLessThan(0.03)
      // Never louder than it is written, and never much softer.
      expect(off![index]!.gain).toBeLessThan(tone.gain)
      expect(off![index]!.gain).toBeGreaterThan(tone.gain * 0.85)
    }
  })

  test("a tune lets go in the last of its four bars", () => {
    const tune = hands(false, "night", 0.46 * 8 * 4 - 0.2).filter(
      ({ voice }) => voice === "piano",
    )
    const last = tune.filter(({ at }) => at > 0.46 * 8 * 3)
    const before = tune.filter(({ at }) => at < 0.46 * 8 * 3)
    expect(last.length).toBeGreaterThan(1)
    expect(Math.max(...last.map(({ gain }) => gain))).toBeLessThan(
      Math.min(...before.map(({ gain }) => gain)),
    )
  })

  test("a pulse is kept closer to the beat than a tune is", () => {
    expect(late("bass")).toBeLessThan(0.0045)
    expect(late("trumpet")).toBeGreaterThan(0.01)
  })

  test("the last bar of four draws breath, where there is no pulse to keep", () => {
    // The bass plays on the first and the fifth beat, and here on time.
    const bars = hands(false, "night", 40, 0, { depth: 1 })
      .filter(({ voice }) => voice === "bass")
      .map(({ at }) => at)
      .filter((_, index) => index % 2 === 0)
    const long = (index: number) => (bars[index + 1] ?? 0) - (bars[index] ?? 0)
    expect(long(0)).toBeCloseTo(0.46 * 8, 3)
    expect(long(3)).toBeGreaterThan(long(0) * 1.01)
    expect(long(3)).toBeLessThan(long(0) * 1.05)
    expect(long(4)).toBeCloseTo(long(0), 3)
  })

  test.each([
    ["night", 0],
    ["night", 3],
    ["uneasy", 0],
    ["dawn", 0],
    ["poem", 0],
    ["ice", 0],
    ["trial", 3],
    ["finale", 3],
  ] as const)("nothing is held all through %s, at %i", (mood, much) => {
    const voices = ["strings", "bowed", "glass", "tremolo"]
    const held = written(mood, 120, much, { depth: much }).filter(
      ({ attack = 0, voice = "" }) => voices.includes(voice) && attack > 0.1,
    )
    // Seconds of the two minutes where someone holds a note, counted in tenths.
    const tenths = Array.from({ length: 1200 }, (_, index) => index / 10)
    const sounding = tenths.filter((now) =>
      held.some(({ at, duration }) => now >= at && now < at + duration),
    )
    expect(sounding.length).toBeGreaterThan(0)
    expect(sounding.length).toBeLessThan(tenths.length * 0.6)
  })

  test("the strings are never away for long, nor there for long", () => {
    for (const mood of ["night", "uneasy", "dawn"] as const) {
      const bar = 0.52 * 8
      const at = bowings(written(mood, 120))
      for (const [index, start] of at.entries()) {
        const next = at[index + 1]
        if (next !== undefined) expect(next - start).toBeLessThan(bar * 5)
        // Never three bars in a row.
        const third = at[index + 2]
        if (third !== undefined) expect(third - start).toBeGreaterThan(bar * 2)
      }
    }
  })

  test("silence writes nothing", () => {
    expect(written("none", 20)).toEqual([])
  })
})
