import { describe, expect, test } from "vitest"
import { fitting, Samples, TAKES } from "../../src/audio/samples.ts"

const SHORT = { file: "short.m4a" }
const SHORT_TOO = { file: "short-too.m4a" }
const LONG = { file: "long.m4a", gain: 0.5, least: 0.7 }

/** Reads a recording as its own name, which is enough to tell them apart. */
const ctx = {
  decodeAudioData: async (bytes: ArrayBuffer) =>
    new TextDecoder().decode(bytes) as unknown as AudioBuffer,
}
const fetched = async (file: string) => {
  if (file === LONG.file) throw new Error("gone")
  return new TextEncoder().encode(file).buffer as ArrayBuffer
}

describe("the recordings of a sound", () => {
  test("fit when there is as much of the sound as they ask for", () => {
    expect(fitting([SHORT, SHORT_TOO, LONG], 0.4)).toEqual([SHORT, SHORT_TOO])
    expect(fitting([SHORT, SHORT_TOO, LONG], 1)).toEqual([LONG])
    expect(fitting([LONG], 0.4)).toEqual([])
  })

  test("are not played before they have arrived", () => {
    const samples = new Samples({ schhh: [SHORT] })
    expect(samples.pick("schhh", 0.4)).toBeNull()
  })

  test("take turns", async () => {
    const samples = new Samples({ schhh: [SHORT, SHORT_TOO] })
    await samples.load(ctx, fetched)
    const played = [1, 2, 3].map(() => samples.pick("schhh", 0.4)?.buffer)
    expect(played).toEqual([SHORT.file, SHORT_TOO.file, SHORT.file])
  })

  test("are done without when they cannot be fetched", async () => {
    const samples = new Samples({ schhh: [SHORT, LONG] })
    await samples.load(ctx, fetched)
    expect(samples.pick("schhh", 0.4)?.buffer).toBe(SHORT.file)
    expect(samples.pick("schhh", 1)).toBeNull()
  })

  test("are played softer when there is less of the sound, and louder when there is more", async () => {
    const samples = new Samples({ thud: [SHORT] })
    await samples.load(ctx, fetched)
    expect(samples.pick("thud", 1)?.gain).toBe(1)
    expect(samples.pick("thud", 0.4)?.gain).toBe(0.4)
    expect(samples.pick("thud", 2.4)?.gain).toBe(2.4)
    expect(samples.pick("thud", 9)?.gain).toBe(2.5)
  })

  test("give way to one that is tried, until it is taken away", async () => {
    const samples = new Samples({ schhh: [SHORT] })
    await samples.load(ctx, fetched)
    samples.try("schhh", "mine" as unknown as AudioBuffer)
    expect(samples.pick("schhh", 1)?.buffer).toBe("mine")
    samples.try("schhh", null)
    expect(samples.pick("schhh", 1)?.buffer).toBe(SHORT.file)
  })
})

test("a long knock has a recording of its own, and a short one has two", () => {
  const knocks = TAKES.rap ?? []
  expect(fitting(knocks, 1).map(({ file }) => file)).toEqual(["rap-long.webm"])
  expect(fitting(knocks, 0.4).length).toBe(2)
})

test("every recording that is named is there to be fetched", async () => {
  const { readdirSync } = await import("node:fs")
  const there = readdirSync("src/audio/takes")
  for (const { file } of Object.values(TAKES).flat())
    expect(there).toContain(file)
})
