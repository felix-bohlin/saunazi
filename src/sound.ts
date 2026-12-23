import { SFX, type SfxName } from "./audio/sfx.ts"
import { level, Synth } from "./audio/synth.ts"

export type Sound = SfxName

let context: AudioContext | null = null
let synth: Synth | null = null
let hushed = false

const MUTED = "ladles-muted"

const wasMuted = () => {
  try {
    return localStorage.getItem(MUTED) !== null
  } catch {
    return false
  }
}

let muted = wasMuted()

export const isMuted = () => muted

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

/** Silence while the story catches up, whatever the player's own setting. */
export const hush = (on: boolean) => {
  hushed = on
}

export const toggleMuted = () => {
  muted = !muted
  try {
    if (muted) localStorage.setItem(MUTED, "1")
    else localStorage.removeItem(MUTED)
  } catch {
    return muted
  }
  return muted
}

export const sfx = (name: SfxName, amount = 1, pan = 0) => {
  if (!synth || muted || hushed) return
  SFX[name](synth, synth.ctx.currentTime + 0.01, amount, pan)
}

export const siren = (seconds: number, steady = false) => {
  if (!synth || muted || hushed) return
  const at = synth.ctx.currentTime + 0.01
  const sweep = steady ? seconds : 2.4
  for (let start = 0; start < seconds; start += sweep)
    synth.tone({
      at: at + start,
      attack: 0.4,
      decay: 0.2,
      duration: sweep,
      filter: { freq: 1400, type: "lowpass" },
      from: steady ? 520 : 300,
      gain: 0.09,
      sustain: 0.9,
      to: steady ? 520 : 560,
      wave: "triangle",
    })
}

export const slam = () => {
  if (!synth || muted || hushed) return
  const at = synth.ctx.currentTime + 0.01
  synth.noise({
    at,
    attack: 0.001,
    decay: 0.16,
    duration: 0.22,
    filter: { freq: 1800, q: 0.8, type: "bandpass" },
    gain: 0.6,
    sustain: 0.1,
  })
  synth.tone({
    at,
    attack: 0.002,
    decay: 0.45,
    duration: 0.6,
    filter: { freq: 700, type: "lowpass" },
    from: 140,
    gain: 0.55,
    sustain: 0.2,
    to: 45,
    wave: "sawtooth",
  })
  for (const [index, hz] of [196, 233, 277].entries())
    synth.tone({
      at: at + 0.04 + index * 0.03,
      attack: 0.004,
      decay: 0.35,
      duration: 0.7,
      filter: { freq: 2400, type: "lowpass" },
      from: hz,
      gain: 0.12,
      sustain: 0.3,
      wave: "square",
    })
}
