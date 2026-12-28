import { CARDS, CHAPTERS, DARK, when, type Chapter } from "./chapters.ts"
import { seedBefore } from "./notebook.ts"
import type { Flags, Spot } from "./paths.ts"
import * as saves from "./saves.ts"
import type { Run } from "./tape.ts"

type Place = {
  /** The part of the night, such as "Kapitel I". */
  name: string
  time: string
  title: string
}

/**
 * Where someone who has played the night to its end can begin, in the order it
 * is told. The dark is there as well, since the evening before it is long.
 */
export const SPOTS: Spot[] = ["prologue", "dark", ...CHAPTERS.slice(1)]

export const placeOf = (at: Spot): Place => {
  if (at === "prologue")
    return { name: when(at), time: "", title: "Från början" }
  if (at === "dark")
    return { name: when("prologue"), time: DARK, title: "Mörkläggningen" }
  if (at === "epilogue")
    return { name: when(at), time: "06:30", title: "Polisen kommer" }
  return CARDS[at]
}

/**
 * Whoever goes back to a chapter or a crossroads has their wrong guesses
 * forgotten, but not their choices. What was guessed wrong in another
 * night would otherwise decide how this one ends, before the player has done a thing.
 * Nights from before guesses had a cost of their own had a doubt for every third.
 */
export const forgiven = (flags: Flags): Flags => ({
  ...flags,
  accused: 0,
  doubt: Math.max(0, (flags.doubt ?? 0) - Math.floor((flags.guesses ?? 0) / 3)),
  guessed: 0,
  guesses: 0,
})

/** What the night is like at a chapter for someone who never got to choose. */
const usual = (chapter: Chapter): Pick<Run, "book" | "flags"> => ({
  book: seedBefore(chapter),
  flags: chapter === "epilogue" ? { proved: 1 } : {},
})

/**
 * The night as it was the last time the player came to a spot. If the browser
 * has not kept that, it is as if they had been kind to everyone.
 */
export const nightAt = (at: Exclude<Spot, "prologue">, nobody: string): Run => {
  const marks = saves.crossroads()
  const mark = marks[at]
  const chapter = at === "dark" ? "prologue" : at
  const { book, flags } = mark ?? usual(chapter)
  return {
    book,
    chapter,
    // How the night ends is already decided by the epilogue.
    flags: at === "epilogue" ? flags : forgiven(flags),
    ...(at === "dark" && { from: DARK }),
    looked: mark?.looked ?? {},
    // None yet, which makes it a night to go on with.
    moves: "",
    name: mark?.name ?? Object.values(marks)[0]?.name ?? nobody,
    words: mark?.words ?? 0,
  }
}
