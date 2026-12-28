import type { Voice } from "./band.ts"
import { midiToHz, type Synth, type ToneOptions } from "./synth.ts"

export type Mood =
  | "none"
  | "night"
  | "uneasy"
  | "trial"
  | "poem"
  | "ice"
  | "dawn"
  | "finale"

/** Steps in a bar, and bars before it all comes round again. */
const BAR = 8
const BARS = 16
const AHEAD = 0.35

/** The root of each bar: D, B flat, G and A, as low as they go. */
const ROOTS = [38, 34, 31, 33]

/** The night's, which turns to F and C the last time round. */
const NIGHT_ROOTS = [...ROOTS, ...ROOTS, ...ROOTS, 29, 36, 31, 33]

/**
 * The three notes the strings hold over each root, lowest first. From one bar
 * to the next each of them moves as little as it can, as players do who
 * listen to each other: the lowest stays on D until the A, where it gives way
 * to the C sharp that wants to go home.
 */
const CHORDS: Record<number, readonly number[]> = {
  // C, F and G minor.
  0: [48, 55, 64],
  5: [48, 57, 65],
  7: [50, 58, 67],
  // D minor, A and B flat.
  2: [50, 57, 65],
  9: [49, 57, 64],
  10: [50, 58, 65],
}

/** The same at dawn, in major: G, D, A and B minor. */
const DAWN_CHORDS: Record<number, readonly number[]> = {
  7: [50, 59, 67],
  2: [50, 57, 66],
  9: [49, 57, 64],
  11: [50, 59, 66],
}

/** How loud each of the three is. The highest is the one a phone can play. */
const HELD = [0.03, 0.028, 0.034]

/**
 * The bars of the sixteen where the strings are heard. They draw a breath at
 * the end of a tune and are gone again, since a chord that never lets go is
 * all that is heard of the music in the end.
 */
const BOWED: Record<"night" | "uneasy", readonly number[]> = {
  night: [3, 6, 7, 11, 14, 15],
  uneasy: [1, 5, 9, 12, 13],
}

/**
 * How much is given to a note of a tune, by which of its four bars it is in:
 * it grows towards the second and lets go in the last.
 */
const ARC = [0.94, 1, 0.97, 0.84]

/** The night's tune, over four bars, which is Tommy's. A zero is a rest. */
const TUNE = [
  [62, 0, 0, 65, 0, 0, 69, 0],
  [0, 0, 67, 0, 65, 0, 0, 0],
  [62, 0, 0, 58, 0, 0, 67, 0],
  [0, 0, 64, 0, 61, 0, 0, 0],
]

/** The tune, only the chords, the tune again, and then an answer to it. */
const MELODY = [
  ...TUNE,
  ...TUNE.map(() => []),
  ...TUNE,
  [69, 0, 0, 0, 72, 0, 0, 0],
  [0, 0, 70, 0, 67, 0, 0, 0],
  [70, 0, 0, 67, 0, 0, 62, 0],
  [0, 0, 64, 0, 0, 0, 0, 0],
]

/**
 * After the murder. The bass stays on D, or steps up to the E flat right next
 * to it, and only the A at the end of the four bars wants to go home.
 */
const UNEASY_ROOTS = [38, 38, 39, 33]

/** What the strings hold over it. Two of the three are always at odds. */
const UNEASY_CHORDS = [
  [50, 57, 63],
  [50, 56, 65],
  [51, 57, 67],
  [49, 58, 64],
]

/**
 * Tommy's tune, as it is remembered by someone who cannot get to the end of
 * it. Its third note is flat, except for the once, and it stops short.
 */
const UNEASY = [
  [62, 0, 0, 65, 0, 0, 68, 0],
  [],
  [62, 0, 0, 58, 0, 0, 63, 0],
  [],
  [],
  [],
  [],
  [0, 0, 0, 0, 61, 0, 0, 0],
  [62, 0, 0, 65, 0, 0, 69, 0],
  [0, 0, 68, 0, 0, 0, 0, 0],
  [62, 0, 0, 65, 0, 0, 0, 0],
  [],
  [],
  [],
  [0, 0, 63, 0, 62, 0, 0, 0],
  [],
]

