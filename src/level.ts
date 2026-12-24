/**
 * How hard the night is, in ladles. One shows the clues that matter and
 * forgives every guess, two helps those who guess wrong, and three leaves the
 * keeper alone with the whole apron.
 */
export const LEVELS = [1, 2, 3] as const

export type Level = (typeof LEVELS)[number]

/** Nights from before there was a choice were as hard as the hardest is now. */
export const OLD_LEVEL: Level = 3

const LEVEL = "ladles-level"
const USUAL: Level = 2

export const levelOf = (value: unknown): Level | undefined =>
  LEVELS.find((level) => level === Number(value))

export const chosenLevel = (): Level => {
  try {
    return levelOf(localStorage.getItem(LEVEL)) ?? USUAL
  } catch {
    return USUAL
  }
}

export const chooseLevel = (level: Level) => {
  try {
    localStorage.setItem(LEVEL, `${level}`)
  } catch {
    return
  }
}
