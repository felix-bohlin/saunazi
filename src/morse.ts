import { nextStep, nudged, type Step } from "./help.ts"
import { counts, helps, type Level } from "./level.ts"

/** A rhythm that the keeper throws water in, a sign at a time. */
export class Morse {
  readonly code: string
  /** What has been thrown so far. */
  made = ""
  /** How much help there is: the hint first, and then the code itself. */
  step: Step | undefined
  private misses = 0

  constructor(code: string, level: Level) {
    this.code = code
    if (!counts(level)) this.step = "hint"
  }

  get full() {
    return this.made.length >= this.code.length
  }

  /** Whether to point out that there is help. */
  get lit() {
    return this.misses > 1 && !this.step
  }

  /** In the end the keeper is shown what to throw next. */
  get next() {
    return this.step === "answer" ? this.code[this.made.length] : undefined
  }

  add(sign: string) {
    this.made += sign
  }

  think() {
    this.step = nextStep(this.step)
  }

  /** Whether this was the rhythm. If it was not, it starts over. */
  heard(thrown: string, level: Level) {
    if (thrown === this.code) return true
    this.made = ""
    this.misses++
    if (helps(level)) this.step = nudged(this.step)
    return false
  }
}
