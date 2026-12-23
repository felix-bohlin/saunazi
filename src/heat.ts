/** Here people sweat, and it shows when they lie. */
export const SWEAT = 3
/** And here they get up and leave. */
export const TOO_HOT = 4

/** How hot it is while people are heard. The keeper decides how hot. */
export class Heat {
  level = 1

  get tells() {
    return this.level === SWEAT
  }

  /** A little water or a lot. True if it was too much, and they all go out. */
  throw(force: number) {
    this.level += force
    if (this.level < TOO_HOT) return false
    this.level = 1
    return true
  }

  /** It cools a little each time the statements start over. */
  cool() {
    this.level = Math.max(1, this.level - 1)
  }
}
