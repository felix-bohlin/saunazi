import type { SfxName } from "./sfx.ts"

/** One recording of a sound. */
export type Take = {
  /** Its name in `takes`, next to this file. */
  file: string
  /** How loud it is played, where 1 is as it was recorded. */
  gain?: number
  /** The least there has to be of the sound for this recording to fit. */
  least?: number
}

/**
 * The recordings there are of each sound. A sound without any is made by the
 * synth, as all of them were at first, and so is one whose recording has not
 * arrived yet. Several of the same sound take turns.
 *
 * A long throw and a short one are two recordings:
 * `schhh: [{ file: "throw-short.m4a" }, { file: "throw-long.m4a", least: 0.7 }]`
 */
export const TAKES: Partial<Record<SfxName, Take[]>> = {}

const FILES = import.meta.glob<string>("./takes/*", {
  eager: true,
  import: "default",
  query: "?url",
})

/** Where a recording is fetched from, or nothing if there is no such file. */
const address = (file: string) => FILES[`./takes/${file}`]

/** The ones that fit this much of the sound: those that ask for the most. */
export const fitting = (takes: readonly Take[], amount: number) => {
  const fit = takes.filter(({ least = 0 }) => least <= amount)
  const most = Math.max(...fit.map(({ least = 0 }) => least))
  return fit.filter(({ least = 0 }) => least === most)
}

/** What is played, and how loud. */
export type Cut = { buffer: AudioBuffer; gain: number }

type Decoder = Pick<BaseAudioContext, "decodeAudioData">

export class Samples {
  private readonly takes: Partial<Record<SfxName, Take[]>>
  private readonly fetched = new Map<string, AudioBuffer>()
  private readonly tried = new Map<SfxName, AudioBuffer>()
  private readonly turns = new Map<SfxName, number>()
  private asked = false

  constructor(takes = TAKES) {
    this.takes = takes
  }

  /** Fetches every recording, one at a time. One that fails is done without. */
  async load(
    ctx: Decoder,
    fetched = async (file: string) => {
      const from = address(file)
      if (!from) throw new Error(`No recording called ${file}`)
      return (await fetch(from)).arrayBuffer()
    },
  ) {
    if (this.asked) return
    this.asked = true
    for (const { file } of Object.values(this.takes).flat())
      try {
        if (!this.fetched.has(file))
          this.fetched.set(file, await ctx.decodeAudioData(await fetched(file)))
      } catch {
        continue
      }
  }

  /** Has a recording stand in for a sound, or no longer, while the page is open. */
  try(name: SfxName, buffer: AudioBuffer | null) {
    if (buffer) this.tried.set(name, buffer)
    else this.tried.delete(name)
  }

  /** A recording of this much of the sound, if there is one and it has arrived. */
  pick(name: SfxName, amount: number): Cut | null {
    const tried = this.tried.get(name)
    if (tried) return { buffer: tried, gain: 1 }
    const here = fitting(this.takes[name] ?? [], amount).filter(({ file }) =>
      this.fetched.has(file),
    )
    const turn = this.turns.get(name) ?? 0
    const take = here[turn % here.length]
    const buffer = take && this.fetched.get(take.file)
    if (!buffer) return null
    this.turns.set(name, turn + 1)
    // Less of a sound is the same recording, played softer.
    return {
      buffer,
      gain: (take.gain ?? 1) * Math.min(1, 0.5 + amount / 2),
    }
  }
}

/** Plays a recording where a synth would have made the sound. */
export const play = (
  { ctx, out }: { ctx: BaseAudioContext; out: AudioNode },
  { buffer, gain }: Cut,
  at: number,
  pan: number,
) => {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const loud = ctx.createGain()
  loud.gain.value = gain
  let tail: AudioNode = loud
  if (pan) {
    const panner = ctx.createStereoPanner()
    panner.pan.value = Math.max(-1, Math.min(1, pan))
    tail.connect(panner)
    tail = panner
  }
  source.connect(loud)
  tail.connect(out)
  source.start(at)
  source.addEventListener("ended", () => {
    source.disconnect()
    loud.disconnect()
    if (tail !== loud) tail.disconnect()
  })
}
