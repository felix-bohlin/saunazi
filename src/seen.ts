const SEEN = "ladles-seen"

/** Long enough for no two lines of the night to be taken for each other. */
const mark = (text: string) => {
  let hash = 0x811c9dc5
  for (let at = 0; at < text.length; at++)
    hash = Math.imul(hash ^ text.charCodeAt(at), 0x01000193)
  return (hash >>> 0).toString(36)
}

/**
 * Everything that has been said to the player, in this night and those before
 * it. It is kept when they start over, since that is when they need it.
 */
export class Seen {
  private readonly marks: Set<string>

  constructor() {
    let kept = ""
    try {
      kept = localStorage.getItem(SEEN) ?? ""
    } catch {
      // storage may be unavailable
    }
    this.marks = new Set(kept.split(" ").filter(Boolean))
  }

  get isEmpty() {
    return this.marks.size === 0
  }

  /** Whether it has been seen before now. From here on it has. */
  meet(text: string) {
    const key = mark(text)
    if (this.marks.has(key)) return true
    this.marks.add(key)
    try {
      localStorage.setItem(SEEN, [...this.marks].join(" "))
    } catch {
      // storage may be full or unavailable
    }
    return false
  }
}
