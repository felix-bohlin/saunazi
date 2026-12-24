import type Phaser from "phaser"
import type { Point } from "./walker.ts"

type Puff = Point & { age: number; seed: number; way: number }

/** How long a breath hangs in the air, in seconds, and how far it gets. */
const HANGS = 1.9
const DRIFT = 9
const RISE = 6
/** The parts of a puff, from its middle, in the order that they show. */
const PARTS = [
  [0, 0],
  [1, -1],
  [2, 0],
  [1, 1],
  [3, -1],
  [2, -2],
  [4, 0],
  [3, 1],
] as const

/** What people breathe out in the cold: a few pale pixels that thin out. */
export class Breath {
  private puffs: Puff[] = []

  get size() {
    return this.puffs.length
  }

  /** Lets out a breath from a mouth that faces right (1) or left (-1). */
  out(mouth: Point, way: -1 | 1) {
    this.puffs.push({ ...mouth, age: 0, seed: this.puffs.length % 3, way })
  }

  step(dt: number) {
    for (const puff of this.puffs) puff.age += dt / HANGS
    this.puffs = this.puffs.filter(({ age }) => age < 1)
  }

  draw(g: Phaser.GameObjects.Graphics) {
    g.clear()
    for (const { age, seed, way, x, y } of this.puffs) {
      // It comes out fast and then hangs there.
      const out = 1 - (1 - age) ** 2
      const shown = Math.min(PARTS.length, 2 + Math.floor(age * 12))
      const size = age > 0.25 ? 2 : 1
      const spread = 1 + age * 0.8
      g.fillStyle(0xe6f2f6, 0.95 * (1 - age))
      for (const [dx, dy] of PARTS.slice(0, shown))
        g.fillRect(
          Math.round(x + way * (1 + out * DRIFT + dx * spread)),
          Math.round(y - age * RISE + dy * spread - (seed - 1) * age),
          size,
          size,
        )
    }
  }

  clear() {
    this.puffs = []
  }
}