/** The same four bars when the sun comes up: D, G, B and A, and in major. */
const DAWN_ROOTS = [38, 31, 35, 33]
const DAWN = [
  [62, 0, 0, 66, 0, 0, 69, 0],
  [0, 0, 71, 0, 67, 0, 0, 0],
  [62, 0, 0, 66, 0, 0, 71, 0],
  [0, 0, 69, 0, 64, 0, 0, 0],
]

/** What a poem to Miss S. sounds like: the night's chords, up and down. */
const POEM = [
  [62, 0, 65, 0, 69, 0, 65, 0],
  [58, 0, 62, 0, 65, 0, 62, 0],
  [55, 0, 58, 0, 62, 0, 67, 0],
  [57, 0, 61, 0, 64, 0, 0, 0],
]

/** A few notes far apart, for a wide and empty ice. */
const ICE = [
  [0, 0, 0, 81, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 77, 0, 0],
  [0, 0, 74, 0, 0, 0, 0, 82],
  [0, 0, 0, 0, 76, 0, 0, 0],
]

const _ = null

type Theme = {
  /** Two bars, in steps of the scale up from the root of the bar. */
  bars: readonly (readonly (number | null)[])[]
  /** How long each note rings, in seconds. */
  long: number
  octave: number
  tone: Pick<ToneOptions, "filter" | "vibrato" | "wave">
  /** Who of the band plays it. */
  voice: Voice
}

/** What each of them sounds like, which is heard under what they say. */
const THEMES = {
  // The end of a lullaby, as high as a music box.
  agda: {
    bars: [
      [4, _, 2, _, 0, _, _, _],
      [2, _, 1, _, 0, _, _, _],
    ],
    long: 0.9,
    octave: 2,
    tone: { wave: "triangle" },
    voice: "bells",
  },
  // A fiddle, from the other side of the mountains.
  elseMarie: {
    bars: [
      [4, _, 5, 4, _, _, 0, _],
      [4, _, _, 7, _, 4, _, _],
    ],
    long: 0.5,
    octave: 0,
    tone: {
      filter: { freq: 1900, type: "lowpass" },
      vibrato: { depth: 9, rate: 5.5 },
      wave: "sawtooth",
    },
    voice: "fiddle",
  },
  // A march that has one note wrong.
  kallfors: {
    bars: [
      [0, _, 0, _, 4, _, 3, _],
      [0, _, 0, _, 2, _, 1, _],
    ],
    long: 0.16,
    octave: -1,
    tone: { filter: { freq: 1000, type: "lowpass" }, wave: "square" },
    voice: "trombone",
  },
  // Hops about, and lands where it should not.
  kullberg: {
    bars: [
      [0, _, 4, 2, _, 4, 0, _],
      [2, _, 5, 4, _, _, 1, _],
    ],
    long: 0.12,
    octave: -1,
    tone: { filter: { freq: 1300, type: "lowpass" }, wave: "sawtooth" },
    voice: "bassoon",
  },
  // Few notes, with a lot of room around them, as high as a kantele.
  pertti: {
    bars: [
      [0, 0, 4, _, _, _, _, _],
      [4, _, 0, 4, _, 4, _, _],
    ],
    long: 0.35,
    octave: 1,
    tone: { wave: "triangle" },
    voice: "zither",
  },
  // Late in the evening, at the end of a set.
  vivi: {
    bars: [
      [7, _, _, 6, 4, _, 2, _],
      [5, _, 4, _, _, 3, _, _],
    ],
    long: 0.7,
    octave: 0,
    tone: { vibrato: { depth: 14, rate: 5 }, wave: "sine" },
    voice: "trumpet",
  },
} satisfies Record<string, Theme>

export type Lead = keyof typeof THEMES

export const isLead = (who: string): who is Lead => who in THEMES

export const LEADS = Object.keys(THEMES) as Lead[]

/** D minor, which it all is in until the sun comes up. */
const SCALE = [0, 2, 3, 5, 7, 8, 10]

