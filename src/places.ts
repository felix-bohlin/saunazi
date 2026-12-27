import { CHAPTERS, type Chapter } from "./chapters.ts"
import { helps, type Level } from "./level.ts"
import type { Cast } from "./scene.ts"

/** Where someone can have been while it was dark, from left to right. */
export type PlaceId = "sauna" | "woodshed" | "lockers" | "ladder" | "deck"

/**
 * What the places are called, and what is in the middle of the picture of each,
 * in `closeup-map.png`.
 */
export const PLACES: Record<
  PlaceId,
  { at: { x: number; y: number }; name: string }
> = {
  sauna: { at: { x: 84, y: 66 }, name: "Bastun" },
  woodshed: { at: { x: 196, y: 78 }, name: "Vedboden" },
  lockers: { at: { x: 300, y: 72 }, name: "Omklädningsrummet" },
  ladder: { at: { x: 231, y: 93 }, name: "Stegen" },
  deck: { at: { x: 251, y: 66 }, name: "Däcket" },
}

export const MAP = { height: 130, width: 366 }

/** The rooms, and under them what is outdoors, where there is less to see. */
export const ROWS: PlaceId[][] = [
  ["sauna", "lockers"],
  ["woodshed", "deck", "ladder"],
]

export type Who = Exclude<Cast, "kling">

/**
 * Someone at a place: because they say so, because the keeper knows, or
 * because they say so and the keeper knows better.
 */
export type Standing = { lies?: true; says?: string; sure: boolean; who: Who }

/**
 * Who was where while it was dark, as far as the keeper knows. It is all there
 * is to remember, so the player does not have to.
 */
export class Whereabouts {
  readonly people = new Map<PlaceId, Standing[]>()
  readonly notes = new Map<PlaceId, string[]>()
  /** Where someone was that nobody has a name for yet. */
  stranger: PlaceId | null = null
  /** The places that have been asked about already, for the question now. */
  readonly asked = new Set<PlaceId>()
  private misses = 0
  private thoughts = 0

  at(place: PlaceId) {
    return this.people.get(place) ?? []
  }

  /** What someone says of where they were. */
  claims(who: Who, place: PlaceId, says?: string) {
    this.people.set(place, [
      ...this.at(place),
      { ...(says && { says }), sure: false, who },
    ])
  }

  /** Where someone really was, wherever they said. */
  settle(who: Who, place: PlaceId) {
    for (const [id, all] of this.people)
      this.people.set(
        id,
        all.filter((each) => each.who !== who),
      )
    this.people.set(place, [...this.at(place), { sure: true, who }])
  }

  /** Someone was not where they say, and the keeper knows no more than that. */
  lies(who: Who) {
    for (const [id, all] of this.people)
      this.people.set(
        id,
        all.map((each) => (each.who === who ? { ...each, lies: true } : each)),
      )
  }

  note(place: PlaceId, ...texts: string[]) {
    this.notes.set(place, [...(this.notes.get(place) ?? []), ...texts])
  }

  /** A new question, which nobody has been wrong about. */
  begin() {
    this.asked.clear()
    this.misses = 0
    this.thoughts = 0
  }

  /** The keeper has tried a place. */
  ask(place: PlaceId) {
    this.asked.add(place)
    this.misses++
  }

  think() {
    this.thoughts++
  }

  /**
   * First a hint, and then the place. It comes by itself after each try, and
   * at once where it is easy. Where it is hard it has to be asked for.
   */
  help(level: Level) {
    const steps =
      this.thoughts + (helps(level) ? this.misses : 0) + (level === 1 ? 1 : 0)
    return steps > 1 ? "place" : steps > 0 ? "hint" : undefined
  }
}

/** What the keeper knows as each hour begins, from the one before it. */
const LEARNT: [Chapter, (places: Whereabouts) => void][] = [
  [
    "ch1",
    (places) => {
      places.settle("tommy", "ladder")
      places.settle("keeper", "woodshed")
      places.note(
        "sauna",
        "21:31 kastade någon på.",
        "21:36 var det någon annan som kastade på.",
      )
      places.note(
        "lockers",
        "21:32 öppnade någon ett skåp.",
        "21:33 bad någon en annan att följa med ut.",
      )
      places.note(
        "deck",
        "21:34 gick två förbi, en i träskor och en barfota.",
        "21:38 lyste det blått.",
      )
      places.note(
        "ladder",
        "Två par fotspår gick hit, och bara ett gick tillbaka.",
        "21:39 sprack isen.",
        "21:40 ropade Tommy på mig.",
      )
      places.note(
        "woodshed",
        "Här stod jag och eldade.",
        "21:40 pratade Agda med mig utanför dörren.",
      )
    },
  ],
  ["ch2", (places) => (places.stranger = "ladder")],
  [
    "ch3",
    (places) => {
      places.settle("pertti", "sauna")
      places.settle("vivi", "sauna")
      places.claims("kullberg", "deck", "”Jag tittade på stjärnorna!”")
      places.claims("agda", "deck", "”Jag satt och stickade.”")
      places.claims("kallfors", "lockers", "”Jag skrev i loggboken.”")
    },
  ],
  ["ch4", (places) => places.settle("kullberg", "lockers")],
  [
    "ch5",
    (places) => {
      places.settle("elseMarie", "woodshed")
      places.note("woodshed", "Else-Marie låg under golvet.")
      places.note("ladder", "En man sa: ”Ruhig, Herr Empsson.”")
      places.lies("kallfors")
    },
  ],
  [
    "ch6",
    (places) => {
      places.settle("agda", "deck")
      places.note(
        "deck",
        "Agda såg två personer gå mot stegen. Den ena hade träskor.",
      )
    },
  ],
  [
    "dawn",
    (places) => {
      places.settle("kallfors", "ladder")
      places.stranger = null
    },
  ],
]

export const knownAt = (chapter: Chapter) => {
  const places = new Whereabouts()
  const now = CHAPTERS.indexOf(chapter)
  for (const [since, learn] of LEARNT)
    if (CHAPTERS.indexOf(since) <= now) learn(places)
  return places
}
