/**
 * How the biggest lines are said. Most lines breathe at their commas and full
 * stops, and need nothing more. These two marks are for the few that are timed
 * by hand. They are written in the text, in each language where they belong
 * there, and are never shown, saved or logged.
 */

/** A silence, before what comes after it. Two of them are twice as long. */
export const BEAT = "‖"

/** At the start of a line that is said slowly. */
export const SLOW = "~"

/** Milliseconds a beat lasts. */
export const BEAT_MS = 600

const MARKS = /[‖~]/g

/** The text without its marks. */
export const plain = (text: string) => text.replace(MARKS, "")

export type Delivery = {
  /** How many beats to wait before the letter at each place. */
  beats: Map<number, number>
  slow: boolean
  text: string
}

/** Reads the marks of a line, and where they are once they have been removed. */
export const delivery = (marked: string): Delivery => {
  const beats = new Map<number, number>()
  let text = ""
  for (const letter of marked) {
    if (letter === BEAT)
      beats.set(text.length, (beats.get(text.length) ?? 0) + 1)
    else if (letter !== SLOW) text += letter
  }
  return { beats, slow: marked.startsWith(SLOW), text }
}

/** Where each page starts in the text. */
export const startsOf = (text: string, pages: string[]) => {
  let from = 0
  return pages.map((page) => {
    const start = Math.max(from, text.indexOf(page, from))
    from = start + page.length
    return start
  })
}

/** The beats of each page, counted from its first letter. */
export const beatsOf = ({ beats, text }: Delivery, pages: string[]) => {
  const starts = startsOf(text, pages)
  return pages.map((page, index) => {
    const start = starts[index] ?? 0
    return new Map(
      [...beats]
        .filter(([at]) => at > start && at < start + page.length)
        .map(([at, count]) => [at - start, count]),
    )
  })
}
