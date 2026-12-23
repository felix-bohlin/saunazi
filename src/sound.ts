import { Music, type Mood } from "./audio/music.ts"
import { SFX, type SfxName } from "./audio/sfx.ts"
import { level, Synth } from "./audio/synth.ts"

export type Sound = SfxName

let context: AudioContext | null = null
let synth: Synth | null = null
let music: Music | null = null
let mood: Mood = "none"
let stakes = 0
let hushed = false

const MUTED = "ladles-muted"
const NO_MUSIC = "ladles-no-music"

const was = (key: string) => {
  try {
    return localStorage.getItem(key) !== null
  } catch {
    return false
  }
}

const note = (key: string, on: boolean) => {
  try {
    if (on) localStorage.setItem(key, "1")
    else localStorage.removeItem(key)
  } catch {
    return
  }
}

let muted = was(MUTED)
let noMusic = was(NO_MUSIC)

export const isMuted = () => muted
export const hasMusic = () => !noMusic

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
  music = new Music(synth, () => !muted && !noMusic && !hushed)
  music.play(mood, stakes)
}

// A phone goes on playing for a page that is out of sight, unless it is told.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) void context?.suspend()
  else void context?.resume()
})

/** What to play. In a trial, the `at` stake says how tense it is, up to 3. */
export const playMusic = (next: Mood, at = 0) => {
  mood = next
  stakes = at
  music?.play(next, at)
}

/** Silence while the story catches up, whatever the player's own setting. */
export const hush = (on: boolean) => {
  hushed = on
}

export const toggleMuted = () => {
  muted = !muted
  note(MUTED, muted)
  return muted
}

export const toggleMusic = () => {
  noMusic = !noMusic
  note(NO_MUSIC, noMusic)
  return !noMusic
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
