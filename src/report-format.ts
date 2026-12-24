/** What /dev is told about how the nights have gone. */
export type Report = {
  chapters: { chapter: string; seconds: number; started: number }[]
  choices: { chapter: string; prompt: string; times: number; value: string }[]
  days: number
  endings: { ending: string; times: number }[]
  errors: { build: string; text: string; times: number; visits: number }[]
  notes: { at: number; chapter: string; prompt: string; text: string }[]
  questions: {
    chapter: string
    help: number
    level: number | null
    lost: number
    near: number
    prompt: string
    seconds: number
    skip: number
    tries: number
    visits: number
    wrong: number
  }[]
  /** Where players put the game away without having finished. */
  stops: { chapter: string; prompt: string; visits: number }[]
  totals: { finished: number; seconds: number; visits: number }
  visits: Visit[]
}

export type Visit = {
  build: string
  device: string
  ended: string | null
  events: number
  id: string
  language: string
  reached: string
  started_at: number
  wrong: number
}

export type Step = {
  at: number
  chapter: string
  kind: string
  level: number | null
  prompt: string
  seconds: number
  value: string
}
