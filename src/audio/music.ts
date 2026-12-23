import { midiToHz, type Synth } from "./synth.ts"

export type Mood = "none" | "night" | "trial"

/** Steps in a bar, and bars before it all comes round again. */
const BAR = 8
const BARS = 4
const AHEAD = 0.35

/** The root of each bar: D, B flat, G and A, as low as they go. */
const ROOTS = [38, 34, 31, 33]

/** The night's melody, over four bars. A dash is a rest. */
const MELODY = [
  [62, 0, 0, 65, 0, 0, 69, 0],
  [0, 0, 67, 0, 65, 0, 0, 0],
  [62, 0, 0, 58, 0, 0, 67, 0],
  [0, 0, 64, 0, 61, 0, 0, 0],
]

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
      if (this.mood === "night") this.night(this.at)
      else this.trial(this.at)
      this.at += this.length
      this.step = (this.step + 1) % (BAR * BARS)
    }
  }

  /** Seconds in a step. */
  private get length() {
    return this.mood === "night" ? 0.46 : 0.3 - this.stakes * 0.035
  }

  private get root() {
    return ROOTS[Math.floor(this.step / BAR)] ?? 38
  }

  private night(at: number) {
    const beat = this.step % BAR
    // The octave above is for phones, which cannot play the low one.
    for (const octave of beat === 0 ? [12, 24] : [])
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
    const note = MELODY[Math.floor(this.step / BAR)]?.[beat]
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
