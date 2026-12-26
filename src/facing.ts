import { DOOR_X } from "./layout.ts"
import type { Cast } from "./scene.ts"

/** Someone on the set, and where they are or are on their way to. */
export type Standing = { id: Cast; x: number }

export type Way = "left" | "right"

/** Someone who should turn, and which way. */
export type Turn = { id: Cast; way: Way }

/** Whom a line is said to, or everyone at once. */
export type Listener = Cast | "all"

/** How close two can be before it no longer matters which way they look. */
const TOUCHING = 3

/** What someone is only called to their face. The rest is said of them too. */
const CALLED: [Cast, RegExp][] = [
  ["keeper", /\bbadmästarn\b|\{name\}/i],
  ["kallfors", /\bdirektörn\b/i],
  ["kling", /\bkonstapeln\b/i],
]

const indoors = ({ x }: Standing) => x < DOOR_X - 4

/** The side of `from` that most of the others are on, if there is one. */
const crowd = (from: Standing, others: Standing[]): Way | null => {
  const sides = others.reduce(
    (sum, { x }) =>
      sum + (Math.abs(x - from.x) < TOUCHING ? 0 : Math.sign(x - from.x)),
    0,
  )
  return sides === 0 ? null : sides < 0 ? "left" : "right"
}

const turns = (from: Standing, heard: Standing[]): Turn[] => {
  const keeper = heard.find(({ id }) => id === "keeper")
  const looks = [
    { id: from.id, way: crowd(from, heard) },
    ...(keeper ? [{ id: keeper.id, way: crowd(keeper, [from]) }] : []),
  ]
  return looks.flatMap(({ id, way }) => (way ? [{ id, way }] : []))
}

/** Keeps track of who talks to whom, so that they can face each other. */
export class Talk {
  private speaker: Cast | null = null
  private listener: Listener | null = null

  /** Whoever speaks next is not answering what was said before. */
  end() {
    this.speaker = null
    this.listener = null
  }

  /** The keeper has said something in a choice, or done something. */
  answer() {
    if (this.speaker === "keeper") return
    this.listener = this.speaker
    this.speaker = "keeper"
  }

  /**
   * Who should turn when `who` says `text`: whoever speaks, and the keeper if
   * it is said to them. The others look where they like. Unless it is given or
   * heard whom it is said to, it is said to whoever spoke last, and to all in
   * the room if nobody did.
   */
  say(
    who: Cast,
    text: string,
    people: Standing[],
    to: Listener | null = null,
  ): Turn[] {
    const from = people.find(({ id }) => id === who)
    const listener = to ?? this.guess(who, text)
    this.speaker = who
    this.listener = listener
    // It can be said to someone who does not hear it.
    if (!from || (to && to !== "all" && !people.some(({ id }) => id === to)))
      return []
    const others = people.filter(({ id }) => id !== who)
    const near = others.filter((other) => indoors(other) === indoors(from))
    const one = others.find(({ id }) => id === listener)
    // Who has left the room is only spoken to if they are called.
    if (one && (to || near.includes(one) || this.calls(who, text) === one.id))
      return turns(from, [one])
    return turns(from, near)
  }

  private calls(who: Cast, text: string) {
    return CALLED.find(([id, called]) => id !== who && called.test(text))?.[0]
  }

  private guess(who: Cast, text: string) {
    return (
      this.calls(who, text) ??
      (this.speaker === who ? this.listener : this.speaker)
    )
  }
}
