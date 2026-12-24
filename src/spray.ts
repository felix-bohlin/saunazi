import type Phaser from "phaser"
import type { Point } from "./walker.ts"

type Bit = {
  color: number
  floor: number
  life: number
  pull: number
  size: number
  vx: number
  vy: number
  x: number
  y: number
}

/** What is thrown up: from where, how fast in pixels a second, and how far. */
export type Burst = {
  at: Point
  colors: readonly number[]
  count: number
  /** Where it lands and is gone. */
  floor: number
  /** 1 throws it all to the right, -1 to the left and 0 to both sides. */
  lean?: number
  /** How wide it starts out, in pixels. */
  over?: number
  size?: number
  spread: number
  up: number
}

const GRAVITY = 190
/** Water from a ladle flies in a tighter bow, so that it comes from above. */
const POURED = 900
const LIFE = 2

export const WATER = [0xffffff, 0xbfe4ff, 0x9fc8f0, 0x6fa8d8] as const
export const FROST = [0xffffff, 0xe6f2f6, 0xc9dde7, 0x94b5cb] as const
export const SPARKS = [0xfff6c0, 0xffd36b, 0xff7b2e] as const

/** Drops, chips and sparks, drawn as pixels as large as those of the art. */
export class Spray {
  private bits: Bit[] = []

  get size() {
    return this.bits.length
  }

  burst({
    at,
    colors,
    count,
    floor,
    lean = 0,
    over = 4,
    size = 1,
    spread,
    up,
  }: Burst) {
    for (let index = 0; index < count; index++) {
      const side = (Math.random() * 2 - 1) * (1 - Math.abs(lean)) + lean
      this.bits.push({
        color: colors[index % colors.length]!,
        floor: floor + Math.random() * 3,
        life: LIFE,
        pull: GRAVITY,
        size: index % 3 ? 1 : size,
        vx: side * spread * (0.4 + Math.random() * 0.6),
        // Those in the middle go the highest.
        vy:
          -up * (1 - Math.abs(side - lean) * 0.45) * (0.5 + Math.random() / 2),
        x: at.x + (Math.random() - 0.5) * over,
        y: at.y,
      })
    }
  }

  /** Sends drops from one point to land on another, all of them in a row. */
  pour(from: Point, to: Point, seconds: number, count: number) {
    for (let index = 0; index < count; index++) {
      const s = seconds * (1 + (index / count) * 0.45)
      const x = to.x + (Math.random() - 0.5) * 8
      this.bits.push({
        color: WATER[index % WATER.length]!,
        floor: to.y,
        life: LIFE,
        pull: POURED,
        size: index % 2 ? 1 : 2,
        vx: (x - from.x) / s,
        vy: (to.y - from.y) / s - (POURED * s) / 2,
        x: from.x,
        y: from.y,
      })
    }
  }

  step(dt: number) {
    for (const bit of this.bits) {
      bit.vy += bit.pull * dt
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      bit.life -= dt
    }
    this.bits = this.bits.filter(
      ({ floor, life, vy, y }) => life > 0 && (vy < 0 || y < floor),
    )
  }

  draw(g: Phaser.GameObjects.Graphics) {
    g.clear()
    for (const { color, size, x, y } of this.bits)
      g.fillStyle(color).fillRect(Math.round(x), Math.round(y), size, size)
  }

  clear() {
    this.bits = []
  }
}
