import { Heat } from "./heat.ts"
import { nextStep, nudged, type Asking, type Step } from "./help.ts"
import { counts, helps, type Level } from "./level.ts"
import type { EntryId } from "./notebook.ts"

/** Something from the apron that a statement cannot stand up to. */
export type Contradiction = {
  /** Which statement it contradicts. */
  at: number
  /**
   * Seems to contradict it, but does not. It costs nothing, and says why.
   */
  beside?: boolean
  evidence: EntryId[]
  /** Settles the matter. The others only make a dent. */
  final?: boolean
}

/** What follows once something has been answered, in order. */
export type Aftermath = (
  /** The statements start over, and it is this hot now. */
  | { heat: number; kind: "again" }
  | { kind: "hint" }
  /** Points out a false statement, and in the end what to show. */
  | { at: number; evidence: EntryId[]; kind: "lie" }
)[]

/** A statement as it is heard. */
export type Turn<T> = {
  at: number
  /** Whether a miss brings the keeper closer to losing. */
  counts: boolean
  /** What would settle it, if it is a lie that still stands. */
  lie: T | undefined
  /** Whether to point out that there is help. */
  lit: boolean
  misses: number
  /** Whether the keeper goes straight to the apron, without listening. */
  picking: boolean
  /** Whether everything there is to say about it has been said. */
  spent: boolean
  /** Whether it shows on the one who speaks that they lie. */
  sweats: boolean
  /** How tense it is, up to 3. */
  tension: number
}

/**
 * How much there is to a statement: a `lie` that would settle the matter,
 * something `weak` that can be answered but settles nothing, or `nothing`.
 */
export type Heard = "lie" | "nothing" | "weak"

export type Outcome<T> =
  | { after: Aftermath; hit: T; kind: "beside" | "dent" | "proof" }
  | { after: Aftermath; kind: "elsewhere" | "near" | "said" }
  | {
      after: Aftermath
      /** What those who are helped are told of the statement. */
      heard?: Heard
      kind: "miss"
      misses: number
    }
  | { kind: "lost"; misses: number }

export const PATIENCE = 3

/** After so many rounds in vain there is help, and then more of it. */
const STUCK = 2

/**
 * How a testimony goes: which statement it is at, what has been answered, how
 * hot it is, and how much longer the others will listen. Each turn begins with
 * `turn`. It knows nothing of the screen.
 */
export class Testimony<T extends Contradiction> {
  private at = 0
  private misses = 0
  private readonly length: number
  private readonly hits: T[]
  private readonly need: number
  private readonly done = new Set<T>()
  /** What has been held against each lie in vain. */
  private readonly tried = new Map<T, Set<EntryId>>()
  private readonly heat = new Heat()
  private rounds = 0
  private thought: { hit: T; step: Step } | undefined
  /** Whether it has shown on someone, in the heat, that they lie. */
  private told = false
  /** What holds for the whole turn, even if the level is changed in it. */
  private costs = true
  private lit = false
  /** Whether the keeper has the apron open. */
  private open = false
  /** Whether they go straight to it the next turn. */
  private picking = false

  /** `need` is how many lies to prove, when not all of them. */
  constructor(length: number, hits: T[], need?: number) {
    this.length = length
    this.hits = hits
    this.need = need ?? hits.filter((hit) => hit.final).length
  }

  get won() {
    return [...this.done].filter((hit) => hit.final).length >= this.need
  }

  /** Every lie that still stands. */
  get standing() {
    return this.hits.filter((hit) => hit.final && !this.done.has(hit))
  }

  /** The statement to hear now. */
  turn(level: Level): Turn<T> {
    const { at, here, lie, misses, picking } = this
    this.costs = counts(level)
    this.lit = this.rounds >= STUCK && !this.help
    this.open = false
    this.picking = false
    const heard = this.rounds > 0 || this.done.size > 0
    const tells = this.heat.tells || (!this.costs && heard)
    return {
      at,
      counts: this.costs,
      lie,
      lit: this.lit,
      misses,
      picking,
      spent: here.length > 0 && here.every((hit) => this.done.has(hit)),
      sweats: tells && !!lie,
      tension: Math.min(3, misses + (tells ? 1 : 0)),
    }
  }

  /** Lets the statement pass. */
  next(): Aftermath {
    this.at = (this.at + 1) % this.length
    if (this.at > 0) return []
    this.heat.cool()
    return [{ heat: this.heat.level, kind: "again" }, ...this.stall()]
  }

