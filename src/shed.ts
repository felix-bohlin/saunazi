import type Phaser from "phaser"
import { FLOOR_Y } from "./layout.ts"
import { SPOT } from "./scenery.ts"

/** Whoever is on the other side of the planks, and how near they are. */
export type Outside = { size: number; x: number }

/** How large they are when they walk by, and when they shut out the light. */
export const PASSING = 1.6
export const PRESSED = 7

const MIDDLE = SPOT.woodshed.x
/** As far to each side as the widest view shows. */
const REACH = 110
const CEILING = 74
const PITCH = 6
const GAP = 3
/** The battens across the wall, which the light does not come through. */
const BATTENS = [82, 136]
/** How far the light falls in over the floor. */
const SPILL = 26

/** What stands there, as height from the ground and how far to each side. */
const BODY = [
  { from: 0, half: 6, to: 2 },
  { from: 2, half: 4, to: 7 },
  { from: 7, half: 5, to: 15 },
  { from: 15, half: 4, to: 24 },
  { from: 24, half: 5, to: 27 },
  { from: 27, half: 1.5, to: 29 },
  { from: 29, half: 3, to: 36 },
  { from: 36, half: 2, to: 37 },
]

const covers = ({ size, x }: Outside, atX: number, up: number) => {
  // Close up there is nothing but them, from the ground to the roof.
  const part = BODY.find(({ from, to }) => up >= from * size && up < to * size)
  return !!part && Math.abs(atX + 0.5 - x) < part.half * size
}

/** It is the ice that shines, so there is more light the further down. */
const LIGHT = [0x22335a, 0x2b426c, 0x3a5982, 0x5079a4, 0x739cc3, 0x9fc4e8]

/** The wall of the woodshed from inside, with the light between its planks. */
export const drawShed = (
  g: Phaser.GameObjects.Graphics,
  outside: Outside | null,
) => {
  g.clear()
  g.fillStyle(0x020308).fillRect(MIDDLE - REACH, -240, REACH * 2, 700)
  g.fillStyle(0x07090f)
  g.fillRect(MIDDLE - REACH, CEILING, REACH * 2, FLOOR_Y - CEILING)
  const count = Math.ceil(REACH / PITCH)
  for (let index = -count; index <= count; index++) {
    const left = MIDDLE + index * PITCH + PITCH / 2 - GAP / 2
    g.fillStyle(0x0c1018).fillRect(left + GAP, CEILING, 1, FLOOR_Y - CEILING)
    // No two planks are sawn alike.
    const top = CEILING + 2 + (Math.abs(index * 5) % 7)
    for (let x = left; x < left + GAP; x++)
      for (let y = top; y < FLOOR_Y; y++) {
        if (outside && covers(outside, x, FLOOR_Y - 1 - y)) continue
        const part = (y - CEILING) / (FLOOR_Y - CEILING)
        const shade = Math.min(LIGHT.length - 1, (part * LIGHT.length) | 0)
        g.fillStyle(LIGHT[shade]!).fillRect(x, y, 1, 1)
      }
    if (outside && covers(outside, left, 0)) continue
    // It falls in over the floor, and leans away from the middle.
    for (let down = 0; down < SPILL; down++) {
      const x = left + Math.round((left - MIDDLE) * down * 0.012)
      g.fillStyle(0x9fc4e8, 0.34 * (1 - down / SPILL))
      g.fillRect(x, FLOOR_Y + 1 + down, GAP, 1)
    }
  }
  for (const y of BATTENS) {
    g.fillStyle(0x07090f).fillRect(MIDDLE - REACH, y, REACH * 2, 4)
    g.fillStyle(0x121824).fillRect(MIDDLE - REACH, y, REACH * 2, 1)
  }
}