/** So many steps up the scale from the root of a chord, as a note. */
const degree = (root: number, steps: number, octave = 0) => {
  const from = SCALE.indexOf((((root - 38) % 12) + 12) % 12)
  const at = (from > 0 ? from - 7 : 0) + steps
  const step = ((at % 7) + 7) % 7
  // Over the A it is a C sharp, which wants to go home.
  const sharp = root % 12 === 9 && step === 6 ? 1 : 0
  return 62 + 12 * (Math.floor(at / 7) + octave) + (SCALE[step] ?? 0) + sharp
}

/** Seconds in a step. A trial's is worked out from what is at stake. */
const LENGTH = {
  dawn: 0.5,
  ice: 0.62,
  night: 0.46,
  none: 0.46,
  poem: 0.4,
  uneasy: 0.5,
}

/** Two notes that sit too close together, for those who are lying. */
const WORRY = [0, 1, 0, 7, 0, 1, 0, 6]

/**
 * The music of the night, made as it goes. A trial has a pulse, which gets
 * faster and closer the more is at stake. It is written on a grid of steps,
 * and played a little off it, as people play.
 */
export class Music {
  private synth: Synth
  private readonly awake: () => boolean
  private mood: Mood = "none"
  private stakes = 0
  private at = 0
  private step = 0
  /** Who it is about, while there is room for anyone. */
  lead: Lead | null = null
  /** How close to the truth they are, from 0 to 3. It is more to play. */
  depth = 0

  constructor(synth: Synth, awake: () => boolean) {
    this.synth = synth
    this.awake = awake
    setInterval(() => this.ahead(), 100)
  }

  /** Goes on with another synth, when the old one has gone quiet. */
  use(synth: Synth) {
    this.synth = synth
    this.at = 0
  }

  play(mood: Mood, stakes = 0) {
    this.stakes = stakes
    if (mood === this.mood) return
    this.mood = mood
    this.step = 0
    this.at = 0
  }

  /** Writes what is about to be heard. Public for listening offline. */
  ahead(until = this.synth.ctx.currentTime + AHEAD) {
    const now = this.synth.ctx.currentTime
    if (this.mood === "none" || !this.awake()) {
      this.at = 0
      return
    }
    // After a pause it goes on from now, rather than catching up.
    if (this.at < now) this.at = now + 0.05
    while (this.at < until) {
      if (this.mood === "trial") this.trial(this.at)
      else if (this.mood === "finale") this.finale(this.at)
      else if (this.mood === "poem") this.poem(this.at)
      else if (this.mood === "ice") this.ice(this.at)
      else if (this.mood === "uneasy") this.uneasy(this.at)
      else this.night(this.at, this.mood === "dawn")
      this.at += this.length
      this.step = (this.step + 1) % (BAR * BARS)
    }
  }

  /**
   * Seconds in a step. Where there is no pulse to keep, the last bar of four
   * slows a little towards its end, as someone does who draws breath.
   */
  private get length() {
    if (this.mood === "trial") return 0.3 - this.stakes * 0.035
    if (this.mood === "finale") return 0.31 - this.stakes * 0.02
    const beat = this.step % BAR
    const breath = this.bar % 4 === 3 && beat >= 4 ? 0.02 * (beat - 3) : 0
    return LENGTH[this.mood] * (1 + breath)
  }

  /**
   * Plays a note as a hand does: a hair after the beat, by up to `loose`
   * seconds, and no two as loud as each other.
   */
  private touch(tone: ToneOptions, loose = 0.014) {
    return this.synth.tone({
      ...tone,
      at: tone.at + Math.random() * loose,
      gain: tone.gain * (1 - Math.random() * 0.1),
    })
  }

  /** How much a note of a tune is given here: most on the first beat of a bar. */
  private get arc() {
    return (ARC[this.bar % 4] ?? 1) * (this.step % BAR ? 0.93 : 1)
  }

  private get root() {
    const roots =
      this.mood === "dawn"
        ? DAWN_ROOTS
        : this.mood === "night"
          ? NIGHT_ROOTS
          : this.mood === "uneasy"
            ? UNEASY_ROOTS
            : ROOTS
    return roots[Math.floor(this.step / BAR) % roots.length] ?? 38
  }