  /**
   * Thinks a lie over once more, which is never a miss. Gives what to say of
   * it, or nothing when the keeper is to look in the apron instead. After the
   * first step they are at the lie.
   */
  think(): { hit: T; step: Step } | undefined {
    const { at, help } = this
    const hit = help?.hit ?? this.lie ?? this.standing[0]
    if (!hit) return undefined
    this.thought = { hit, step: nextStep(help?.step) }
    const { step } = this.thought
    if (step !== "hint") this.at = hit.at
    this.picking = step === "answer" || (this.open && hit.at === at)
    return this.picking ? undefined : this.thought
  }

  /**
   * Throws water, a little or a lot. It `tells` the first time that it is hot
   * enough to see who lies. If it is too much they all go `out`, which is as
   * bad as being wrong.
   */
  water(force: number): {
    heat: number
    kind: "lost" | "out" | "tells" | "warm"
  } {
    const out = this.heat.throw(force)
    const heat = this.heat.level
    if (out) {
      if (this.costs) this.misses++
      return { heat, kind: this.misses >= PATIENCE ? "lost" : "out" }
    }
    if (!this.heat.tells || this.told) return { heat, kind: "warm" }
    this.told = true
    return { heat, kind: "tells" }
  }

  /**
   * What to ask for from the apron. Nothing on the easiest level, when there
   * is no lie to disprove.
   */
  ask(level: Level, book: readonly EntryId[]): Asking | undefined {
    const { lie, lit } = this
    if (!this.costs) {
      if (!lie) return undefined
      this.narrow("few")
    }
    this.open = true
    const { help } = this
    return {
      expected: lie?.evidence.filter((id) => book.includes(id)) ?? [],
      lit,
      ...(help &&
        help.hit === lie && {
          step: help.step,
          ...(helps(level) && { ruledOut: this.tried.get(lie) ?? new Set() }),
        }),
    }
  }

  /**
   * Holds something from the apron against the statement. If it is `about`
   * the one who speaks, those who are helped are told that they are near.
   */
  show(id: EntryId, level: Level, about: boolean): Outcome<T> {
    const known = this.here.filter((hit) => hit.evidence.includes(id))
    const hit = known.find((each) => !this.done.has(each))
    if (hit) {
      this.done.add(hit)
      if (hit.final) this.rounds = 0
      const after = this.won ? [] : this.next()
      return { after, hit, kind: hit.final ? "proof" : "dent" }
    }
    const { lie } = this
    const beside = this.hits.find(
      (each) =>
        each.beside && each.at === this.at && each.evidence.includes(id),
    )
    if (lie) this.tried.set(lie, new Set([...(this.tried.get(lie) ?? []), id]))
    if (known.length > 0)
      return { after: [...this.stall(), ...this.next()], kind: "said" }
    if (beside) {
      if (helps(level)) this.narrow()
      return { after: [], hit: beside, kind: "beside" }
    }
    const outcome = this.miss(id, level, about)
    if (helps(level) && outcome.kind !== "lost") this.narrow()
    return outcome
  }

  private miss(id: EntryId, level: Level, about: boolean): Outcome<T> {
    // It is true, only not of this. Nobody loses patience over that.
    if (this.hits.some((hit) => !hit.beside && hit.evidence.includes(id)))
      return { after: [], kind: "elsewhere" }
    if (helps(level) && about) return { after: [], kind: "near" }
    if (this.costs) this.misses++
    const { misses } = this
    if (misses >= PATIENCE) return { kind: "lost", misses }
    return {
      after: this.stall(),
      kind: "miss",
      misses,
      ...(helps(level) && { heard: this.heard }),
    }
  }

  private get here() {
    return this.hits.filter((hit) => !hit.beside && hit.at === this.at)
  }

  private get heard(): Heard {
    if (this.lie) return "lie"
    return this.here.length > 0 ? "weak" : "nothing"
  }

  private get lie() {
    return this.standing.find((hit) => hit.at === this.at)
  }

  /** How far the keeper has thought a lie over, while it still stands. */
  private get help() {
    const { thought } = this
    return thought && !this.done.has(thought.hit) ? thought : undefined
  }

  /** Helps with the lie at hand without being asked. */
  private narrow(least: "few" | "hint" = "hint") {
    const { help, lie } = this
    if (!lie) return
    const step = help?.hit === lie ? help.step : undefined
    this.thought = { hit: lie, step: nudged(step, least) }
  }

  /** The keeper gets nowhere, and in the end is told a little. */
  private stall(): Aftermath {
    this.rounds++
    const [lie] = this.standing
    if (!lie || this.rounds < STUCK) return []
    if (this.rounds === STUCK) return [{ kind: "hint" }]
    const evidence = this.rounds > STUCK + 1 ? lie.evidence : []
    return [{ at: lie.at, evidence, kind: "lie" }]
  }
}
