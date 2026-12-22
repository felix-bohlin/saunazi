import { nightById, type NightDef } from "../../shared/nights.ts"
import { decide, type BotSkill } from "../sim/bot.ts"
import { DT } from "../sim/layout.ts"
import { createNight, step, type Replay } from "../sim/night.ts"
import type { Command, NightState, SimEvent } from "../sim/types.ts"
import {
  checkOf,
  replayLog,
  type Check,
  type GameLog,
  type Note,
} from "./log.ts"

const MAX_FRAME = 0.25
const EPSILON = 1e-9
const CHECK_EVERY = 100
const MAX_NOTES = 1000

export type Positions = Map<string, number>

export class Session {
  readonly checks: Check[] = []
  readonly commands: [number, Command][] = []
  readonly night: NightDef
  readonly notes: Note[] = []
  readonly state: NightState
  autopilot: BotSkill | null = null
  paused = false
  speed = 1
  previous: Positions = new Map()
  private accumulator = 0
  private pending: Command[] = []

  /** Rebuilds an unfinished night, or null when the log no longer replays. */
  static restore(log: GameLog, onEvents?: (events: SimEvent[]) => void) {
    if (log.auto) return null
    const { driftedAt, error, state } = replayLog(log, {
      after: (s) => onEvents?.(s.events),
    })
    if (driftedAt !== null || error || state.ended) return null
    const session = new Session(log.night, log.seed, state)
    // The last check was only added for the log, off the usual rhythm.
    session.checks.push(...log.checks.slice(0, -1))
    session.commands.push(...log.commands)
    session.notes.push(...log.notes)
    session.note("continue")
    return session
  }

  constructor(night: number, seed: number, state?: NightState) {
    const def = nightById(night)
    if (!def) throw new Error(`Unknown night ${night}`)
    this.night = def
    this.state = state ?? createNight(def, seed)
  }

  get alpha() {
    return this.accumulator / DT
  }

  queue(command: Command) {
    if (this.state.ended || this.paused) return
    this.pending.push(command)
  }

  /** Adds something the simulation does not see to the log. */
  note(text: string) {
    if (this.notes.length < MAX_NOTES) this.notes.push([this.state.tick, text])
  }

  advance(seconds: number) {
    const events: SimEvent[] = []
    if (this.paused || this.state.ended) return events
    this.accumulator += Math.min(seconds * this.speed, MAX_FRAME * this.speed)
    while (this.accumulator >= DT - EPSILON && !this.state.ended) {
      this.accumulator -= DT
      this.previous = snapshot(this.state)
      const commands = this.pending
      this.pending = []
      if (this.autopilot) {
        const command = decide(this.state, this.autopilot)
        if (command) commands.push(command)
      }
      for (const command of commands)
        this.commands.push([this.state.tick, command])
      step(this.state, commands)
      if (this.state.tick % CHECK_EVERY === 0)
        this.checks.push(checkOf(this.state))
      events.push(...this.state.events)
    }
    return events
  }

  lerp(key: string, current: number) {
    const before = this.previous.get(key)
    if (before === undefined || Math.abs(before - current) > 40) return current
    return before + (current - before) * Math.min(1, this.alpha)
  }

  replay(): Replay {
    return {
      commands: this.commands,
      night: this.night.id,
      seed: this.state.seed,
    }
  }
}

const snapshot = (s: NightState): Positions => {
  const positions: Positions = new Map()
  positions.set("host", s.host.x)
  for (const guest of s.guests) positions.set(`g${guest.id}`, guest.x)
  for (const nazi of s.nazis) positions.set(`n${nazi.id}`, nazi.x)
  if (s.tradition.tomte) positions.set("visitor", s.tradition.tomte.x)
  return positions
}
