/**
 * How each of the band is played. They are recordings of one note at a time,
 * which are played faster or slower to reach the notes in between.
 */
type Player = {
  /**
   * How loud it is, where 1 is as it was recorded. They are set so that each
   * of them is as loud as what the synth makes in its place, when measured.
   */
  gain: number
  /** Seconds a note is left to ring once it is let go of, at the least. */
  ring: number
  /**
   * Where it sits in the hall: how far to the right, from -1 to 1, and how
   * far back, from 0 to 1. The piano and the bass are in front, in the
   * middle, and what is bowed or blown for a long time is furthest back.
   */
  seat: readonly [side: number, back: number]
  /** Whether it can come in slowly, as a bow or a breath does. */
  swells?: true
}

export const BAND = {
  // A double bass, plucked.
  bass: { gain: 1, ring: 0.25, seat: [0.1, 0.2] },
  // A bassoon, in short notes.
  bassoon: { gain: 0.8, ring: 0.08, seat: [-0.25, 0.4] },
  // A glockenspiel, which is as near to a music box as there is.
  bells: { gain: 1.8, ring: 1.2, seat: [0.35, 0.5] },
  // A vibraphone, with a bow drawn along the bar.
  bowed: { gain: 2, ring: 1.5, seat: [-0.25, 0.8], swells: true },
  // Hands.
  clap: { gain: 3, ring: 0.2, seat: [-0.1, 0.4] },
  clarinet: { gain: 1, ring: 0.12, seat: [-0.2, 0.45], swells: true },
  // A violin, bowed.
  fiddle: { gain: 1.05, ring: 0.12, seat: [-0.35, 0.4], swells: true },
  // A finger round the rim of a wine glass.
  glass: { gain: 1, ring: 1.5, seat: [0.3, 0.9], swells: true },
  harp: { gain: 1.6, ring: 1, seat: [-0.4, 0.5] },
  // A hi-hat, closed.
  hat: { gain: 1.5, ring: 0.1, seat: [0.15, 0.25] },
  // An upright piano.
  piano: { gain: 1.35, ring: 0.6, seat: [-0.12, 0.3] },
  // A violin, plucked.
  pluck: { gain: 1.3, ring: 0.3, seat: [-0.3, 0.35] },
  // The cellos of an orchestra, together.
  strings: { gain: 2.1, ring: 0.4, seat: [0.3, 0.6], swells: true },
  // A violin, with the bow shaking.
  tremolo: { gain: 2.8, ring: 0.3, seat: [-0.4, 0.6], swells: true },
  // A trombone, in short notes.
  trombone: { gain: 1.85, ring: 0.08, seat: [0.3, 0.45] },
  // A trumpet with a mute in it, as in a club late at night.
  trumpet: { gain: 1.2, ring: 0.15, seat: [0.25, 0.5], swells: true },
  // A psaltery, plucked, which is a cousin of the kantele.
  zither: { gain: 1.45, ring: 1, seat: [0.2, 0.4] },
} satisfies Record<string, Player>

export type Voice = keyof typeof BAND

export const VOICES = Object.keys(BAND) as Voice[]

const FILES = import.meta.glob<string>("./band/*.webm", {
  eager: true,
  import: "default",
  query: "?url",
})

/** A recording: of which voice, on which note, and where it is fetched from. */
type Page = { from: string; midi: number; voice: Voice }

/** What a file is a recording of, going by its name: `piano-62.webm`. */
export const pageOf = (name: string, from: string): Page | null => {
  const [, voice, midi] = /([a-z]+)-(\d+)(?:\.\d+)?\.webm$/.exec(name) ?? []
  return voice && voice in BAND
    ? { from, midi: Number(midi), voice: voice as Voice }
    : null
}

const PAGES = Object.entries(FILES)
  .map(([name, from]) => pageOf(name, from))
  .filter((page) => page !== null)

/** A note of a voice, and how much faster it is played to be the note asked for. */
export type Note = {
  buffer: AudioBuffer
  gain: number
  rate: number
  ring: number
  swells: boolean
}

type Decoder = Pick<BaseAudioContext, "decodeAudioData">

/**
 * The recordings of the band. Until every one of them has arrived, and where
 * a browser cannot read them, the music is made by the synth as it always was.
 */
export class Band {
  private readonly pages: readonly Page[]
  private readonly notes = new Map<
    Voice,
    { buffer: AudioBuffer; midi: number }[]
  >()
  private readonly turns = new Map<Voice, number>()
  private asked = false
  /** Whether all of them are here. One voice alone would not sound like a band. */
  ready = false
  /** Whether the recordings are left out, to hear the synth. */
  away = false

  constructor(pages: readonly Page[] = PAGES) {
    this.pages = pages
  }

  /** Fetches them all. They can be read before there is anything to play on. */
  async load(
    decoder?: Decoder,
    fetched = async (from: string) => (await fetch(from)).arrayBuffer(),
  ) {
    if (this.asked) return
    this.asked = true
    try {
      const ctx = decoder ?? new OfflineAudioContext(1, 1, 48_000)
      await Promise.all(
        this.pages.map(async ({ from, midi, voice }) => {
          const buffer = await ctx.decodeAudioData(await fetched(from))
          const notes = this.notes.get(voice) ?? []
          notes.push({ buffer, midi })
          this.notes.set(voice, notes)
        }),
      )
      this.ready = this.pages.length > 0
    } catch {
      this.ready = false
    }
  }

  /** Whether a voice is played from recordings now. */
  plays(voice: Voice) {
    return this.ready && !this.away && this.notes.has(voice)
  }

  /** The recording nearest to a note. Those of the same note take turns. */
  find(voice: Voice, midi: number): Note | null {
    if (!this.ready || this.away) return null
    const notes = this.notes.get(voice)
    if (!notes?.length) return null
    const player: Player = BAND[voice]
    const near = Math.min(...notes.map((note) => Math.abs(note.midi - midi)))
    const nearest = notes.filter((note) => Math.abs(note.midi - midi) === near)
    const turn = this.turns.get(voice) ?? 0
    this.turns.set(voice, turn + 1)
    const note = nearest[turn % nearest.length]
    if (!note) return null
    return {
      buffer: note.buffer,
      gain: player.gain,
      rate: 2 ** ((midi - note.midi) / 12),
      ring: player.ring,
      swells: player.swells ?? false,
    }
  }
}
