import { CHAPTERS } from "./chapters.ts"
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

/** The chapter the player is in, and the ones they played before it. */
export const saved = () => {
  const run = read<Run | null>(SAVE, null)
  return run && CHAPTERS.includes(run.chapter) ? updated(run) : null
}
export const save = (run: Run) => write(SAVE, run)

export const past = () => read<Run[]>(PAST, []).map(updated)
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
    Object.entries(read<Partial<Record<Crossroad, Run>>>(MARKS, {})).map(
      ([at, run]) => [at, updated(run)],
    ),
  ) as Partial<Record<Crossroad, Run>>
export const saveCrossroad = (at: Crossroad, run: Run) =>
  write(MARKS, { ...crossroads(), [at]: run })

/** Adds an ending to those the player has seen, and gives them all. */
export const see = (ending: Ending) => {
  const seen = [...new Set([...read<Ending[]>(SEEN, []), ending])]
  write(SEEN, seen)
  return seen
}

const CARRIED = [SAVE, PAST, SEEN, MARKS]
const PACKED = "BASTU-"

const through = async (
  bytes: Uint8Array<ArrayBuffer>,
  by: CompressionStream | DecompressionStream,
) =>
  new Uint8Array(
    await new Response(
      new Blob([bytes]).stream().pipeThrough(by),
    ).arrayBuffer(),
  )

/** The night and what has been seen, as text to take to another browser. */
export const pack = async () => {
  const kept = Object.fromEntries(CARRIED.map((key) => [key, read(key, null)]))
  const bytes = await through(
    new TextEncoder().encode(JSON.stringify(kept)),
    new CompressionStream("deflate-raw"),
  )
  return (
    PACKED +
    btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
  )
}

const isRun = (value: unknown) => {
  const run = value as Partial<Run> | null
  return (
    !!run &&
    CHAPTERS.includes(run.chapter!) &&
    Array.isArray(run.book) &&
    typeof run.name === "string" &&
    typeof run.flags === "object"
  )
}

/** Puts a packed night in place of this one. False if it is not one. */
export const unpack = async (text: string) => {
  const code = text.replace(/\s/g, "")
  if (!code.startsWith(PACKED)) return false
  try {
    const bytes = await through(
      Uint8Array.from(atob(code.slice(PACKED.length)), (char) =>
        char.charCodeAt(0),
      ),
      new DecompressionStream("deflate-raw"),
    )
    const kept = JSON.parse(new TextDecoder().decode(bytes)) as Record<
      string,
      unknown
    >
    if (!isRun(kept[SAVE])) return false
    forget()
    for (const key of CARRIED) if (kept[key]) write(key, kept[key])
    return true
  } catch {
    return false
  }
}
