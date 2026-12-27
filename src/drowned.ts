import { since } from "./weather.ts"

/** What is left of Tommy, from when he is found until the police come. */
export const DROWNED = [
  "afloat",
  "awash",
  "sinking",
  "thinner",
  "bony",
  "skeleton",
  "settled",
] as const

export type Drowned = (typeof DROWNED)[number]

type Lies = {
  readonly look: Drowned
  /** The middle of him. */
  readonly x: number
  readonly y: number
}

/**
 * He sinks a little further for every hour, and gets thinner. That it takes a
 * night and not years is the joke, so nobody in the story says a word of it.
 */
const HOURS: readonly (readonly [time: string, Lies])[] = [
  ["22:05", { look: "afloat", x: 252, y: 169 }],
  ["00:00", { look: "awash", x: 252, y: 170 }],
  ["01:00", { look: "sinking", x: 251, y: 206 }],
  ["02:00", { look: "thinner", x: 250, y: 212 }],
  ["03:00", { look: "bony", x: 249, y: 219 }],
  ["05:00", { look: "skeleton", x: 247, y: 232 }],
  ["06:00", { look: "settled", x: 246, y: 254 }],
]

/** Where he is at a certain time, or nothing if he has not been found yet. */
export const drownedAt = (time: string): Lies | null =>
  HOURS.findLast(([hour]) => since(hour) <= since(time))?.[1] ?? null
