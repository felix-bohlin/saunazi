import { nextStep, nudged, type Asking, type Step } from "./help.ts"
import { counts, helps, type Level } from "./level.ts"
import type { EntryId } from "./notebook.ts"

export type Joined =
  | { kind: "none" }
  | { kind: "right" }
  /** A good idea that proves nothing yet. */
  | { id: EntryId; kind: "hunch" }
  | {
      /** Whether the keeper has been wrong often enough to be told more. */
      hint: boolean
      kind: "half" | "same" | "wrong"
      /** What was right, for those who are helped. */
      right?: EntryId
    }

/** Two things from the apron that give something new when put together. */
export class Deduction {
  /** What can stand for each half, best first. */
  readonly halves: readonly [EntryId[], EntryId[]]
  private readonly hunches: readonly EntryId[]
  /** How far the keeper has thought it over. */
  private step: Step | undefined
  /** What was right in the last pair, to go on with. */
  private kept: EntryId | undefined
  /** What has been tried and has nothing to do with it. */
  private readonly ruledOut = new Set<EntryId>()
  private misses = 0
  /** Holds until it is asked again, even if the level is changed. */
  private helped = false

  constructor(
    first: EntryId | EntryId[],
    second: EntryId | EntryId[],
    hunches: readonly EntryId[] = [],
  ) {
    this.halves = [[first].flat(), [second].flat()]
    this.hunches = hunches
  }

  /** What to ask for from the apron. */
  ask(level: Level, book: readonly EntryId[]): Asking {
    this.helped = helps(level)
    if (!counts(level)) this.step = nudged(this.step, "few")
    const { step } = this
    const kept = this.helped ? this.kept : undefined
    return {
      expected: this.halves.flatMap(
        (half) =>
          half.find((id) => id === kept) ??
          half.find((id) => book.includes(id)) ??
          [],
      ),
      lit: this.stuck && !step,
      ...(kept && { kept }),
      ...(this.helped && { ruledOut: this.ruledOut }),
      ...(step && { step }),
    }
  }

  /** Thinks it over once more. Asking for help is never a miss. */
  think() {
    this.step = nextStep(this.step)
  }

  /** Puts two things together. Changing your mind is not a miss. */
  join(picked: EntryId[]): Joined {
    const [x, y] = picked
    const hunch = picked.find((id) => this.hunches.includes(id))
    if (hunch) return { id: hunch, kind: "hunch" }
    if (!x) return { kind: "none" }
    const [a, b] = this.halves
    if (
      y &&
      ((a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x)))
    )
      return { kind: "right" }
    this.misses++
    const known = picked.filter((id) => a.includes(id) || b.includes(id))
    const [right] = known
    this.kept = right
    for (const id of picked) if (!known.includes(id)) this.ruledOut.add(id)
    if (this.helped) this.step = nudged(this.step)
    const hint = this.stuck && !this.helped
    if (y && known.length === picked.length) return { hint, kind: "same" }
    if (!right) return { hint, kind: "wrong" }
    return { hint, kind: "half", ...(this.helped && { right }) }
  }

  private get stuck() {
    return this.misses >= 2
  }
}