  private note(bars: number[][]) {
    return bars[Math.floor(this.step / BAR) % bars.length]?.[this.step % BAR]
  }

  private get bar() {
    return Math.floor(this.step / BAR)
  }

  /** Whoever it is about, for two bars out of four. */
  private theme(at: number, gain: number, root = this.root) {
    const { lead } = this
    if (!lead || this.bar % 4 > 1) return
    const { bars, long, octave, tone, voice }: Theme = THEMES[lead]
    const steps = bars[this.bar % 2]?.[this.step % BAR]
    if (typeof steps !== "number") return
    this.touch({
      ...tone,
      at,
      attack: 0.012,
      decay: long,
      duration: long + 0.05,
      from: midiToHz(degree(root, steps, octave)),
      gain,
      release: 0.2,
      sustain: 0.2,
      voice,
    })
  }

  /** What comes in under the night's tune, one after the other. */
  private under(at: number) {
    const beat = this.step % BAR
    const { depth } = this
    if (depth >= 1 && beat % 4 === 0)
      this.touch({
        at,
        attack: 0.02,
        decay: 0.7,
        duration: 0.9,
        filter: { freq: 700, type: "lowpass" },
        from: midiToHz(this.root + (beat ? 19 : 12)),
        gain: 0.06,
        release: 0.3,
        sustain: 0.1,
        voice: "bass",
        wave: "triangle",
      })
    // Only where the strings are away, so that there is still air around it.
    if (depth >= 2 && this.bar % 8 === 1) this.cello(at, 0.026)
    if (depth >= 3) this.glint(at, 0.016)
  }

  /** A second voice, low and slow. */
  private cello(at: number, gain: number) {
    const beat = this.step % BAR
    if (beat % 4 !== 0) return
    this.synth.tone({
      at,
      attack: 0.25,
      duration: this.length * 4,
      filter: { freq: 750, type: "lowpass" },
      from: midiToHz(degree(this.root, beat ? 4 : 2, -1)),
      gain,
      release: 0.5,
      vibrato: { depth: 6, rate: 5 },
      voice: "strings",
      wave: "sawtooth",
    })
  }

  /** Small and high, like frost in the light of a lamp. */
  private glint(at: number, gain: number) {
    const beat = this.step % BAR
    if (beat % 2 === 0) return
    const steps = [0, 2, 4, 7][(beat - 1) / 2] ?? 0
    this.touch({
      at,
      attack: 0.004,
      decay: 0.25,
      duration: 0.3,
      from: midiToHz(degree(this.root, steps, 1)),
      gain,
      release: 0.2,
      sustain: 0.05,
      voice: "harp",
      wave: "sine",
    })
  }

  /**
   * Tommy's tune, now that all of them know what happened. It begins with
   * little more than a pulse, and each ladle brings in more of them.
   */
  private finale(at: number) {
    const { stakes } = this
    const beat = this.step % BAR
    const clap = beat % 4 === 2
    if (beat % 2 === 0)
      this.touch(
        {
          at,
          attack: 0.005,
          decay: 0.2,
          duration: 0.24,
          filter: { freq: 700 + stakes * 200, type: "lowpass" },
          from: midiToHz(this.root + (clap ? 19 : 12)),
          gain: 0.08,
          sustain: 0.2,
          voice: "bass",
          wave: "sawtooth",
        },
        // A pulse is kept, so it is all but on the beat.
        0.004,
      )
    this.synth.noise({
      at,
      attack: 0.001,
      decay: clap ? 0.09 : 0.03,
      duration: clap ? 0.1 : 0.04,
      filter: { freq: clap ? 2200 : 6500, type: "highpass" },
      gain: clap ? 0.05 : 0.015,
      sustain: 0.1,
      voice: clap ? "clap" : "hat",
    })
    const note = this.note(TUNE)
    for (const octave of note ? (stakes >= 3 ? [0, 12] : [0]) : [])
      this.touch({
        at,
        attack: 0.01,
        decay: 0.7,
        duration: 0.8,
        from: midiToHz((note ?? 0) + octave),
        gain: (octave ? 0.04 : 0.1) * this.arc,
        release: 0.4,
        sustain: 0.2,
        voice: octave ? "clarinet" : "piano",
        wave: "triangle",
      })
    if (stakes >= 1 && this.bar % 4 > 1) this.cello(at, 0.03)
    if (stakes >= 2) this.glint(at, 0.022)
  }

