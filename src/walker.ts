import { FLOOR_Y } from "./layout.ts"

export type Point = { x: number; y: number }

const SPEED = 46

const raised = (y: number) => y < FLOOR_Y - 1

const REACH = 30

/** The spot nearest to `x` with room to everyone, or `x` if it is crowded. */
export const nearestFree = (
  x: number,
  others: { room: number; x: number }[],
  allowed: (x: number) => boolean = () => true,
) => {
  for (let step = 0; step <= REACH; step++)
    for (const at of [x + step, x - step])
      if (
        allowed(at) &&
        others.every((other) => Math.abs(other.x - at) >= other.room)
      )
        return at
  return x
}

/** How close to the floor or the seat they bend their knees, in pixels. */
const SETTLE = 5
/** How close behind another someone walks. */
const FOLLOW = 17
/** How far ahead they see that they have to go around someone. */
const AHEAD = 28
/** How far ahead they see someone coming the other way, which takes longer. */
const MEETS = 58
/** How far past someone they are before they step back in. */
const CLEAR = 17
/** How long they let others go first, in seconds, so that no one gets stuck. */
const PATIENCE = 2
/** How fast they step aside, in steps a second. */
const SIDESTEP = 7

/** Someone who stands somewhere, and can be told to walk somewhere else. */
export class Walker {
  flip = false
  x: number
  y: number
  /** How far they have stepped out towards the water, to go around others. */
  aside = 0
  /** True while they let someone in front of them get going. */
  waiting = false
  /** How long they have waited, in seconds, on this walk. */
  private waited = 0
  private path: Point[] = []
  private done: (() => void) | null = null

  constructor(at: Point) {
    this.x = at.x
    this.y = at.y
  }

  get walking() {
    return this.path.length > 0
  }

  /** Where they are going, or where they are if they stand still. */
  get destination(): Point {
    return this.path.at(-1) ?? { x: this.x, y: this.y }
  }

  /** The way they walk along the floor: -1, 1, or 0 if they do not. */
  get heading() {
    return this.path[0] ? Math.sign(this.path[0].x - this.x) : 0
  }

  /** Whether they are getting on or off a seat, near one end of the step. */
  get stepping() {
    const to = this.path[0]
    if (!to || to.x !== this.x || to.y === this.y) return false
    const left = Math.abs(to.y - this.y)
    const seat = Math.abs(this.y - FLOOR_Y)
    return left < SETTLE || (to.y < this.y && seat < SETTLE)
  }

  /** Puts them there at once, cutting short any walk. */
  place(at: Point, flip = false) {
    this.stop()
    this.x = at.x
    this.y = at.y
    this.flip = flip
    this.aside = 0
  }

  /**
   * Walks along the floor, stepping down from or up to a seat. Settles when
   * they arrive, or when something else cuts the walk short.
   */
  walk(to: Point, flip?: boolean) {
    this.stop()
    if (raised(this.y)) this.path.push({ x: this.x, y: FLOOR_Y })
    this.path.push({ x: to.x, y: FLOOR_Y })
    if (raised(to.y) || to.y > FLOOR_Y) this.path.push(to)
    return new Promise<void>((resolve) => {
      this.done = () => {
        if (flip !== undefined && !this.walking) this.flip = flip
        resolve()
      }
    })
  }

  /** Ends a walk where they are. */
  stop() {
    const { done } = this
    this.done = null
    done?.()
    this.path = []
    this.waiting = false
    this.waited = 0
  }

  /** Stands still for a moment, unless they have already done so for long. */
  wait(dt: number) {
    this.waited += dt
    this.waiting = dt > 0 && this.waited < PATIENCE
  }

  step(dt: number) {
    const target = this.path[0]
    if (!target) return
    const speed = SPEED * dt
    const dx = target.x - this.x
    const dy = target.y - this.y
    if (Math.abs(dx) > 0.01) this.flip = dx < 0
    this.x = Math.abs(dx) <= speed ? target.x : this.x + Math.sign(dx) * speed
    this.y =
      Math.abs(dy) <= speed * 0.7
        ? target.y
        : this.y + Math.sign(dy) * speed * 0.7
    if (this.x !== target.x || this.y !== target.y) return
    this.path.shift()
    if (!this.walking) this.stop()
  }
}

/** How far ahead `other` is, or how far behind if it is less than nothing. */
const gapTo = (walker: Walker, other: Walker) =>
  (other.x - walker.x) * walker.heading

/** Says who has to wait for someone, and who has to step aside. */
const manners = (walker: Walker, before: Walker[], after: Walker[]) => {
  const { destination, heading } = walker
  if (!heading) return { aside: false, wait: false }
  const others = [...before, ...after]
  const follows = others.some((other) => {
    const gap = gapTo(walker, other)
    const behind = gap > 0 || (gap === 0 && before.includes(other))
    return other.heading === heading && behind && gap < FOLLOW
  })
  const blocked = others.some((other) => {
    const gap = gapTo(walker, other)
    if (other.heading || gap >= (destination.x - walker.x) * heading)
      return false
    return gap > 0 ? gap < AHEAD : walker.aside > 0 && gap > -CLEAR
  })
  const meets = others.filter((other) => {
    const gap = gapTo(walker, other)
    return other.heading === -heading && gap < MEETS && gap > -CLEAR
  })
  // Of two who meet, the one who has already stepped aside goes on doing so.
  const yields = meets.some(
    (other) =>
      other.aside > walker.aside ||
      (other.aside === walker.aside && before.includes(other)),
  )
  return yields
    ? { aside: false, wait: follows || blocked }
    : { aside: blocked || meets.length > 0, wait: follows }
}

/**
 * Moves everyone on, so that nobody walks through anyone: they keep a distance
 * to whoever goes ahead of them, and step aside to pass the rest.
 */
export const stepAll = (walkers: Walker[], dt: number) => {
  const dry = walkers.filter(({ y }) => y <= FLOOR_Y)
  for (const [index, walker] of dry.entries()) {
    const { aside, wait } = manners(
      walker,
      dry.slice(0, index),
      dry.slice(index + 1),
    )
    walker.wait(wait ? dt : 0)
    const left = (aside ? 1 : 0) - walker.aside
    walker.aside += Math.sign(left) * Math.min(Math.abs(left), SIDESTEP * dt)
  }
  for (const walker of walkers) if (!walker.waiting) walker.step(dt)
}
