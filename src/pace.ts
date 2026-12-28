export type TextSpeed = "calm" | "fast" | "instant" | "normal"

export const TEXT_SPEEDS: readonly TextSpeed[] = [
  "calm",
  "normal",
  "fast",
  "instant",
]

type Pace = {
  /** How much longer than usual a line stays up once it has been said. */
  linger: number
  /** How much longer than usual there is between the letters. */
  wait: number
}

const PACES: Record<TextSpeed, Pace> = {
  calm: { linger: 1.6, wait: 1.6 },
  fast: { linger: 0.65, wait: 0.5 },
  // A silence is still a silence, so what is between two of them comes at once.
  instant: { linger: 0.8, wait: 0 },
  normal: { linger: 1, wait: 1 },
}

const SPEED = "ladles-text-speed"
const TURNS = "ladles-turns-itself"
const SKIPS = "ladles-skips-ahead"

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // storage may be full or unavailable
  }
}

const isSpeed = (value: unknown): value is TextSpeed =>
  TEXT_SPEEDS.includes(value as TextSpeed)

const kept = read(SPEED)
let speed: TextSpeed = isSpeed(kept) ? kept : "normal"
let turns = read(TURNS) !== null
let skips = read(SKIPS) !== null

export const textSpeed = () => speed

export const setTextSpeed = (next: TextSpeed) => {
  speed = next
  write(SPEED, next === "normal" ? null : next)
}

/** Whether a line that has been read makes way for the next by itself. */
export const turnsItself = () => turns

export const setTurnsItself = (on: boolean) => {
  turns = on
  write(TURNS, on ? "1" : null)
}

/** Whether the player wants the button to skip ahead. */
export const skipsAhead = () => skips

export const setSkipsAhead = (on: boolean) => {
  skips = on
  write(SKIPS, on ? "1" : null)
}

/** Milliseconds between two letters, and the same for a line said slowly. */
const TICK = 28
const SLOW_TICK = 70

export type Typing = {
  /** Whether all that is before the next silence comes at once. */
  atOnce: boolean
  /** Milliseconds between two steps. */
  tick: number
  /** Steps between two movements of the mouth, which keeps its own pace. */
  voiced: number
}

/** How a line is written out. */
export const typingAt = (at: TextSpeed, slow: boolean): Typing => {
  const { wait } = PACES[at]
  if (!wait) return { atOnce: true, tick: TICK, voiced: 3 }
  return {
    atOnce: false,
    tick: (slow ? SLOW_TICK : TICK) * wait,
    voiced: Math.max(1, Math.round(3 / wait)),
  }
}

/** Milliseconds a page that has been written out stays, for it to be read. */
export const restFor = (at: TextSpeed, text: string) =>
  (900 + text.length * 45) * PACES[at].linger
