/**
 * How hard the night is, in ladles. One gives a hint before anyone has
 * guessed, two helps those who guess wrong and lets them be wrong once on each
 * question, and three only helps those who ask and counts every wrong guess.
 */
export const LEVELS = [1, 2, 3] as const

export type Level = (typeof LEVELS)[number]

/** Nights from before there was a choice were as hard as the hardest is now. */
export const OLD_LEVEL: Level = 3

/** Whether those who guess wrong are helped without asking. */
export const helps = (level: Level) => level < 3

/** How many wrong guesses on the same question are let pass. */
const FREE: Record<Level, number> = { 1: Infinity, 2: 1, 3: 0 }

/** Whether a wrong guess costs anything, after so many on the same question. */
export const costs = (level: Level, wrong: number) => wrong > FREE[level]

/** So many that cost something before someone stops believing the keeper. */
export const PATIENCE: Record<Level, number> = { 1: Infinity, 2: 2, 3: 3 }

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