  /** At dawn it is the same tune, in major and with a fifth to warm it. */
  private night(at: number, dawn = false) {
    const beat = this.step % BAR
    const chord = (dawn ? DAWN_CHORDS : CHORDS)[this.root % 12] ?? []
    const bowed = beat === 0 && BOWED.night.includes(this.bar)
    for (const [index, held] of bowed ? chord.entries() : [])
      this.synth.tone({
        at,
        attack: 1.2,
        duration: this.length * BAR,
        filter: { freq: 900, type: "lowpass" },
        from: midiToHz(held),
        // The sun has more of them playing.
        gain: (HELD[index] ?? 0.03) * (dawn ? 1.2 : 1),
        release: 1.4,
        voice: "strings",
        wave: "triangle",
      })
    if (!dawn) {
      this.under(at)
      // The four bars where the tune is away.
      if (this.bar >> 2 === 1) this.theme(at, 0.05)
    }
    const note = this.note(dawn ? DAWN : MELODY)
    if (note)
      this.touch({
        at,
        attack: 0.01,
        decay: 0.9,
        duration: 1.1,
        from: midiToHz(note),
        gain: 0.085 * this.arc,
        release: 0.5,
        sustain: 0.1,
        voice: "piano",
        wave: "triangle",
      })
  }

  /**
   * The hour after someone has been killed. A heart beats all through it, and
   * over it the strings and something thin come and go.
   */
  private uneasy(at: number) {
    const beat = this.step % BAR
    const chord = UNEASY_CHORDS[this.bar % 4] ?? []
    const bowed = beat === 0 && BOWED.uneasy.includes(this.bar)
    for (const [index, held] of bowed ? chord.entries() : [])
      this.synth.tone({
        at,
        attack: 1.4,
        duration: this.length * BAR,
        filter: { freq: 800, type: "lowpass" },
        from: midiToHz(held),
        gain: HELD[index] ?? 0.03,
        release: 1.4,
        voice: "strings",
        wave: "triangle",
      })
    // Two beats close together, and then a wait.
    if (beat < 2)
      this.touch(
        {
          at,
          attack: 0.01,
          decay: 0.35,
          duration: 0.4,
          filter: { freq: 600, type: "lowpass" },
          from: midiToHz(this.root + 12),
          gain: beat ? 0.05 : 0.085,
          release: 0.2,
          sustain: 0.1,
          voice: "bass",
          wave: "triangle",
        },
        0.006,
      )
    // A glass and its neighbour, which rub against each other.
    if (this.bar % 8 === 7 && (beat === 0 || beat === 3))
      this.synth.tone({
        at,
        attack: 0.7,
        duration: this.length * 4,
        from: midiToHz(beat ? 74 : 75),
        gain: 0.026,
        release: 1.4,
        vibrato: { depth: 5, rate: 4 },
        voice: "glass",
        wave: "sine",
      })
    // A bow that shakes, once in eight bars, and is gone when it is noticed.
    if (this.bar % 8 === 2 && beat === 4)
      this.synth.tone({
        at,
        attack: 1.5,
        duration: this.length * 4,
        from: midiToHz(81),
        gain: 0.022,
        release: 0.25,
        vibrato: { depth: 16, rate: 6 },
        voice: "tremolo",
        wave: "triangle",
      })
    // The four bars where the tune is away. Whoever it is about still plays
    // over the night's own chords, which the strings have left.
    if (this.bar >> 2 === 1) this.theme(at, 0.05, ROOTS[this.bar % 4])
    const note = this.note(UNEASY)
    if (note)
      this.touch({
        at,
        attack: 0.01,
        decay: 0.9,
        duration: 1.3,
        from: midiToHz(note),
        gain: 0.08 * this.arc,
        release: 0.6,
        sustain: 0.1,
        voice: "piano",
        wave: "triangle",
      })
  }

