/** What to look at. The rest of the visits are left out everywhere. */
export type Asked = {
  days: number
  device: string
  language: string
  /** Minutes that the reader's clock is ahead of UTC, to tell the days apart. */
  zone: number
}

export type Totals = {
  finished: number
  /** Visits that got past the start screen. */
  played: number
  /** Visits that began by picking up a saved night. */
  returned: number
  /** How long the middle one of those that played lasted. */
  seconds: number
  visits: number
}

export type Question = {
  /** What was answered instead of what is right, the most common first. */
  answers: { near: boolean; times: number; value: string }[]
  chapter: string
  /** Visits that used "Tänk efter". */
  helped: number
  levels: { level: number | null; struggled: number; visits: number }[]
  lost: number
  near: number
  prompt: string
  seconds: number
  /** Visits that did not get it right at once and by themselves. */
  struggled: number
  tries: number
  visits: number
  wrong: number
}

/** What /dev is told about how the nights have gone. */
export type Report = {
  /** `left` are the visits that were put away there without an ending. */
  chapters: {
    chapter: string
    left: number
    seconds: number
    started: number
    visits: number
  }[]
  choices: { chapter: string; prompt: string; times: number; value: string }[]
  /** Who plays, by device, language and level. */
  crowd: {
    finished: number
    kind: "device" | "language" | "level"
    name: string
    visits: number
  }[]
  days: number
  endings: { ending: string; times: number }[]
  errors: {
    at: number
    build: string
    text: string
    times: number
    visits: number
  }[]
  notes: {
    at: number
    chapter: string
    device: string
    id: string
    prompt: string
    text: string
  }[]
  /** The same length of time just before, if it is still kept. */
  previous: Totals | null
  questions: Question[]
  /** Where players put the game away without having finished. */
  stops: { chapter: string; prompt: string; visits: number }[]
  /** Visits by the hour or the day they began. Empty ones are left out. */
  times: { at: number; finished: number; visits: number }[]
  totals: Totals
  visits: Visit[]
}

export type Visit = {
  build: string
  device: string
  ended: string | null
  id: string
  language: string
  /** Marked on /dev as the maker's own, and so not counted. */
  mine: number
  reached: string
  seconds: number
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
