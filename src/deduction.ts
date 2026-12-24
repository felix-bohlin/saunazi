import { nextStep, type Step } from "./help.ts"
import type { EntryId } from "./notebook.ts"

/** Two things from the apron that give something new when put together. */
export class Deduction {
  /** What can stand for each half, best first. */
  readonly halves: readonly [EntryId[], EntryId[]]
  /** How far the keeper has thought it over. */
  step?: Step
  /** What was right in the last pair, to go on with. */
  kept?: EntryId | undefined
  /** What has been tried and has nothing to do with it. */
  readonly ruledOut = new Set<EntryId>()
  private misses = 0

  constructor(first: EntryId | EntryId[], second: EntryId | EntryId[]) {
    this.halves = [[first].flat(), [second].flat()]
  }

  /** Whether the keeper has been wrong often enough to be given the hint. */
  get stuck() {
    return this.misses >= 2
  }

  /** Helps without being asked, short of telling. */
  narrow(least: "few" | "hint" = "hint") {
    if (this.step === "few" || this.step === "answer") return
    this.step = least === "few" || this.step ? "few" : "hint"
  }

  /** Thinks it over once more. Asking for help is never a miss. */
  think() {
    this.step = nextStep(this.step)
  }

  /** Puts two things together. Changing your mind is not a miss. */
  join(picked: EntryId[]): "half" | "none" | "right" | "same" | "wrong" {
    const [x, y] = picked
    if (!x) return "none"
    const [a, b] = this.halves
    if (
      y &&
      ((a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x)))
    )
      return "right"
    this.misses++
    const known = [...a, ...b]
    this.kept = picked.find((id) => known.includes(id))
    for (const id of picked) if (!known.includes(id)) this.ruledOut.add(id)
    if (y && known.includes(x) && known.includes(y)) return "same"
    return known.includes(x) || (y && known.includes(y)) ? "half" : "wrong"
  }
}
