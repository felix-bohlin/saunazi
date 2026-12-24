import { midiToHz, type Synth } from "./synth.ts"

/**
 * `ice` is for being alone out there, `poem` for what Attila wrote, and `dawn`
 * for the Thursday after, if it turned out well.
 */
export type Mood = "dawn" | "ice" | "none" | "night" | "poem" | "trial"

/** What has a melody rather than a pulse. */
type Air = Exclude<Mood, "none" | "trial">

type Bar = { notes: number[]; root: number }

type Song = {
  bars: Bar[]
  /** How loud the melody is, and how long each note rings, in seconds. */
  gain: number
  ring: number
  /** Seconds in a step. */
  step: number
  /** Plays the chord under the melody, a note at a time. */
  strums?: boolean
  wave: OscillatorType
}

const AHEAD = 0.35
/** Steps in a bar of the trial. */
const BAR = 8

/** D, B flat, G and A, as low as they go. */
const ROOTS = [38, 34, 31, 33]

const rest = (steps: number) => Array.from({ length: steps }, () => 0)
const song = (roots: number[], notes: number[][]) =>
  roots.map((root, index) => ({ notes: notes[index] ?? rest(BAR), root }))

/** The night's melody, over four bars. A zero is a rest. */
const NIGHT = song(ROOTS, [
  [62, 0, 0, 65, 0, 0, 69, 0],
  [0, 0, 67, 0, 65, 0, 0, 0],
  [62, 0, 0, 58, 0, 0, 67, 0],
  [0, 0, 64, 0, 61, 0, 0, 0],
])

/** What the night answers itself with, so that it does not go in circles. */
const REPLY = song(
  [29, 36, 31, 33],
  [
    [69, 0, 0, 0, 72, 0, 0, 0],
    [0, 0, 70, 0, 67, 0, 0, 0],
    [70, 0, 0, 67, 0, 0, 62, 0],
    [0, 0, 64, 0, 0, 0, 0, 0],
  ],
)

/** Now and then only the chords, for the stove and the ice to be heard. */
const REST = song(ROOTS, [])

const SONGS: Record<Air, Song> = {
  // The same tune as the night's, but the sun has come up on it.
  dawn: {
    bars: [
      ...song(
        [38, 31, 33, 38],
        [
          [62, 0, 0, 66, 0, 0, 69, 0],
          [0, 0, 71, 0, 69, 0, 0, 0],
          [67, 0, 0, 64, 0, 0, 69, 0],
          [0, 0, 66, 0, 62, 0, 0, 0],
        ],
      ),
      ...song(
        [35, 31, 33, 38],
        [
          [66, 0, 0, 69, 0, 0, 74, 0],
          [0, 0, 71, 0, 0, 0, 0, 0],
          [73, 0, 0, 69, 0, 0, 64, 0],
          [66, 0, 0, 0, 0, 0, 0, 0],
        ],
      ),
    ],
    gain: 0.09,
    ring: 1.1,
    step: 0.42,
    wave: "triangle",
  },
  // Out on the ice there is almost nothing.
  ice: {
    bars: song(
      [38, 34, 38, 33],
      [
        [0, 0, 81, 0, 0, 0, 0, 0],
        [0, 0, 0, 77, 0, 0, 0, 0],
        [0, 0, 76, 0, 0, 74, 0, 0],
        rest(BAR),
      ],
    ),
    gain: 0.06,
    ring: 2.6,
    step: 0.62,
    wave: "sine",
  },
  night: {
    bars: [...NIGHT, ...REST, ...NIGHT, ...REPLY],
    gain: 0.09,
    ring: 1.1,
    step: 0.46,
    wave: "triangle",
  },
  // A waltz on a music box, for hundreds of Thursdays.
  poem: {
    bars: [
      { notes: [69, 0, 0, 72, 0, 69], root: 29 },
      { notes: [65, 0, 0, 0, 0, 0], root: 38 },
      { notes: [70, 0, 69, 65, 0, 62], root: 34 },
      { notes: [67, 0, 0, 0, 0, 0], root: 36 },
      { notes: [69, 0, 0, 72, 0, 77], root: 29 },
      { notes: [76, 0, 74, 0, 0, 0], root: 38 },
      { notes: [70, 0, 0, 67, 0, 64], root: 36 },
      { notes: [65, 0, 0, 0, 0, 0], root: 29 },
    ],
    gain: 0.075,
    ring: 1.4,
    step: 0.34,
    strums: true,
    wave: "sine",
  },
}

