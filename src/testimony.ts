import type { EntryId } from "./notebook.ts"

/** Something from the apron that a statement cannot stand up to. */
export type Contradiction = {
  /** Which statement it contradicts. */
  at: number
  evidence: EntryId[]
  /** Settles the matter. The others only make a dent. */
  final?: boolean
}

/** Help for a keeper who is stuck. Each time it says a little more. */
export type Nudge =
  | { kind: "hint" }
  /** Points out a false statement, and in the end what to show. */
  | { at: number; evidence: EntryId[]; kind: "lie" }

/** What follows a turn, in order. "again" is when the statements start over. */
export type Aftermath = ("again" | Nudge)[]

export type Outcome<T> =
  | { hit: T; kind: "dent" | "proof"; after: Aftermath }
  | { kind: "lost" | "miss" | "said"; after: Aftermath }

export const PATIENCE = 3

/**
 * How a testimony goes: which statement it is at, what has been answered, and
 * how much longer the others will listen. It knows nothing of the screen.
 */
export class Testimony<T extends Contradiction> {
  /** The statement being heard. */
  at = 0
  misses = 0
  private readonly length: number
  private readonly hits: T[]
  private readonly need: number
  private readonly done = new Set<T>()
  private stuck = 0

  /** `need` is how many lies to prove, when not all of them. */
  constructor(length: number, hits: T[], need?: number) {
    this.length = length
    this.hits = hits
    this.need = need ?? hits.filter((hit) => hit.final).length
  }

  get lost() {
    return this.misses >= PATIENCE
  }

  get won() {
    return [...this.done].filter((hit) => hit.final).length >= this.need
  }

  /** Whether everything there is to say about this statement has been said. */
  get spent() {
    return this.here.length > 0 && this.here.every((hit) => this.done.has(hit))
  }

  /** What would settle this statement, if it is a lie that still stands. */
  get lie() {
    return this.standing.find((hit) => hit.at === this.at)
  }

  /** Lets the statement pass. */
  next(): Aftermath {
    this.at = (this.at + 1) % this.length
    return this.at === 0 ? ["again", ...this.nudge()] : []
  }

  /** Holds something from the apron against the statement. */
  show(id: EntryId): Outcome<T> {
    const known = this.here.filter((hit) => hit.evidence.includes(id))
    const hit = known.find((each) => !this.done.has(each))
    if (hit) {
      this.done.add(hit)
      if (hit.final) this.stuck = 0
      return {
        hit,
        kind: hit.final ? "proof" : "dent",
        after: this.won ? [] : this.next(),
      }
    }
    if (known.length > 0)
      return { kind: "said", after: [...this.nudge(), ...this.next()] }
    this.misses++
    return this.lost
      ? { kind: "lost", after: [] }
      : { kind: "miss", after: this.nudge() }
  }

  private get here() {
    return this.hits.filter((hit) => hit.at === this.at)
  }

  private get standing() {
    return this.hits.filter((hit) => hit.final && !this.done.has(hit))
  }

  private nudge(): Nudge[] {
    this.stuck++
    const [lie] = this.standing
    if (!lie || this.stuck < 2) return []
    if (this.stuck === 2) return [{ kind: "hint" }]
    return [
      {
        at: lie.at,
        evidence: this.stuck > 3 ? lie.evidence : [],
        kind: "lie",
      },
    ]
  }
}
