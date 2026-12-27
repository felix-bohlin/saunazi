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

export type Lies = {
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

/** Where a fish has its mouth when it nibbles at him, from the middle of him. */
export type Nibble = {
  readonly dx: number
  readonly dy: number
  /** Which way the fish faces. */
  readonly way: -1 | 1
}

/** His feet, a hand, his behind and an ear. */
const NIBBLES: readonly Nibble[] = [
  { dx: 19, dy: -2, way: -1 },
  { dx: -3, dy: 7, way: 1 },
  { dx: 9, dy: 3, way: -1 },
  { dx: -18, dy: -3, way: 1 },
]
/** There is not much left by dawn, but one of them has stayed. */
const LAST: readonly Nibble[] = [{ dx: 19, dy: 1, way: -1 }]

/** What the fish have found on him, once he has come down to where they are. */
export const nibblesAt = ({ look }: Lies): readonly Nibble[] =>
  look === "afloat" || look === "awash"
    ? []
    : look === "settled"
      ? LAST
      : NIBBLES

/** How long a fish takes to come, eat, and go and think about it. */
const BITE = 3.4

/** How far off a fish is at a time, and whether it eats or has turned away. */
export const nibbling = (t: number) => {
  const at = (((t / BITE) % 1) + 1) % 1
  if (at < 0.2) return { away: (1 - at / 0.2) * 15, eats: false, turned: false }
  if (at < 0.7) return { away: 0, eats: true, turned: false }
  return { away: ((at - 0.7) / 0.3) * 15, eats: false, turned: true }
}

/** Where he is at a certain time, or nothing if he has not been found yet. */
export const drownedAt = (time: string): Lies | null =>
  HOURS.findLast(([hour]) => since(hour) <= since(time))?.[1] ?? null