/** Two notes that sit too close together, for those who are lying. */
const WORRY = [0, 1, 0, 7, 0, 1, 0, 6]

/**
 * The music of the night, made as it goes. A trial has a pulse, which gets
 * faster and closer the more is at stake.
 */
export class Music {
  private synth: Synth
  private readonly awake: () => boolean
  private mood: Mood = "none"
  private stakes = 0
  private at = 0
  private step = 0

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
      else this.air(SONGS[this.mood], this.at)
    }
  }

  private air({ bars, gain, ring, step, strums, wave }: Song, at: number) {
    let beat = this.step
    let bar = 0
    while (beat >= bars[bar]!.notes.length) {
      beat -= bars[bar]!.notes.length
      bar = (bar + 1) % bars.length
    }
    const { notes, root } = bars[bar]!
    // The octave above is for phones, which cannot play the low one.
    for (const octave of beat === 0 ? [12, 24] : [])
      this.synth.tone({
        at,
        attack: strums ? 0.3 : 1.2,
        duration: step * notes.length,
        filter: { freq: 900, type: "lowpass" },
        from: midiToHz(root + octave),
        gain: 0.05,
        release: 1.4,
        wave: "triangle",
      })
    const strum = strums && beat % 3 ? root + (beat % 3 === 1 ? 31 : 36) : 0
    for (const [note, loud] of [
      [notes[beat] ?? 0, gain],
      [strum, 0.022],
    ] as const)
      if (note)
        this.synth.tone({
          at,
          attack: 0.01,
          decay: ring * 0.8,
          duration: ring,
          from: midiToHz(note),
          gain: loud,
          release: 0.5,
          sustain: 0.1,
          wave,
        })
    this.at += step
    this.step =
      bar === bars.length - 1 && beat === notes.length - 1 ? 0 : this.step + 1
  }

  private trial(at: number) {
    const { stakes } = this
    const beat = this.step % BAR
    const root = ROOTS[Math.floor(this.step / BAR)] ?? 38
    const length = 0.3 - stakes * 0.035
    if (beat % 2 === 0)
      this.synth.tone({
        at,
        attack: 0.005,
        decay: 0.18,
        duration: 0.22,
        filter: { freq: 800 + stakes * 250, type: "lowpass" },
        from: midiToHz(root + 12),
        gain: 0.1,
        sustain: 0.2,
        wave: "sawtooth",
      })
    this.synth.noise({
      at,
      attack: 0.001,
      decay: 0.03,
      duration: 0.04,
      filter: { freq: 6000, type: "highpass" },
      gain: beat % 4 === 2 ? 0.05 : 0.02,
      sustain: 0.1,
    })
    if (stakes >= 1 && (stakes >= 2 || beat % 2 === 1))
      this.synth.tone({
        at,
        attack: 0.004,
        decay: 0.12,
        duration: 0.14,
        filter: { freq: 1500, type: "lowpass" },
        from: midiToHz(root + 24 + (WORRY[beat] ?? 0)),
        gain: 0.045 + stakes * 0.008,
        sustain: 0.15,
        wave: "square",
      })
    if (stakes >= 3 && beat === 0)
      this.synth.tone({
        at,
        attack: 0.4,
        duration: length * BAR,
        from: midiToHz(root + 49),
        gain: 0.03,
        release: 0.3,
        vibrato: { depth: 22, rate: 6 },
        wave: "triangle",
      })
    this.at += length
    this.step = (this.step + 1) % (BAR * ROOTS.length)
  }
}
