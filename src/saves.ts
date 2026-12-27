import { CHAPTERS, type Chapter } from "./chapters.ts"
import type { Crossroad, Ending } from "./paths.ts"
import { updated } from "./renamed.ts"
import type { Run } from "./tape.ts"

export const SAVE = "ladles-save"
const PAST = "ladles-past"
const SEEN = "ladles-endings"
const MARKS = "ladles-crossroads"

const read = <T>(key: string, fallback: T) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    return
  }
}

const isRun = (run: unknown): run is Run => {
  if (typeof run !== "object" || run === null) return false
  const { book, chapter, flags, looked, moves, name } = run as Partial<Run>
  return (
    Array.isArray(book) &&
    CHAPTERS.includes(chapter as Chapter) &&
    typeof flags === "object" &&
    flags !== null &&
    (looked === undefined || (typeof looked === "object" && looked !== null)) &&
    (moves === undefined || typeof moves === "string") &&
    typeof name === "string"
  )
}

/**
 * A run as it would have been saved now, or nothing if it cannot be read as
 * one. What the browser keeps can be cut short, or be from another game.
 */
const kept = (run: unknown) => {
  if (!isRun(run)) return null
  try {
    return updated(run)
  } catch {
    return null
  }
}

/** The chapter the player is in, and the ones they played before it. */
export const saved = () => kept(read<unknown>(SAVE, null))
export const save = (run: Run) => write(SAVE, run)

export const past = () => {
  const runs = read<unknown>(PAST, [])
  return Array.isArray(runs) ? runs.map(kept).filter((run) => run !== null) : []
}
export const savePast = (runs: Run[]) => write(PAST, runs)

/** Forgets the night, but not the crossroads and endings that were reached. */
export const forget = () => {
  try {
    localStorage.removeItem(SAVE)
    localStorage.removeItem(PAST)
  } catch {
    return
  }
}

const RESUME = "ladles-resume"

/** Skips the start menu the next time the page is loaded. */
export const resumeAtOnce = () => {
  try {
    sessionStorage.setItem(RESUME, "1")
  } catch {
    return
  }
}

/** Whether to go straight back into the night, which is only asked once. */
export const resumes = () => {
  try {
    const asked = sessionStorage.getItem(RESUME) !== null
    sessionStorage.removeItem(RESUME)
    return asked
  } catch {
    return false
  }
}

/** How things stood at each crossroads, to go back to. */
export const crossroads = () =>
  Object.fromEntries(
    Object.entries(read<unknown>(MARKS, {}) ?? {})
      .map(([at, run]) => [at, kept(run)] as const)
      .filter(([, run]) => run !== null),
  ) as Partial<Record<Crossroad, Run>>
export const saveCrossroad = (at: Crossroad, run: Run) =>
  write(MARKS, { ...crossroads(), [at]: run })

/** Whether the player has come to an end of the night. */
export const hasEnding = () => {
  const seen = read<unknown>(SEEN, [])
  return Array.isArray(seen) && seen.length > 0
}

/** Adds an ending to those the player has seen, and gives them all. */
export const see = (ending: Ending) => {
  const before = read<unknown>(SEEN, [])
  const seen = [
    ...new Set([
      ...(Array.isArray(before) ? (before as Ending[]) : []),
      ending,
    ]),
  ]
  write(SEEN, seen)
  return seen
}
