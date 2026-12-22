import {
  composeBar,
  ONE_SHOT_BARS,
  STEPS,
  STYLES,
  type Mood,
  type Note,
  type Style,
} from "./compose.ts"
import { playVoice } from "./instruments.ts"
import { chain, filter, level, Synth } from "./synth.ts"

const LOOKAHEAD = 0.25

export class Music {
  private bar = 0
  private readonly choir: Synth
  private readonly ctx: BaseAudioContext
  private readonly gramophone: Synth
  private notes: Note[] = []
  private oneShotLeft = 0
  private readonly plain: Synth
  private step = 0
  private current: Style = "chill"
  private time = 0
  oneShot: Style | null = null

  constructor(ctx: BaseAudioContext, out: AudioNode) {
    this.ctx = ctx
    this.plain = new Synth(ctx, out)
    this.gramophone = new Synth(
      ctx,
      chain(
        out,
        filter(ctx, "highpass", 380),
        filter(ctx, "peaking", 1500, 1, 7),
        filter(ctx, "lowpass", 3200),
        level(ctx, 1.5),
      ),
    )
    const formants = level(ctx, 1)
    for (const [frequency, q, gain] of [
      [720, 3, 2.2],
      [1150, 4, 1.6],
      [2600, 3, 0.5],
    ] as const)
      chain(
        out,
        formants,
        filter(ctx, "bandpass", frequency, q),
        level(ctx, gain),
      )
    formants.connect(level(ctx, 0.25)).connect(out)
    this.choir = new Synth(ctx, formants)
  }

  get style() {
    return this.current
  }

  play(style: keyof typeof ONE_SHOT_BARS) {
    this.oneShot = style
    this.oneShotLeft = ONE_SHOT_BARS[style]
  }

  setStyle(style: Style) {
    if (style === this.current) return
    this.current = style
    this.bar = 0
    this.step = 0
  }

  private synthFor(note: Note) {
    if (STYLES[this.current].gramophone) return this.gramophone
    return note.voice === "choir" ? this.choir : this.plain
  }

  schedule(mood: Mood) {
    const now = this.ctx.currentTime
    if (this.time <= now) this.time = now + 0.03
    while (this.time < now + LOOKAHEAD) {
      const { swing, tempo } = STYLES[this.current]
      const stepSeconds = 60 / tempo / 4
      if (this.step === 0)
        this.notes = composeBar(this.current, this.bar, mood, Math.random)
      const offset = this.step % 2 === 1 ? swing * stepSeconds : 0
      for (const note of this.notes)
        if (note.step === this.step)
          playVoice(
            this.synthFor(note),
            note.voice,
            note.midi,
            Math.max(now, this.time + offset + (Math.random() - 0.5) * 0.01),
            note.steps * stepSeconds,
            note.velocity,
          )
      this.time += stepSeconds
      this.step = (this.step + 1) % STEPS
      if (this.step === 0) {
        this.bar++
        if (this.oneShot === this.current && --this.oneShotLeft <= 0)
          this.oneShot = null
      }
    }
  }
}