  /**
   * A poem to Miss S., read aloud: a harp, low and a little shy. After
   * four bars a clarinet sings Tommy's tune over it, which is where her voice
   * would be if she sang it.
   */
  private poem(at: number) {
    if (this.step % BAR === 0 && this.bar % 4 > 1)
      this.synth.tone({
        at,
        attack: 0.8,
        duration: this.length * BAR,
        from: midiToHz(this.root + 24),
        gain: 0.03,
        release: 1.2,
        voice: "strings",
        wave: "sine",
      })
    const sung = MELODY[(this.bar + 4) % MELODY.length]?.[this.step % BAR]
    if (sung)
      this.synth.tone({
        at,
        attack: 0.06,
        duration: 1,
        from: midiToHz(sung + 12),
        gain: 0.045,
        release: 0.4,
        vibrato: { depth: 8, rate: 5 },
        voice: "clarinet",
        wave: "sine",
      })
    const note = this.note(POEM)
    if (!note) return
    for (const [octave, gain] of [
      [0, 0.07],
      [12, 0.015],
    ] as const)
      this.touch(
        {
          at,
          attack: 0.004,
          decay: 0.7,
          duration: 0.8,
          from: midiToHz(note + octave),
          gain,
          release: 0.6,
          sustain: 0.05,
          voice: "harp",
          wave: "sine",
        },
        // The two strings of an octave are plucked one after the other.
        0.03,
      )
  }

  /** An open fifth, a wind, and now and then a note a long way off. */
  private ice(at: number) {
    if (this.step % BAR === 0) {
      // Every other bar, so that the wind is alone in between.
      for (const above of this.bar % 2 ? [] : [24, 31])
        this.synth.tone({
          at,
          attack: 2,
          duration: this.length * BAR,
          from: midiToHz(this.root + above),
          gain: 0.028,
          release: 2,
          voice: "bowed",
          wave: "sine",
        })
      this.synth.noise({
        at,
        attack: 2.2,
        duration: this.length * BAR,
        filter: { freq: 420, q: 1.5, to: 700, type: "bandpass" },
        gain: 0.02,
        release: 2,
      })
    }
    const note = this.note(ICE)
    if (note)
      this.synth.tone({
        at,
        attack: 0.01,
        decay: 2.2,
        duration: 2.4,
        from: midiToHz(note),
        gain: 0.06,
        release: 1.2,
        sustain: 0.04,
        vibrato: { depth: 5, rate: 4.5 },
        voice: "glass",
        wave: "sine",
      })
  }

  private trial(at: number) {
    const { stakes } = this
    const beat = this.step % BAR
    this.theme(at, 0.055)
    if (beat % 2 === 0)
      this.touch(
        {
          at,
          attack: 0.005,
          decay: 0.18,
          duration: 0.22,
          filter: { freq: 800 + stakes * 250, type: "lowpass" },
          from: midiToHz(this.root + 12),
          gain: 0.1,
          sustain: 0.2,
          voice: "bass",
          wave: "sawtooth",
        },
        0.004,
      )
    this.synth.noise({
      at,
      attack: 0.001,
      decay: 0.03,
      duration: 0.04,
      filter: { freq: 6000, type: "highpass" },
      gain: beat % 4 === 2 ? 0.05 : 0.02,
      sustain: 0.1,
      voice: "hat",
    })
    if (stakes >= 1 && (stakes >= 2 || beat % 2 === 1))
      this.touch(
        {
          at,
          attack: 0.004,
          decay: 0.12,
          duration: 0.14,
          filter: { freq: 1500, type: "lowpass" },
          from: midiToHz(this.root + 24 + (WORRY[beat] ?? 0)),
          gain: 0.045 + stakes * 0.008,
          sustain: 0.15,
          voice: "pluck",
          wave: "square",
        },
        0.006,
      )
    if (stakes >= 3 && beat === 0 && this.bar % 2 === 1)
      this.synth.tone({
        at,
        attack: 0.4,
        duration: this.length * BAR,
        from: midiToHz(this.root + 49),
        gain: 0.03,
        release: 0.3,
        vibrato: { depth: 22, rate: 6 },
        voice: "tremolo",
        wave: "triangle",
      })
  }
}
