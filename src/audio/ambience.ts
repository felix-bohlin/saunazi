import type { Season } from "../../shared/nights.ts"
import { clockHour, daylight } from "../sim/daylight.ts"
import { STOVE_X } from "../sim/layout.ts"
import type { NightState } from "../sim/types.ts"
import { panFor } from "./sfx.ts"
import { chain, filter, level, noiseBuffer, Synth } from "./synth.ts"

export type AmbienceLevels = {
  birds: number
  bonfire: number
  crackle: number
  fog: number
  rain: number
  traffic: number
  water: number
  wind: number
}

type Loop = "rain" | "traffic" | "water" | "wind"
type Spot = "bird" | "bonfire" | "crackle" | "drip" | "foghorn" | "lap"

const BIRDS: Record<Season, number> = {
  autumn: 0.35,
  lucia: 0.05,
  midsummer: 1,
  spring: 0.9,
  winter: 0.1,
}

const LOOP_GAIN: Record<Loop, number> = {
  rain: 0.2,
  traffic: 0.32,
  water: 0.16,
  wind: 0.14,
}

const clamp = (value: number) => Math.max(0, Math.min(1, value))

export const ambienceLevels = (s: NightState): AmbienceLevels => {
  const hour = clockHour(s.night, s.tick / 10)
  const day = clamp((daylight(s.night.season, hour).elevation + 0.05) / 0.25)
  const { fog, rain, snow } = s.weather
  return {
    birds: BIRDS[s.night.season] * day * (1 - rain) * (1 - snow),
    bonfire: s.tradition.bonfire ? 1 : 0,
    crackle: clamp(s.sauna.logs.length / 3),
    fog,
    rain,
    traffic: 0.45 + day * 0.55,
    water: 1,
    wind: clamp(Math.max(snow * 0.9, fog * 0.35, rain * 0.3)),
  }
}

const random = (low: number, high: number) => low + Math.random() * (high - low)

export class Ambience {
  private readonly ctx: BaseAudioContext
  private readonly loops: Record<Loop, GainNode>
  private readonly next: Record<Spot, number> = {
    bird: 0,
    bonfire: 0,
    crackle: 0,
    drip: 0,
    foghorn: 0,
    lap: 0,
  }
  private readonly synth: Synth
  private readonly targets: Record<Loop, number> = {
    rain: 0,
    traffic: 0,
    water: 0,
    wind: 0,
  }

  constructor(ctx: BaseAudioContext, out: AudioNode) {
    this.ctx = ctx
    this.synth = new Synth(ctx, out)
    const loop = (rate: number, ...nodes: [AudioNode, ...AudioNode[]]) => {
      const gain = level(ctx, 0)
      const source = ctx.createBufferSource()
      source.buffer = noiseBuffer(ctx)
      source.loop = true
      source.playbackRate.value = rate
      source.connect(chain(out, ...nodes, gain))
      source.start(0, Math.random() * 1.5)
      return gain
    }
    const wind = filter(ctx, "bandpass", 480, 0.9)
    const gust = ctx.createOscillator()
    const gustDepth = level(ctx, 260)
    gust.frequency.value = 0.07
    gust.connect(gustDepth).connect(wind.frequency)
    gust.start()
    const swell = level(ctx, 1)
    const tide = ctx.createOscillator()
    const tideDepth = level(ctx, 0.35)
    tide.frequency.value = 0.12
    tide.connect(tideDepth).connect(swell.gain)
    tide.start()
    this.loops = {
      rain: loop(1, filter(ctx, "highpass", 900), filter(ctx, "lowpass", 7000)),
      traffic: loop(0.22, filter(ctx, "lowpass", 170)),
      water: loop(0.5, filter(ctx, "lowpass", 420), swell),
      wind: loop(0.6, wind),
    }
  }

  update(levels: AmbienceLevels, active: boolean) {
    const now = this.ctx.currentTime
    const targets: Record<Loop, number> = {
      rain: levels.rain,
      traffic: levels.traffic,
      water: levels.water,
      wind: levels.wind,
    }
    for (const key of Object.keys(targets) as Loop[]) {
      const target = active ? targets[key] * LOOP_GAIN[key] : 0
      if (Math.abs(target - this.targets[key]) < 0.002) continue
      this.targets[key] = target
      this.loops[key].gain.setTargetAtTime(target, now, 0.5)
    }
    if (!active) return
    const synth = this.synth
    const due = (spot: Spot, rate: number, jitter = 0.5) => {
      if (rate <= 0 || now < this.next[spot]) return false
      this.next[spot] = now + (1 / rate) * random(1 - jitter, 1 + jitter)
      return true
    }
    if (due("lap", levels.water * 0.45))
      synth.noise({
        at: now + 0.02,
        attack: random(0.05, 0.12),
        duration: random(0.18, 0.4),
        filter: { freq: random(260, 700), q: 1.2, type: "bandpass" },
        gain: random(0.05, 0.12),
        pan: random(-0.6, 0.6),
        release: 0.25,
      })
    if (due("crackle", levels.crackle * 7, 0.9))
      synth.noise({
        at: now + 0.02,
        attack: 0.001,
        decay: 0.01,
        duration: random(0.006, 0.02),
        filter: { freq: random(1500, 4200), type: "highpass" },
        gain: random(0.02, 0.09),
        pan: panFor(STOVE_X),
        release: 0.01,
        sustain: 0.1,
      })
    if (due("bonfire", levels.bonfire * 5, 0.9))
      synth.noise({
        at: now + 0.02,
        attack: 0.001,
        decay: 0.01,
        duration: 0.015,
        filter: { freq: random(700, 1600), type: "bandpass" },
        gain: random(0.02, 0.05),
        pan: 0.2,
        release: 0.02,
        sustain: 0.1,
      })
    if (due("drip", levels.rain * 9, 0.9))
      synth.noise({
        at: now + 0.02,
        attack: 0.001,
        decay: 0.01,
        duration: 0.012,
        filter: { freq: random(2500, 6000), type: "highpass" },
        gain: random(0.01, 0.04) * levels.rain,
        pan: random(-0.7, 0.7),
        release: 0.01,
        sustain: 0.1,
      })
    if (due("bird", levels.birds * 0.12)) {
      const base = random(2600, 3600)
      const pan = random(-0.7, 0.7)
      const chirps = 2 + Math.floor(Math.random() * 3)
      for (let index = 0; index < chirps; index++)
        synth.tone({
          at: now + 0.02 + index * 0.11,
          attack: 0.005,
          duration: 0.06,
          from: base,
          gain: 0.025,
          pan,
          release: 0.02,
          to: base * random(1.2, 1.5),
        })
    }
    if (levels.fog > 0.5 && due("foghorn", 1 / 32, 0.25))
      for (const hz of [98, 147])
        synth.tone({
          at: now + 0.02,
          attack: 0.4,
          duration: 2.2,
          filter: { freq: 420, type: "lowpass" },
          from: hz,
          gain: 0.07 * levels.fog,
          pan: -0.4,
          release: 1,
          wave: "sawtooth",
        })
  }
}
