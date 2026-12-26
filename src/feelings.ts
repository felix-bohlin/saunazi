import { BEAT, plain } from "./delivery.ts"

/**
 * What shows on the face beside a line. These are for all night long, so they
 * are kept to what a face does by itself. The ones that go too far are in
 * `shouts.ts`, once each.
 */
export const FEELINGS = [
  "calm",
  "angry",
  /** A threat, made quietly. */
  "cold",
  "doubtful",
  "happy",
  "sad",
  "scared",
  "shy",
  /** With a wink: there is more to it than is said. */
  "sly",
  "smug",
  "stern",
  "surprised",
  "thoughtful",
  "tired",
  "uneasy",
  "warm",
] as const

export type Feeling = (typeof FEELINGS)[number]

/**
 * One for the whole line, or one for each part of it: what is between two
 * beats, or two sentences if it has no beats. The last one stays.
 */
export type Feelings = Feeling | readonly [Feeling, ...Feeling[]]

/** What a face does in the meantime. The mouth follows the words. */
export const SHAPES = ["rest", "half", "open", "blink"] as const

export type Shape = (typeof SHAPES)[number]

/** Whose faces there are, from the top of the sheet. */
export const FACED = [
  "agda",
  "tommy",
  "elseMarie",
  "kallfors",
  "keeper",
  "kling",
  "kullberg",
  "pertti",
  "vivi",
] as const

export type Faced = (typeof FACED)[number]

export const FACE = 28

/** Where a face is on the sheet. */
export const faceAt = (who: Faced, feeling: Feeling, shape: Shape) => ({
  x: (FEELINGS.indexOf(feeling) * SHAPES.length + SHAPES.indexOf(shape)) * FACE,
  y: FACED.indexOf(who) * FACE,
})

/**
 * How far a mouth opens next, for some letters of what is said. It closes again
 * between two vowels, but not all the way: a grin that comes back between every
 * two words flickers.
 */
export const mouthAfter = (shape: Shape, letters: string): Shape =>
  shape !== "open" && /[aoåäöáàâ]/i.test(letters) ? "open" : "half"

/** Where each part of a line starts, in the text without its marks. */
export const partsOf = (marked: string) => {
  const beats = marked.includes(BEAT)
  const parts = beats
    ? marked.split(/(?<=[^‖])‖+/u)
    : marked.split(/(?<=[.!?…][”’"]?\s)(?=[^\s–-])/u)
  let at = 0
  return parts.map((part) => {
    const from = at
    at += plain(part).length
    return from
  })
}

/** What someone feels at each letter of what they say. */
export const moodsOf = (marked: string, feelings: Feelings) => {
  if (typeof feelings === "string") return () => feelings
  const parts = partsOf(marked)
  return (letter: number): Feeling => {
    const part = parts.findLastIndex((from) => from <= letter)
    return feelings[Math.min(Math.max(part, 0), feelings.length - 1)] ?? "calm"
  }
}
