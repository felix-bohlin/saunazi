/** What is kept of how a night is played. The game sends it, the worker keeps it. */
export const LOGGED = [
  /** The start screen of a new night came up. Nobody has begun it yet. */
  "open",
  /** The player reached a chapter for the first time in this visit. */
  "start",
  /** They picked up a saved night, or went back to a crossroads. */
  "resume",
  "again",
  "choice",
  "evidence",
  "look",
  "hear",
  /** The answer was not right. */
  "wrong",
  "help",
  /** Only in nights from before the puzzles changed, on the 27th of December. */
  "near",
  "lost",
  "end",
  /** The page was put away. The prompt is what the story waited for. */
  "away",
  "error",
  "note",
] as const

export type Logged = (typeof LOGGED)[number]

export type PlayEvent = {
  /** Seconds since the page was opened. */
  at: number
  chapter: string
  kind: Logged
  /** How hard the night is set to be, where that can be chosen. */
  level: number | null
  prompt: string
  /** Seconds of play since the event before, not counting time away. */
  seconds: number
  seq: number
  value: string
}

export type PlayBatch = {
  build: string
  device: "computer" | "phone" | "tablet"
  events: PlayEvent[]
  language: string
  /** Made up when the page is opened, and gone when the player leaves it. */
  visit: string
}

export const LIMITS = {
  /** Events in one batch. */
  batch: 100,
  /** Bytes in one batch. */
  body: 128_000,
  /** Events in one visit. */
  visit: 3000,
  text: 600,
}

/** Days before it is all deleted. */
export const KEPT_DAYS = 90
