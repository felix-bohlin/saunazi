import { nextStep, nudged, type Step } from "./help.ts"
import { counts, helps, type Level } from "./level.ts"

const minutes = (time: string) => {
  const [h = 0, m = 0] = time.split(":").map(Number)
  return h * 60 + m
}

/** The first and last time the hands can be set to, and where they start. */
const FIRST = minutes("21:15")
const LAST = minutes("21:50")
const START = minutes("21:45")
/** From here on nobody could see to write. */
const DARK = "21:30"

const two = (digits: number) => `${digits}`.padStart(2, "0")

/** Minutes after midnight as they are shown on a clock. */
export const timeOf = (minute: number) =>
  `${two(Math.floor(minute / 60) % 24)}:${two(minute % 60)}`

/** A clock that the keeper sets to when something happened. */
export class Hands {
  private readonly answer: string
  private minute = START
  private step: Step | undefined

  constructor(answer: string) {
    this.answer = answer
  }

  get time() {
    return timeOf(this.minute)
  }

  turn(by: number) {
    this.minute = Math.max(FIRST, Math.min(LAST, this.minute + by))
  }

  /** Says that it was then. After the last step of help the hands go back. */
  set(time: string): "dark" | "right" | "wrong" {
    this.show()
    if (time === this.answer) return "right"
    return time > DARK ? "dark" : "wrong"
  }

  /** Thinks it over once more. In the end the hands show the answer. */
  think() {
    this.step = nextStep(this.step)
    this.show()
    return this.step
  }

  /** How much to tell those who are helped, once they have been wrong. */
  forgive(level: Level) {
    if (!helps(level) || this.step === "answer") return undefined
    this.step = nudged(this.step, counts(level) ? "hint" : "few")
    return this.step
  }

  private show() {
    if (this.step === "answer") this.minute = minutes(this.answer)
  }
}
