import { nextStep, type Step } from "./help.ts"
import { helps, type Level } from "./level.ts"
import type { Speaker } from "./story.ts"

/** Some people, one of whom the keeper is to point out. */
export class Lineup {
  /** Those who are left to choose among. */
  people: readonly Speaker[]
  private readonly answer: Speaker
  /** How far the keeper has thought it over. */
  step: Step | undefined
  private misses = 0
  private last: Speaker | undefined

  constructor(among: readonly Speaker[], answer: Speaker) {
    this.people = among
    this.answer = answer
  }

  /** Whether to point out that there is help. */
  get lit() {
    return this.misses > 1 && !this.step
  }

  /**
   * Thinks it over once more: first a hint, then all but two are out of the
   * question, and then all but one. True if it is time for the hint.
   */
  think() {
    this.step = nextStep(this.step)
    if (this.step === "hint") return true
    const others = this.people.filter((id) => id !== this.answer)
    const left = this.step === "few" ? others.slice(0, 1) : []
    this.people = this.people.filter(
      (id) => id === this.answer || left.includes(id),
    )
    return false
  }

  /** Points someone out. True if it was them. */
  point(who: Speaker | undefined) {
    if (who === this.answer) return true
    this.misses++
    this.last = who
    return false
  }

  /**
   * What is done for those who are helped once they have been wrong: they do
   * not have to consider that one again. True if it is time for the hint.
   */
  forgive(level: Level) {
    if (!helps(level)) return false
    this.people = this.people.filter((id) => id !== this.last)
    if (this.step) return false
    this.step = "hint"
    return true
  }
}
