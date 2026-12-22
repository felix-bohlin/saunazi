import type { NightState, SimEvent } from "../sim/types.ts"
import { Ambience, ambienceLevels } from "./ambience.ts"
import { styleFor, type Style } from "./compose.ts"
import { Music } from "./music.ts"
import {
  loadAudioSettings,
  saveAudioSettings,
  type AudioSettings,
} from "./settings.ts"
import { babble, cuesFor, SFX, type Cue, type SfxName } from "./sfx.ts"
import { level, Synth } from "./synth.ts"

export type AudioMode = "attract" | "paused" | "playing" | "results"

type Bus = "ambience" | "music" | "sfx"

const BUS: Record<Bus, number> = { ambience: 0.6, music: 0.34, sfx: 0.8 }
const GAP: Partial<Record<Cue["name"], number>> = { babble: 0.14 }
const MIN_GAP = 0.04

type Graph = {
  ambience: Ambience
  buses: Record<Bus, GainNode>
  ctx: AudioContext
  music: Music
  sfx: Synth
}

export class AudioSystem {
  private graph: Graph | null = null
  private last = new Map<string, number>()
  private levels: Record<Bus, number> = { ambience: -1, music: -1, sfx: -1 }
  private mode: AudioMode = "attract"
  settings: AudioSettings = loadAudioSettings()

  constructor() {
    const unlock = () => this.unlock()
    for (const type of ["pointerdown", "keydown", "touchend"])
      window.addEventListener(type, unlock, { capture: true, passive: true })
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void this.graph?.ctx.suspend()
      else this.unlock()
    })
    document.addEventListener(
      "click",
      (event) => {
        const target = event.target
        if (
          target instanceof Element &&
          target.closest("button:not([role=switch])")
        )
          this.play("click")
      },
      true,
    )
  }

  get state() {
    return this.graph?.ctx.state ?? "locked"
  }

  get style(): Style | null {
    return this.graph?.music.style ?? null
  }

  private unlock() {
    if (document.hidden) return
    if (!this.graph) {
      let ctx: AudioContext
      try {
        ctx = new AudioContext({ latencyHint: "interactive" })
      } catch {
        return
      }
      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -14
      compressor.ratio.value = 4
      compressor.connect(ctx.destination)
      const buses = {
        ambience: level(ctx, 0),
        music: level(ctx, 0),
        sfx: level(ctx, 0),
      }
      for (const bus of Object.values(buses)) bus.connect(compressor)
      this.graph = {
        ambience: new Ambience(ctx, buses.ambience),
        buses,
        ctx,
        music: new Music(ctx, buses.music),
        sfx: new Synth(ctx, buses.sfx),
      }
      this.applyLevels()
    }
    if (this.graph.ctx.state === "suspended") void this.graph.ctx.resume()
  }

  set(kind: keyof AudioSettings, on: boolean) {
    this.settings = { ...this.settings, [kind]: on }
    saveAudioSettings(this.settings)
    this.applyLevels()
    if (this.settings.sounds) this.play("toggle", { amount: on ? 1 : 0 })
  }

  private applyLevels() {
    const graph = this.graph
    if (!graph) return
    const { music, sounds } = this.settings
    const targets: Record<Bus, number> = {
      ambience: sounds && this.mode !== "paused" ? BUS.ambience : 0,
      music: music ? BUS.music * (this.mode === "paused" ? 0.45 : 1) : 0,
      sfx: sounds ? BUS.sfx : 0,
    }
    for (const bus of Object.keys(targets) as Bus[]) {
      if (this.levels[bus] === targets[bus]) continue
      this.levels[bus] = targets[bus]
      graph.buses[bus].gain.setTargetAtTime(
        targets[bus],
        graph.ctx.currentTime,
        0.15,
      )
    }
  }

  update(s: NightState, mode: AudioMode) {
    const graph = this.graph
    if (!graph || graph.ctx.state !== "running") return
    if (mode !== this.mode) {
      this.mode = mode
      this.applyLevels()
    }
    const before = graph.music.style
    const style = styleFor(s, graph.music.oneShot)
    if (before === "march" && style !== "march" && mode === "playing")
      this.play("scratch")
    graph.music.setStyle(style)
    if (this.settings.music)
      graph.music.schedule({ season: s.night.season, vibe: s.vibe })
    graph.ambience.update(
      ambienceLevels(s),
      this.settings.sounds && mode !== "paused",
    )
  }

  events(events: SimEvent[], s: NightState) {
    if (!this.graph || this.mode !== "playing" || !this.settings.sounds) return
    for (const event of events) {
      if (event.type === "tradition" && event.phase === "song")
        this.graph.music.play("drinking")
      for (const cue of cuesFor(event, s)) this.cue(cue)
    }
  }

  results(stars: number, ended: NightState["ended"]) {
    if (!this.settings.sounds) return
    this.play(ended === "vibe" ? "sad" : "closing")
    for (let index = 0; index < stars; index++)
      this.play("star", { amount: index, delay: 1.2 + index * 0.35 })
    if (stars === 3) this.play("fanfare", { delay: 2.4 })
  }

  private play(
    name: SfxName,
    options: { amount?: number; delay?: number; pan?: number } = {},
  ) {
    this.cue({ amount: options.amount, name, pan: options.pan }, options.delay)
  }

  private cue(cue: Cue, delay = 0) {
    const graph = this.graph
    if (!graph || graph.ctx.state !== "running" || !this.settings.sounds) return
    const now = graph.ctx.currentTime
    const key = cue.name === "babble" ? `babble.${cue.voice}` : cue.name
    if (delay === 0) {
      if (now - (this.last.get(key) ?? -1) < (GAP[cue.name] ?? MIN_GAP)) return
      this.last.set(key, now)
    }
    const at = now + 0.01 + delay
    if (cue.name === "babble")
      babble(graph.sfx, at, cue.voice ?? "guest", cue.pan ?? 0)
    else SFX[cue.name](graph.sfx, at, cue.amount ?? 0, cue.pan ?? 0)
  }
}
