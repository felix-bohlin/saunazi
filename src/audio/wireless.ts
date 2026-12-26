import type { Band } from "./band.ts"
import { filter, level, midiToHz, noiseBuffer, Synth } from "./synth.ts"

/**
 * The station's own signal before it speaks: four notes down through the
 * chords the night's music begins with, on a zither. Steps of a quarter of a
 * second, and a rest where there is a zero.
 */
export const SIGNAL = [81, 77, 74, 0, 70, 0]
const STEP = 0.26

/** When each pip of the hour begins, and how long it is: three, and a long one. */
export const PIPS: [at: number, seconds: number][] = [
  [0, 0.1],
  [0.5, 0.1],
  [1, 0.1],
  [1.5, 0.5],
]

/** Seconds from when the set is tuned in to the first note of the signal. */
const WARM = 0.45

/** How much of what goes in is bent, which is what makes it a small speaker. */
const bent = () => {
  const curve = new Float32Array(257)
  for (let index = 0; index < curve.length; index++)
    curve[index] = Math.tanh(2.2 * (index / 128 - 1)) / Math.tanh(2.2)
  return curve
}

/**
 * The wireless set on the shelf. Whatever is played on it is narrow and a
 * little bent, with the hiss of the valves under it for as long as it is on.
 */
export class Wireless {
  private readonly ctx: BaseAudioContext
  private readonly synth: Synth
  private readonly hiss: GainNode
  private readonly speaker: GainNode
  private valves: AudioBufferSourceNode | null = null

  constructor(ctx: BaseAudioContext, out: AudioNode, band: Band | null) {
    this.ctx = ctx
    const speaker = level(ctx, 0)
    this.speaker = speaker
    const cone = ctx.createWaveShaper()
    cone.curve = bent()
    speaker
      .connect(filter(ctx, "highpass", 380))
      .connect(filter(ctx, "lowpass", 2900))
      .connect(cone)
      .connect(level(ctx, 0.55))
      .connect(out)
    this.synth = new Synth(ctx, speaker, band)
    this.hiss = level(ctx, 0)
    this.hiss.connect(speaker)
  }

  /** Tunes it in. On the hour there are pips after the station's signal. */
  tuneIn(pips: boolean, at = this.ctx.currentTime) {
    if (!this.valves) {
      this.valves = this.ctx.createBufferSource()
      this.valves.buffer = noiseBuffer(this.ctx)
      this.valves.loop = true
      this.valves.connect(this.hiss)
      this.valves.start(at)
    }
    this.speaker.gain.cancelScheduledValues(at)
    this.speaker.gain.setTargetAtTime(1, at, 0.02)
    this.hiss.gain.cancelScheduledValues(at)
    this.hiss.gain.setTargetAtTime(0.035, at, 0.1)
    for (const [index, midi] of SIGNAL.entries())
      if (midi)
        this.synth.tone({
          at: at + WARM + index * STEP,
          decay: 0.8,
          duration: 0.9,
          from: midiToHz(midi),
          gain: 0.2,
          release: 0.4,
          sustain: 0.1,
          voice: "zither",
          wave: "triangle",
        })
    if (!pips) return
    const after = at + WARM + SIGNAL.length * STEP + 0.3
    for (const [start, seconds] of PIPS)
      this.synth.tone({
        at: after + start,
        attack: 0.004,
        duration: seconds,
        from: 1000,
        gain: 0.1,
        release: 0.01,
      })
  }

  /** Switches it off. What it was in the middle of dies away with the valves. */
  tuneOut(at = this.ctx.currentTime) {
    this.speaker.gain.cancelScheduledValues(at)
    this.speaker.gain.setTargetAtTime(0, at, 0.12)
    this.hiss.gain.cancelScheduledValues(at)
    this.hiss.gain.setTargetAtTime(0, at, 0.15)
    const { valves } = this
    this.valves = null
    valves?.stop(at + 1)
  }
}
