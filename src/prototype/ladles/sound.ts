import { SFX, type SfxName } from "../../audio/sfx.ts"
import { level, Synth } from "../../audio/synth.ts"

export type Sound = SfxName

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

export const siren = (seconds: number, steady = false) => {
  if (!synth || muted) return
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
