import { midiToHz, type Synth } from "./synth.ts"

export type Mood = "none" | "night" | "trial" | "poem" | "ice" | "dawn"

/** Steps in a bar, and bars before it all comes round again. */
const BAR = 8
const BARS = 16
const AHEAD = 0.35

/** The root of each bar: D, B flat, G and A, as low as they go. */
const ROOTS = [38, 34, 31, 33]

/** The night's, which turns to F and C the last time round. */
const NIGHT_ROOTS = [...ROOTS, ...ROOTS, ...ROOTS, 29, 36, 31, 33]

/** The night's tune, over four bars. A zero is a rest. */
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
  [74, 0, 77, 0, 81, 0, 77, 0],
  [70, 0, 74, 0, 77, 0, 74, 0],
  [67, 0, 70, 0, 74, 0, 79, 0],
  [69, 0, 73, 0, 76, 0, 0, 0],
]

/** A few notes far apart, for a wide and empty ice. */
const ICE = [
  [0, 0, 0, 81, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 77, 0, 0],
  [0, 0, 74, 0, 0, 0, 0, 82],
  [0, 0, 0, 0, 76, 0, 0, 0],
]

/** Seconds in a step. A trial's is worked out from what is at stake. */
const LENGTH = { dawn: 0.5, ice: 0.62, night: 0.46, none: 0.46, poem: 0.4 }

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
      else if (this.mood === "poem") this.poem(this.at)
      else if (this.mood === "ice") this.ice(this.at)
      else this.night(this.at, this.mood === "dawn")
      this.at += this.length
      this.step = (this.step + 1) % (BAR * BARS)
    }
  }

  /** Seconds in a step. */
  private get length() {
    return this.mood === "trial" ? 0.3 - this.stakes * 0.035 : LENGTH[this.mood]
  }

  private get root() {
    const roots =
      this.mood === "dawn"
        ? DAWN_ROOTS
        : this.mood === "night"
          ? NIGHT_ROOTS
          : ROOTS
    return roots[Math.floor(this.step / BAR) % roots.length] ?? 38
  }

  private note(bars: number[][]) {
    return bars[Math.floor(this.step / BAR) % bars.length]?.[this.step % BAR]
  }

  /** At dawn it is the same tune, in major and with a fifth to warm it. */
  private night(at: number, dawn = false) {
    const beat = this.step % BAR
    // The octave above is for phones, which cannot play the low one.
    for (const octave of beat === 0 ? (dawn ? [12, 19, 24] : [12, 24]) : [])
      this.synth.tone({
        at,
        attack: 1.2,
        duration: this.length * BAR,
        filter: { freq: 900, type: "lowpass" },
        from: midiToHz(this.root + octave),
        gain: 0.05,
        release: 1.4,
        wave: "triangle",
      })
    const note = this.note(dawn ? DAWN : MELODY)
    if (note)
      this.synth.tone({
        at,
        attack: 0.01,
        decay: 0.9,
        duration: 1.1,
        from: midiToHz(note),
        gain: 0.09,
        release: 0.5,
        sustain: 0.1,
        wave: "triangle",
      })
  }

  /** A music box: short, high and a little shy. */
  private poem(at: number) {
    if (this.step % BAR === 0)
      this.synth.tone({
        at,
        attack: 0.8,
        duration: this.length * BAR,
        from: midiToHz(this.root + 24),
        gain: 0.03,
        release: 1.2,
        wave: "sine",
      })
    const note = this.note(POEM)
    if (!note) return
    for (const [octave, gain] of [
      [0, 0.07],
      [12, 0.015],
    ] as const)
      this.synth.tone({
        at,
        attack: 0.004,
        decay: 0.7,
        duration: 0.8,
        from: midiToHz(note + octave),
        gain,
        release: 0.6,
        sustain: 0.05,
        wave: "sine",
      })
  }

  /** An open fifth, a wind, and now and then a note a long way off. */
  private ice(at: number) {
    if (this.step % BAR === 0) {
      for (const above of [24, 31])
        this.synth.tone({
          at,
          attack: 2,
          duration: this.length * BAR,
          from: midiToHz(this.root + above),
          gain: 0.028,
          release: 2,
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
        wave: "sine",
      })
  }

  private trial(at: number) {
    const { stakes } = this
    const beat = this.step % BAR
    if (beat % 2 === 0)
      this.synth.tone({
        at,
        attack: 0.005,
        decay: 0.18,
        duration: 0.22,
        filter: { freq: 800 + stakes * 250, type: "lowpass" },
        from: midiToHz(this.root + 12),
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
        from: midiToHz(this.root + 24 + (WORRY[beat] ?? 0)),
        gain: 0.045 + stakes * 0.008,
        sustain: 0.15,
        wave: "square",
      })
    if (stakes >= 3 && beat === 0)
      this.synth.tone({
        at,
        attack: 0.4,
        duration: this.length * BAR,
        from: midiToHz(this.root + 49),
        gain: 0.03,
        release: 0.3,
        vibrato: { depth: 22, rate: 6 },
        wave: "triangle",
      })
  }
}
