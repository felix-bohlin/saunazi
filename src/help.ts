import type { EntryId } from "./notebook.ts"
import { fingerprint } from "./tape.ts"

/** Each time the keeper thinks it over, they get one step closer. */
export const STEPS = ["hint", "few", "answer"] as const

export type Step = (typeof STEPS)[number]

export const nextStep = (step?: Step): Step =>
  STEPS[step ? STEPS.indexOf(step) + 1 : 0] ?? "answer"

/** A step closer for those who did not ask, which never goes as far as telling. */
export const nudged = (step?: Step, least: "few" | "hint" = "hint"): Step =>
  step === "answer" ? step : step || least === "few" ? "few" : "hint"

/** What to ask for from the apron, and how much help there is with it. */
export type Asking = {
  /** What is right, best first, of what the keeper has. */
  expected: EntryId[]
  /** What was right the last time, which is picked already. */
  kept?: EntryId
  /** Whether to point out that there is help. */
  lit: boolean
  /** What has been tried in vain, which is not worth choosing among. */
  ruledOut?: ReadonlySet<EntryId>
  step?: Step
}

const FEW = 6

/**
 * What is worth considering: the answer among a handful of others. The same
 * question always gives the same handful, so nothing gives the answer away.
 */
export const handful = (
  book: EntryId[],
  answer: EntryId[],
  question: string,
): EntryId[] => {
  const others = book
    .filter((id) => !answer.includes(id))
    .map((id) => ({ id, order: fingerprint(`${question}${id}`) }))
    .toSorted((a, b) => a.order.localeCompare(b.order))
    .slice(0, Math.max(0, FEW - answer.length))
    .map(({ id }) => id)
  return book.filter((id) => answer.includes(id) || others.includes(id))
}
