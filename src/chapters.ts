import { t } from "./language.ts"

export const CHAPTERS = [
  "prologue",
  "ch1",
  "ch2",
  "ch3",
  "ch4",
  "ch5",
  "ch6",
  "dawn",
  "epilogue",
] as const

export type Chapter = (typeof CHAPTERS)[number]

export const GAME_TITLE = "Döden på översta bänken"

export const THURSDAY = "Tors 25 nov 1943"
export const FRIDAY = "Fre 26 nov 1943"
export const NEXT_THURSDAY = "Tors 2 dec 1943"

/** When the lamps go out, in the middle of the prologue. */
export const DARK = "21:30"

type Card = { date: string; name: string; time: string; title: string }

/** The chapters that open with a card. */
export const CARDS = {
  ch1: {
    date: THURSDAY,
    name: "Kapitel I",
    time: "23:00",
    title: "En olycklig händelse",
  },
  ch2: {
    date: FRIDAY,
    name: "Kapitel II",
    time: "00:00",
    title: "Alla ljuger",
  },
  ch3: { date: FRIDAY, name: "Kapitel III", time: "01:00", title: "Dikter" },
  ch4: {
    date: FRIDAY,
    name: "Kapitel IV",
    time: "02:00",
    title: "Den försvunne",
  },
  ch5: { date: FRIDAY, name: "Kapitel V", time: "03:00", title: "Tre skopor" },
  ch6: { date: FRIDAY, name: "Kapitel VI", time: "05:00", title: "Ordnung" },
  dawn: { date: FRIDAY, name: "Gryning", time: "06:00", title: "Kasta på" },
} satisfies Partial<Record<Chapter, Card>>

const card = (chapter: Chapter) =>
  chapter === "prologue" || chapter === "epilogue" ? null : CARDS[chapter]

/** When a chapter takes place, as briefly as can be. */
export const when = (chapter: Chapter) =>
  card(chapter)?.time ?? (chapter === "prologue" ? "Torsdag" : "Epilog")

/** What to call a chapter in the menu. */
export const chapterName = (chapter: Chapter) => {
  const opens = card(chapter)
  return opens ? `${t(opens.name)}, ${opens.time}` : t(when(chapter))
}
