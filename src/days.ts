import { t } from "./language.ts"

/** Where the story stands after the night, from the murder on. */
const DAYS = {
  murder: "Mordet",
  after: "Dagen efter",
  monday: "Några dagar senare",
  week: "En vecka senare",
}

export type Day = keyof typeof DAYS

const ORDER = Object.keys(DAYS) as Day[]

/** The days a story goes through, which begins and ends the same for all. */
export const daysOf = (shown: Day[]): Day[] =>
  ORDER.filter(
    (day) => day === "murder" || day === "week" || shown.includes(day),
  )

/** The days in a row, with where the story is now lit up. */
export const daysLine = (days: Day[], now: Day) =>
  `<ol class="days" aria-hidden="true">${days
    .map((day) => {
      const at = Math.sign(days.indexOf(day) - days.indexOf(now))
      const state = at < 0 ? "past" : at > 0 ? "ahead" : "now"
      return `<li data-day="${state}">${t(DAYS[day])}</li>`
    })
    .join("")}</ol>`
