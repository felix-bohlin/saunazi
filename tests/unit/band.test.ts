import { readdirSync } from "node:fs"
import { describe, expect, test } from "vitest"
import { BAND, Band, pageOf, type Voice } from "../../src/audio/band.ts"
import { LEADS, Music, type Mood } from "../../src/audio/music.ts"
import type { NoiseOptions, Synth, ToneOptions } from "../../src/audio/synth.ts"

/** Reads a recording as where it came from, which is enough to tell them apart. */
const ctx = {
  decodeAudioData: async (bytes: ArrayBuffer) =>
    new TextDecoder().decode(bytes) as unknown as AudioBuffer,
}
const fetched = async (from: string) => {
  if (from === "gone") throw new Error("gone")
  return new TextEncoder().encode(from).buffer as ArrayBuffer
}
const page = (voice: Voice, midi: number, from = `${voice}-${midi}`) => ({
  from,
  midi,
  voice,
})

const arrived = async (...pages: ReturnType<typeof page>[]) => {
  const band = new Band(pages)
  await band.load(ctx, fetched)
  return band
}

/** Every note the music can ask of the band, and of whom. */
const asked = () => {
  const notes = new Set<string>()
  const ask = ({ voice }: NoiseOptions | ToneOptions, midi: number) => {
    if (voice) notes.add(`${voice} ${midi}`)
  }
  const synth = {
    ctx: { currentTime: 0 },
    noise: (noise: NoiseOptions) => ask(noise, 0),
    tone: (tone: ToneOptions) =>
      ask(tone, Math.round(69 + 12 * Math.log2(tone.from / 440))),
  } as unknown as Synth
  for (const mood of ["dawn", "finale", "ice", "night", "poem", "trial"])
    for (const lead of [null, ...LEADS]) {
      const music = new Music(synth, () => true)
      music.depth = 3
      music.lead = lead
      music.play(mood as Mood, 3)
      music.ahead(150)
    }
  return [...notes].map((note) => {
    const [voice, midi] = note.split(" ")
    return { midi: Number(midi), voice: voice as Voice }
  })
}

describe("the band", () => {
  test("knows a recording by its name", () => {
    expect(pageOf("./band/piano-62.webm", "here")).toEqual(
      page("piano", 62, "here"),
    )
    expect(pageOf("./band/clap-0.2.webm", "here")).toEqual(
      page("clap", 0, "here"),
    )
    expect(pageOf("./band/kazoo-62.webm", "here")).toBeNull()
  })

  test("does not play before all of it has arrived", async () => {
    const band = new Band([page("piano", 62)])
    expect(band.find("piano", 62)).toBeNull()
    await band.load(ctx, fetched)
    expect(band.find("piano", 62)?.buffer).toBe("piano-62")
  })

  test("stays away when one of them cannot be fetched", async () => {
    const band = await arrived(page("piano", 62), page("bass", 45, "gone"))
    expect(band.ready).toBe(false)
    expect(band.find("piano", 62)).toBeNull()
  })

  test("plays the nearest recording faster or slower to reach a note", async () => {
    const band = await arrived(page("piano", 57), page("piano", 61))
    expect(band.find("piano", 58)).toMatchObject({ buffer: "piano-57" })
    expect(band.find("piano", 58)?.rate).toBeCloseTo(2 ** (1 / 12))
    expect(band.find("piano", 60)?.rate).toBeCloseTo(2 ** (-1 / 12))
    expect(band.find("piano", 73)?.rate).toBeCloseTo(2)
  })

  test("takes turns between recordings of the same thing", async () => {
    const band = await arrived(page("hat", 0, "one"), page("hat", 0, "two"))
    const played = [1, 2, 3].map(() => band.find("hat", 0)?.buffer)
    expect(played).toEqual(["one", "two", "one"])
  })

  test("has the bells play where they are at home", async () => {
    const band = await arrived(page("bells", 84), page("bells", 96))
    expect(band.find("bells", 72)).toMatchObject({
      buffer: "bells-84",
      rate: 1,
    })
  })

  test("can be sent away, and for again", async () => {
    const band = await arrived(page("piano", 62))
    band.away = true
    expect(band.find("piano", 62)).toBeNull()
    band.away = false
    expect(band.find("piano", 62)).not.toBeNull()
  })

  test("has a recording near every note the music asks for", () => {
    const pages = readdirSync("src/audio/band")
      .map((name) => pageOf(name, name))
      .filter((found) => found !== null)
    expect(pages.length).toBeGreaterThan(50)
    for (const { midi, voice } of asked()) {
      const written = midi + 12 * ((BAND[voice] as { up?: number }).up ?? 0)
      const near = Math.min(
        ...pages
          .filter((found) => found.voice === voice)
          .map((found) => Math.abs(found.midi - written)),
      )
      // Further than this, and it no longer sounds like the same instrument.
      expect(near, `${voice} ${midi}`).toBeLessThanOrEqual(3)
    }
  })
})
