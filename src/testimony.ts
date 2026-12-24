import { nextStep, type Step } from "./help.ts"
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
  | { kind: "elsewhere" | "lost" | "miss" | "near" | "said"; after: Aftermath }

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
  /** What has been held against each lie in vain. */
  private readonly tried = new Map<T, Set<EntryId>>()
  private rounds = 0
  private thought?: { hit: T; step: Step }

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

  /** Whether the keeper has got nowhere for a while. */
  get stuck() {
    return this.rounds >= 2
  }

  /** How far the keeper has thought a lie over, while it still stands. */
  get help() {
    const { thought } = this
    return thought && !this.done.has(thought.hit) ? thought : undefined
  }

  /**
   * Thinks a lie over once more. Asking for help is never a miss. After the
   * first step the keeper is at the lie.
   */
  think() {
    const { help } = this
    const hit = help?.hit ?? this.lie ?? this.standing[0]
    if (!hit) return undefined
    this.thought = { hit, step: nextStep(help?.step) }
    if (this.thought.step !== "hint") this.at = hit.at
    return this.thought
  }

  /** Helps with the lie at hand without being asked, short of telling. */
  narrow(least: "few" | "hint" = "hint") {
    const hit = this.lie
    if (!hit) return
    const step = this.help?.hit === hit ? this.help.step : undefined
    if (step === "few" || step === "answer") return
    this.thought = { hit, step: least === "few" || step ? "few" : "hint" }
  }

  /** What has been tried against the lie at hand, and does not bite. */
  get ruledOut(): ReadonlySet<EntryId> {
    return (this.lie && this.tried.get(this.lie)) ?? new Set()
  }

  /** Whether everyone has been heard once. */
  get heard() {
    return this.rounds > 0 || this.done.size > 0
  }

  /** Whether anything can be said against this statement. */
  get doubtful() {
    return this.here.length > 0
  }

  /** Every lie that still stands, for those who would rather be told. */
  get untold() {
    return this.standing
  }

  /** The room got too hot to listen in, which is as bad as being wrong. */
  overheat(counts = true): Outcome<T> {
    if (counts) this.misses++
    return { kind: this.lost ? "lost" : "miss", after: [] }
  }

  /** Lets the statement pass. */
  next(): Aftermath {
    this.at = (this.at + 1) % this.length
    return this.at === 0 ? ["again", ...this.nudge()] : []
  }

  /**
   * Holds something from the apron against the statement. If it is `near`, it
   * is at least about the right person, and nobody minds.
   */
  show(id: EntryId, { counts = true, near = false } = {}): Outcome<T> {
    const known = this.here.filter((hit) => hit.evidence.includes(id))
    const hit = known.find((each) => !this.done.has(each))
    if (hit) {
      this.done.add(hit)
      if (hit.final) this.rounds = 0
      return {
        hit,
        kind: hit.final ? "proof" : "dent",
        after: this.won ? [] : this.next(),
      }
    }
    const { lie } = this
    if (lie) this.tried.set(lie, new Set([...this.ruledOut, id]))
    if (known.length > 0)
      return { kind: "said", after: [...this.nudge(), ...this.next()] }
    // It is true, only not of this. Nobody loses patience over that.
    if (this.hits.some((each) => each.evidence.includes(id)))
      return { kind: "elsewhere", after: [] }
    if (near) return { kind: "near", after: [] }
    if (counts) this.misses++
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
    this.rounds++
    const [lie] = this.standing
    if (!lie || this.rounds < 2) return []
    if (this.rounds === 2) return [{ kind: "hint" }]
    return [
      {
        at: lie.at,
        evidence: this.rounds > 3 ? lie.evidence : [],
        kind: "lie",
      },
    ]
  }
}
