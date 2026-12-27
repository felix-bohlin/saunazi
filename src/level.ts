/**
 * How hard the night is, in ladles. One gives a hint before anyone has
 * guessed, two helps those who guess wrong, and three only helps those who ask
 * and counts how often they are wrong.
 */
export const LEVELS = [1, 2, 3] as const

export type Level = (typeof LEVELS)[number]

/** Nights from before there was a choice were as hard as the hardest is now. */
export const OLD_LEVEL: Level = 3

/** Whether those who guess wrong are helped without asking. */
export const helps = (level: Level) => level < 3

/** Whether a wrong guess costs anything. */
export const counts = (level: Level) => level > 2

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
