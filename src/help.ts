import type { EntryId } from "./notebook.ts"
import { fingerprint } from "./tape.ts"

/** Each time the keeper thinks it over, they get one step closer. */
export const STEPS = ["hint", "few", "answer"] as const

export type Step = (typeof STEPS)[number]

export const nextStep = (step?: Step): Step =>
  STEPS[step ? STEPS.indexOf(step) + 1 : 0] ?? "answer"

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
