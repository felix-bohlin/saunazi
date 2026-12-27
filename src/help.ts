/** Each time the keeper thinks it over, they get one step closer. */
export const STEPS = ["hint", "few", "answer"] as const

export type Step = (typeof STEPS)[number]

export const nextStep = (step?: Step): Step =>
  STEPS[step ? STEPS.indexOf(step) + 1 : 0] ?? "answer"
