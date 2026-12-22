import { FLOOR_Y } from "./layout.ts"

export type Point = { x: number; y: number }

const SPEED = 46

const raised = (y: number) => y < FLOOR_Y - 1

/** Someone who stands somewhere, and can be told to walk somewhere else. */
export class Walker {
  flip = false
  x: number
  y: number
  private path: Point[] = []
  private done: (() => void) | null = null

  constructor(at: Point) {
    this.x = at.x
    this.y = at.y
  }

  get walking() {
    return this.path.length > 0
  }

  /** Puts them there at once, cutting short any walk. */
  place(at: Point, flip = false) {
    this.stop()
    this.x = at.x
    this.y = at.y
    this.flip = flip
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
