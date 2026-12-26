import { FLOOR_Y, WIDTH } from "./layout.ts"

/** It cracks in two steps before there is a hole in it. */
export type IceState = "broken" | "chipped" | "cracked" | "hole" | "whole"

/** Open water in the ice, as an oval. */
type Opening = { rx: number; ry: number; x: number; y: number }

/** A row of ice in one colour. */
export type Strip = { color: number; w: number; x: number; y: number }

const TOP = FLOOR_Y + 7
/** Where the ice is cut through, give or take, and seen from the side. */
const EDGE = TOP + 34

const SHEET = 0x7d9fba
const SHEEN = 0x94b5cb
const SNOW = 0xc9dde7
const RIM = 0xe6f2f6
const CRACK = 0x52748f
const UNDER = 0x37547a
/** The cut from the snow down, as the light goes out of it. */
const CUT = [0x9cc3d6, 0x79a3bd, 0x5d87a6, 0x456b8e, UNDER, UNDER, 0x2a4468]

/** Where Agda has broken it, by the ladder. */
const HOLE: Opening = { rx: 18, ry: 9, x: 250, y: TOP + 8 }
/** And where someone has gone through it. */
const BROKEN: Opening = { rx: 27, ry: 13, x: 250, y: TOP + 10 }

/** The buoys have frozen in, with a little water around each. */
const BUOYS: Opening[] = [
  { rx: 6, ry: 4, x: 8, y: 168 },
  { rx: 6, ry: 4, x: 18, y: 166 },
  { rx: 6, ry: 4, x: 262, y: 178 },
  { rx: 6, ry: 4, x: 372, y: 172 },
]

/** What is left floating there. The largest is where the glasses lie. */
const SHARDS = [
  { h: 7, w: 24, x: 241, y: TOP - 1 },
  { h: 3, w: 6, x: 230, y: TOP + 5 },
  { h: 3, w: 8, x: 236, y: TOP + 13 },
  { h: 2, w: 5, x: 262, y: TOP + 11 },
]

/** Cracks, from the pontoon and out. */
const CRACKS = [22, 71, 128, 159, 222, 283, 317, 361]

const noise = (x: number, y: number) => {
  const wave = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return wave - Math.floor(wave)
}

/** Drifts, which are long and low and lie a little here and there. */
const snowy = (x: number, y: number, snow: number) =>
  Math.sin(x * 0.11 + y * 0.9) + Math.sin(x * 0.047 - y * 0.35) >
  1.15 - snow * 0.85

const edge = (x: number) =>
  EDGE +
  Math.round(
    Math.sin(x * 0.09) * 2 +
      Math.sin(x * 0.23 + 1) * 1.5 +
      noise(x >> 2, 3) * 2,
  )

/** How thick the ice is, with a little hanging down here and there. */
const thickness = (x: number) =>
  5 + Math.round(Math.sin(x * 0.17) * 0.8 + noise(x >> 1, 7) * 1.4)

const cracked = (x: number, y: number) =>
  CRACKS.some((from, index) => {
    const lean = index % 2 ? -1 : 1
    const depth = y - TOP
    const bend = Math.round(depth * 0.55 + Math.sin(depth * 0.8 + index) * 1.4)
    return depth < 12 + ((index * 7) % 14) && x === from + lean * bend
  })

/** How far the cracks have run from where the ice was struck, in pixels. */
const STRUCK: Partial<Record<IceState, number>> = { chipped: 8, cracked: 19 }
const RAYS = 9

/** A star of cracks, flattened since the ice is seen from the side. */
const struck = (reach: number, x: number, y: number) => {
  const dx = x - HOLE.x
  const dy = (y - (TOP + 4)) * 2
  const far = Math.hypot(dx, dy)
  if (far > reach) return false
  if (far < 2.5) return true
  const turn = (Math.atan2(dy, dx) / (Math.PI * 2)) * RAYS
  const off = Math.abs(turn + Math.sin(far * 0.7) * 0.16 - Math.round(turn))
  return (off / RAYS) * Math.PI * 2 * far < 0.8
}

const inside = ({ rx, ry, x: cx, y: cy }: Opening, x: number, y: number) => {
  // Broken off rather than cut out, so the sides are uneven.
  const rough = 1 + (noise(x >> 1, y >> 1) - 0.5) * 0.22
  return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < rough
}

/**
 * The thin ice that has formed around the pontoon tonight. Gunde keeps a pool
 * open wherever he is. The more it has snowed, from 0 to 1, the larger the drifts.
 */
export const iceStrips = (
  state: IceState,
  pool: Opening,
  snow = 0,
): Strip[] => {
  const openings = [pool, ...BUOYS]
  if (state === "hole") openings.push(HOLE)
  if (state === "broken") openings.push(BROKEN)
  const open = (x: number, y: number) =>
    openings.some((opening) => inside(opening, x, y))

  const reach = STRUCK[state]

  const colorAt = (x: number, y: number) => {
    const end = edge(x)
    if (y >= end) {
      const down = y - end
      const thick = thickness(x)
      if (down >= thick) return null
      return CUT[down === thick - 1 ? CUT.length - 1 : down]!
    }
    if (open(x, y)) return null
    if (y === end - 1 || open(x, y + 1) || open(x - 1, y) || open(x + 1, y))
      return RIM
    // The side of the ice, seen across the water.
    if (y > TOP && open(x, y - 1)) return RIM
    if (reach && struck(reach, x, y)) return UNDER
    if (cracked(x, y)) return CRACK
    if (snowy(x, y, snow)) return SNOW
    return (x + y * 3) % 11 < 2 && y % 3 === 0 ? SHEEN : SHEET
  }

  const strips: Strip[] = []
  for (let y = TOP; y <= EDGE + 14; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const color = colorAt(x, y)
      if (color === null) continue
      const last = strips.at(-1)
      if (last?.color === color && last.y === y && last.x + last.w === x)
        last.w++
      else strips.push({ color, w: 1, x, y })
    }
  }

  const plate = (x: number, y: number, w: number, h: number) => {
    for (let row = 0; row < h; row++) {
      const inset = row === 0 || row === h - 1 ? 1 : 0
      const color = row === 0 ? RIM : row === h - 1 ? UNDER : SHEEN
      strips.push({ color, w: w - inset * 2, x: x + inset, y: y + row })
    }
  }
  if (state === "broken") for (const { h, w, x, y } of SHARDS) plate(x, y, w, h)
  return strips
}
