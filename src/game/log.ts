import { nightById } from "../../shared/nights.ts"
import { createNight, step } from "../sim/night.ts"
import type { Command, NightState } from "../sim/types.ts"
import type { Session } from "./session.ts"

const VERSION = 1

/** Tick, rng state, score and vibe: enough to notice a replay drifting. */
export type Check = [number, number, number, number]
export type Note = [number, string]

export type GameLog = {
  auto: boolean
  build: string
  checks: Check[]
  commands: [number, Command][]
  device: string
  night: number
  notes: Note[]
  seed: number
  speed: number
  tick: number
  version: number
}

const TOLERANCE = 1e-6

/** Math.sin may differ in the last bits between browsers, so allow for that. */
const matches = (a: Check, b: Check) =>
  a.every((value, index) => Math.abs(value - (b[index] ?? NaN)) <= TOLERANCE)

export const checkOf = (s: NightState): Check => [
  s.tick,
  s.rng.state,
  s.score,
  s.vibe,
]

export const formatLog = (session: Session, build: string, device: string) => {
  const s = session.state
  const log: GameLog = {
    auto: session.autopilot !== null,
    build,
    checks: [...session.checks, checkOf(s)],
    commands: session.commands,
    device,
    night: session.night.id,
    notes: session.notes,
    seed: s.seed,
    speed: session.speed,
    tick: s.tick,
    version: VERSION,
  }
  const summary = [
    "Saunazi log",
    `night ${log.night}`,
    `${(s.tick / 10).toFixed(1)}s`,
    `score ${Math.round(s.score)}`,
    `vibe ${Math.round(s.vibe)}`,
    s.ended ? `ended: ${s.ended}` : "not finished",
  ].join(" | ")
  return `${summary}\n${JSON.stringify(log)}\n`
}

export const parseLog = (text: string): GameLog => {
  const start = text.indexOf("{")
  const end = text.lastIndexOf("}")
  if (start < 0 || end < start) throw new Error("No log found in the text")
  // Raw line breaks never occur in the JSON, so any here came from wrapping.
  const log = JSON.parse(
    text.slice(start, end + 1).replace(/[\r\n]+/g, ""),
  ) as GameLog
  if (log.version !== VERSION)
    throw new Error(`Unsupported log version ${log.version}`)
  return log
}

export type ReplayResult = {
  driftedAt: number | null
  error: unknown
  state: NightState
}

export type ReplayVisitor = {
  after?: (s: NightState) => void
  before?: (s: NightState, commands: Command[]) => void
}

export const replayLog = (
  log: GameLog,
  visitor: ReplayVisitor = {},
): ReplayResult => {
  const def = nightById(log.night)
  if (!def) throw new Error(`Unknown night ${log.night}`)
  const state = createNight(def, log.seed)
  const checks = new Map(log.checks.map((check) => [check[0], check]))
  // A command that crashed the game was logged before its tick was counted.
  const end = Math.max(log.tick, (log.commands.at(-1)?.[0] ?? -1) + 1)
  let driftedAt: number | null = null
  let index = 0
  while (state.tick < end && !state.ended) {
    const due: Command[] = []
    for (; log.commands[index]?.[0] === state.tick; index++)
      due.push(log.commands[index]![1])
    visitor.before?.(state, due)
    try {
      step(state, due)
    } catch (error) {
      return { driftedAt, error, state }
    }
    visitor.after?.(state)
    const check = checks.get(state.tick)
    if (check && !matches(checkOf(state), check)) driftedAt ??= state.tick
  }
  if (state.tick < log.tick) driftedAt ??= state.tick
  return { driftedAt, error: null, state }
}
