import type { Place } from "./ear.ts"
import { FROM } from "./ear.ts"
import { helps, type Level } from "./level.ts"
import type { EntryId } from "./notebook.ts"
import type { Cast } from "./scene.ts"

export type Who = Exclude<Cast, "kling">

/** One sitting with the dark. Each takes in what the ones before it did. */
export type Part = 1 | 2 | 3

export type Moment = {
  from: Place
  /** What was heard, or what the keeper did. */
  id: EntryId
  /**
   * How much has to be known: 1 once Kullberg has told, 2 once Agda is found
   * out, and 3 before dawn.
   */
  part: Part
  who: Who
  /** Someone else who was there, and is just as right. */
  with?: Who
}

/** Who was behind each sound in the dark, in the order they were heard. */
const MOMENTS: Moment[] = [
  { from: FROM.sauna, id: "d2131", part: 1, who: "pertti" },
  { from: FROM.lockers, id: "d2132", part: 1, who: "kullberg" },
  { from: FROM.lockers, id: "d2133", part: 3, who: "kallfors" },
  { from: FROM.deck, id: "d2134", part: 3, who: "kallfors", with: "tommy" },
  { from: FROM.behindLockers, id: "faintPaper", part: 1, who: "kullberg" },
  { from: FROM.belowFloor, id: "faintSneeze", part: 1, who: "elseMarie" },
  { from: FROM.sauna, id: "d2136", part: 1, who: "vivi" },
  { from: FROM.ladder, id: "faintBookkeeper", part: 3, who: "tommy" },
  { from: FROM.corner, id: "d2138", part: 2, who: "agda" },
  { from: FROM.ladder, id: "d2140", part: 3, who: "tommy" },
  { from: FROM.corner, id: "d2141", part: 2, who: "agda" },
  { from: FROM.ladder, id: "sawFolding", part: 3, who: "kallfors" },
  { from: FROM.deck, id: "d2142", part: 3, who: "kallfors" },
]

/** The sitting where the whole of the dark is accounted for. */
export const LAST: Part = 3

/** The last to be placed: the one who kept it dark, and went back in. */
const KEEPER: Moment = {
  from: FROM.sauna,
  id: "yourPart",
  part: 3,
  who: "keeper",
}

/** The dark as the keeper can put it together now. */
export const moments = (book: readonly EntryId[], part: 0 | Part) => [
  ...MOMENTS.filter(({ id }) => book.includes(id)),
  ...(part === LAST ? [KEEPER] : []),
]

/** Puts people in the dark. A wrong one has to be placed again. */
export class Timeline {
  readonly moments: Moment[]
  readonly placed = new Map<EntryId, Who>()
  private misses = 0

  /** What belongs to parts before this one has been placed already. */
  constructor(all: Moment[], part: Part) {
    this.moments = all.filter((moment) => moment.part <= part)
    for (const { id, part: known, who } of this.moments)
      if (known < part) this.placed.set(id, who)
  }

  /** Those that nobody has been placed at. */
  get open() {
    return this.moments.filter(({ id }) => !this.placed.has(id))
  }

  /** Tries people at the open places, in order. Gives how many were wrong. */
  place(people: (Who | undefined)[]) {
    let wrong = 0
    for (const [index, moment] of this.open.entries()) {
      const picked = people[index]
      if (picked && (picked === moment.who || picked === moment.with))
        this.placed.set(moment.id, picked)
      else wrong++
    }
    return wrong
  }

  /** Gives one away to those who are helped, sooner the easier it is. */
  forgive(level: Level) {
    this.misses++
    if (helps(level) && this.misses >= level) this.think()
  }

  /** Thinks it over: gives away the first open place. */
  think() {
    const [first] = this.open
    if (first) this.placed.set(first.id, first.who)
  }
}
