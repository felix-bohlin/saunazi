import { SFX, type SfxName } from "../../audio/sfx.ts"
import { level, midiToHz, Synth } from "../../audio/synth.ts"

let context: AudioContext | null = null
let synth: Synth | null = null
let muted = false

export const unlockSound = () => {
  if (context) {
    if (context.state === "suspended") void context.resume()
    return
  }
  try {
    context = new AudioContext({ latencyHint: "interactive" })
  } catch {
    return
  }
  const out = level(context, 0.8)
  out.connect(context.destination)
  synth = new Synth(context, out)
}

export const toggleMuted = () => {
  muted = !muted
  return muted
}

export const sfx = (name: SfxName, amount = 1, pan = 0) => {
  if (!synth || muted) return
  SFX[name](synth, synth.ctx.currentTime + 0.01, amount, pan)
}

export const sting = (good: boolean) => {
  if (!synth || muted) return
  const at = synth.ctx.currentTime + 0.01
  synth.noise({
    at,
    attack: 0.001,
    decay: 0.14,
    duration: 0.2,
    filter: { freq: 2200, q: 0.7, type: "bandpass" },
    gain: 0.55,
    sustain: 0.1,
  })
  synth.tone({
    at,
    attack: 0.002,
    decay: 0.4,
    duration: 0.55,
    filter: { freq: 900, type: "lowpass" },
    from: 120,
    gain: 0.5,
    sustain: 0.2,
    to: 50,
    wave: "sawtooth",
  })
  for (const midi of good ? [72, 76, 79, 84] : [61, 64, 67, 70])
    synth.tone({
      at: at + 0.03,
      attack: 0.004,
      decay: 0.3,
      duration: 0.6,
      filter: { freq: 3200, type: "lowpass" },
      from: midiToHz(midi),
      gain: 0.1,
      sustain: 0.35,
      wave: "square",
    })
}
