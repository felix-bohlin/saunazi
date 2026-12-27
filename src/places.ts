import type { Cast } from "./scene.ts"

/** Where someone can have been while it was dark, from left to right. */
export type PlaceId = "sauna" | "woodshed" | "lockers" | "ladder" | "deck"

/** What the places are called, and where they are in `closeup-map.png`. */
export const PLACES: Record<
  PlaceId,
  { at: { h: number; w: number; x: number; y: number }; name: string }
> = {
  sauna: { at: { h: 100, w: 162, x: 12, y: 2 }, name: "Bastun" },
  woodshed: { at: { h: 48, w: 36, x: 178, y: 53 }, name: "Vedboden" },
  lockers: { at: { h: 63, w: 99, x: 253, y: 38 }, name: "Omklädningsrummet" },
  ladder: { at: { h: 45, w: 54, x: 206, y: 82 }, name: "Stegen" },
  deck: { at: { h: 56, w: 44, x: 214, y: 46 }, name: "Däcket" },
}

export const MAP = { height: 130, width: 366 }

export const TOP: PlaceId[] = ["sauna", "woodshed", "lockers"]
export const BOTTOM: PlaceId[] = ["ladder", "deck"]

type Who = Exclude<Cast, "kling">

/** Someone at a place: because they say so, or because the keeper knows. */
export type Standing = { says?: string; sure: boolean; who: Who }

/**
 * Who was where while it was dark, as far as the keeper knows. It is all there
 * is to remember, so the player does not have to.
 */
export class Whereabouts {
  readonly people = new Map<PlaceId, Standing[]>()
  readonly notes = new Map<PlaceId, string[]>()
  /** The places that have been asked about already. */
  readonly asked = new Set<PlaceId>()
  private misses = 0

  at(place: PlaceId) {
    return this.people.get(place) ?? []
  }

  /** What someone says of where they were. */
  claims(who: Who, place: PlaceId, says: string) {
    this.people.set(place, [...this.at(place), { says, sure: false, who }])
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

  note(place: PlaceId, ...texts: string[]) {
    this.notes.set(place, [...(this.notes.get(place) ?? []), ...texts])
  }

  /** The keeper has said that a place does not add up. */
  ask(place: PlaceId) {
    this.asked.add(place)
    this.misses++
  }

  think() {
    this.misses++
  }

  /** Help comes by itself: a hint after one try, and the place after two. */
  get help() {
    return this.misses > 1 ? "place" : this.misses > 0 ? "hint" : undefined
  }
}
