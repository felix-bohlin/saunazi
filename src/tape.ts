import type { Chapter } from "./chapters.ts"
import type { Level } from "./level.ts"
import type { EntryId } from "./notebook.ts"

/** One thing the player did. The story only ever waits for these. */
export type MoveKind =
  | "choice"
  | "done"
  | "evidence"
  | "hear"
  | "level"
  | "look"
  | "name"
  | "note"
  | "pan"
  | "tap"
  | "task"
  | "title"

export type Move = {
  /** Tenths of a second since the move before. */
  after: number
  kind: MoveKind
  /** Fingerprint of what was asked, to notice when the story has changed. */
  mark: string
  value: string
}

/** A chapter as it began, and every move made in it since. */
export type Run = {
  book: EntryId[]
  chapter: Chapter
  flags: Record<string, number>
  /** Tenths of a second from the last move to when the log was copied. */
  idle?: number
  /** How hard it was as the chapter began. */
  level?: Level
  looked?: Record<string, number>
  moves?: string
  name: string
  /** The beat the prologue was started from, when not from the top. */
  from?: string
  words: number
}

const CODES: Record<MoveKind, string> = {
  choice: "c",
  done: "d",
  evidence: "e",
  hear: "h",
  level: "v",
  look: "l",
  name: "n",
  note: "x",
  pan: "p",
  tap: "t",
  task: "w",
  title: "i",
}

const KIND = new Map(
  Object.entries(CODES).map(([kind, code]) => [code, kind as MoveKind]),
)

/** No scene plays for longer than this without the player. */
export const LONGEST = 600

const MARK = 3

export const fingerprint = (text: string) => {
  let hash = 7
  for (const char of text)
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 36 ** MARK
  return hash.toString(36).padStart(MARK, "0")
}

export const encode = ({ after, kind, mark: asked, value }: Move) =>
  `${CODES[kind]}${asked.padStart(MARK, "0")}${Math.max(0, Math.min(LONGEST, Math.round(after))).toString(36)}${value ? `:${encodeURIComponent(value)}` : ""}`

export const decode = (moves: string): Move[] =>
  moves
    .split(" ")
    .filter(Boolean)
    .map((token) => {
      const colon = token.indexOf(":")
      const head = colon < 0 ? token : token.slice(0, colon)
      const kind = KIND.get(head[0] ?? "")
      // The first version wrote pans without a mark.
      const bare = kind === "pan" && head.length <= MARK
      const after = Number.parseInt(head.slice(bare ? 1 : 1 + MARK), 36)
      if (!kind || Number.isNaN(after)) throw new Error(`Bad move: ${token}`)
      return {
        after,
        kind,
        mark: bare ? "000" : head.slice(1, 1 + MARK),
        value: colon < 0 ? "" : decodeURIComponent(token.slice(colon + 1)),
      }
    })

const LINE = "replay "

export const writeRuns = (runs: Run[]) => LINE + JSON.stringify(runs)

/** Finds the runs in a pasted log. */
export const readRuns = (log: string): Run[] => {
  const line = log
    .split(/\r?\n/)
    .map((text) => text.trim())
    .find((text) => text.startsWith(`${LINE}[`))
  if (!line) throw new Error("The log has no replay line")
  return JSON.parse(line.slice(LINE.length)) as Run[]
}
