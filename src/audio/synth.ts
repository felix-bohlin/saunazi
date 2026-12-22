export type Filter = {
  freq: number
  q?: number
  to?: number
  type: BiquadFilterType
}

type Shape = {
  at: number
  attack?: number
  decay?: number
  duration: number
  filter?: Filter
  gain: number
  pan?: number
  release?: number
  sustain?: number
}

export type ToneOptions = Shape & {
  detune?: number
  from: number
  to?: number
  vibrato?: { depth: number; rate: number }
  wave?: OscillatorType
}

export type NoiseOptions = Shape & { rate?: number }

const FLOOR = 0.0001
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>()

export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export const noiseBuffer = (ctx: BaseAudioContext) => {
  let buffer = noiseBuffers.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let index = 0; index < data.length; index++)
      data[index] = Math.random() * 2 - 1
    noiseBuffers.set(ctx, buffer)
  }
  return buffer
}

const envelope = (param: AudioParam, shape: Shape) => {
  const {
    at,
    attack = 0.005,
    decay,
    duration,
    gain,
    release = 0.05,
    sustain = 1,
  } = shape
  const peak = Math.max(FLOOR, gain)
  const held = Math.max(FLOOR, peak * sustain)
  param.setValueAtTime(FLOOR, at)
  param.linearRampToValueAtTime(peak, at + attack)
  if (decay !== undefined)
    param.exponentialRampToValueAtTime(
      held,
      at + attack + Math.min(decay, Math.max(0.001, duration - attack)),
    )
  const releaseAt = Math.max(at + attack, at + duration)
  param.setValueAtTime(decay === undefined ? peak : held, releaseAt)
  param.exponentialRampToValueAtTime(FLOOR, releaseAt + release)
  return releaseAt + release
}

export const chain = (
  out: AudioNode,
  first: AudioNode,
  ...rest: AudioNode[]
) => {
  let tail = first
  for (const node of rest) {
    tail.connect(node)
    tail = node
  }
  tail.connect(out)
  return first
}

export const filter = (
  ctx: BaseAudioContext,
  type: BiquadFilterType,
  frequency: number,
  q = 0.7,
  gain = 0,
) => {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.Q.value = q
  node.gain.value = gain
  return node
}

export const level = (ctx: BaseAudioContext, value: number) => {
  const node = ctx.createGain()
  node.gain.value = value
  return node
}

export class Synth {
  readonly ctx: BaseAudioContext
  readonly out: AudioNode

  constructor(ctx: BaseAudioContext, out: AudioNode) {
    this.ctx = ctx
    this.out = out
  }

  private route(shape: Shape) {
    const ctx = this.ctx
    const gain = ctx.createGain()
    gain.gain.value = 0
    let tail: AudioNode = gain
    if (shape.filter) {
      const { freq, q = 0.7, to, type } = shape.filter
      const biquad = ctx.createBiquadFilter()
      biquad.type = type
      biquad.Q.value = q
      biquad.frequency.setValueAtTime(freq, shape.at)
      if (to !== undefined)
        biquad.frequency.exponentialRampToValueAtTime(
          to,
          shape.at + Math.max(0.01, shape.duration),
        )
      tail.connect(biquad)
      tail = biquad
    }
    if (shape.pan) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = Math.max(-1, Math.min(1, shape.pan))
      tail.connect(panner)
      tail = panner
    }
    tail.connect(this.out)
    const last = tail
    return {
      cleanup: () => {
        gain.disconnect()
        if (last !== gain) last.disconnect()
      },
      gain,
    }
  }

  tone(options: ToneOptions) {
    const ctx = this.ctx
    const osc = ctx.createOscillator()
    osc.type = options.wave ?? "sine"
    osc.frequency.setValueAtTime(options.from, options.at)
    if (options.to !== undefined)
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(1, options.to),
        options.at + Math.max(0.01, options.duration),
      )
    if (options.detune) osc.detune.value = options.detune
    const { cleanup, gain } = this.route(options)
    const end = envelope(gain.gain, options)
    osc.connect(gain)
    let lfo: OscillatorNode | null = null
    if (options.vibrato) {
      lfo = ctx.createOscillator()
      const depth = ctx.createGain()
      lfo.frequency.value = options.vibrato.rate
      depth.gain.value = options.vibrato.depth
      lfo.connect(depth).connect(osc.detune)
      lfo.start(options.at)
      lfo.stop(end + 0.02)
    }
    osc.start(options.at)
    osc.stop(end + 0.02)
    osc.addEventListener("ended", () => {
      osc.disconnect()
      lfo?.disconnect()
      cleanup()
    })
    return end
  }

  noise(options: NoiseOptions) {
    const source = this.ctx.createBufferSource()
    source.buffer = noiseBuffer(this.ctx)
    source.loop = true
    source.playbackRate.value = options.rate ?? 1
    const { cleanup, gain } = this.route(options)
    const end = envelope(gain.gain, options)
    source.connect(gain)
    source.start(options.at, Math.random() * 1.5)
    source.stop(end + 0.02)
    source.addEventListener("ended", () => {
      source.disconnect()
      cleanup()
    })
    return end
  }
}
