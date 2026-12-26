import { BUCKET_X, DOOR_X, FLOOR_Y, STOVE_X } from "./layout.ts"
import type { Point } from "./walker.ts"

export const SEAT_Y = [136, 126] as const

export const LOWER_BENCH_X = 90
export const STOVE = { bottom: FLOOR_Y, left: STOVE_X - 8, top: 112, width: 16 }
export const FIRE = { x: STOVE_X - 5, y: 135 }
export const STONES = { x: STOVE_X, y: 116 }

export const BUCKET = { x: BUCKET_X, y: FLOOR_Y }
export const DOOR = { x: DOOR_X - 4, y: FLOOR_Y - 34 }

export const INTERIOR_LAMP = { x: 122, y: 92 }
export const BRIDGE_Y = 88
export const HORIZON_Y = 110
/** Where what is seen under the ice begins, behind the edge of it. */
export const DEEP_Y = 186

export const CRANE_LIGHTS = [
  { x: 22, y: 26 },
  { x: 104, y: 20 },
  { x: 268, y: 14 },
  { x: 350, y: 30 },
]

export const STRING_LIGHTS = Array.from({ length: 12 }, (_, index) => {
  const x = 282 + index * 7
  const t = (index + 0.5) / 12
  return { x, y: Math.round(103 + Math.sin(t * Math.PI) * 5) }
})

export const BRIDGE_LAMPS = Array.from({ length: 9 }, (_, index) => ({
  x: 14 + index * 46,
  y: BRIDGE_Y - 7,
}))

export const INSIDE = { x: 116, y: 118 }

export const BENCH = {
  lower: [112, 128, 144, 160, 176].map((x) => ({ x, y: SEAT_Y[0] })),
  upper: [100, 116, 132, 148, 164].map((x) => ({ x, y: SEAT_Y[1] })),
}

export const SPOT = {
  agdaCorner: { x: 378, y: FLOOR_Y },
  agdaCrate: { x: 267, y: 141 },
  agdaSwim: { x: 254, y: 167 },
  tommySeat: { x: 132, y: SEAT_Y[1] },
  bucket: { x: 84, y: FLOOR_Y },
  clogRack: { x: 284, y: FLOOR_Y },
  clogsInside: { x: 179, y: FLOOR_Y },
  deck: { x: 232, y: FLOOR_Y },
  /** Out on the bay, in the gap where even the narrowest screen shows it. */
  farLight: { x: 267, y: 119 },
  gangway: { x: 400, y: FLOOR_Y },
  hutBench: { x: 320, y: 140 },
  hutBenchLeft: { x: 304, y: 140 },
  hutDoor: { x: 288, y: FLOOR_Y },
  keyBoard: { x: 322, y: FLOOR_Y },
  ladder: { x: 240, y: FLOOR_Y },
  ledger: { x: 354, y: FLOOR_Y },
  locker7: { x: 306, y: FLOOR_Y },
  lowerSeat: { x: 158, y: SEAT_Y[0] },
  perttiSeat: { x: 114, y: SEAT_Y[1] },
  saunaDoor: { x: 178, y: FLOOR_Y },
  stove: { x: 72, y: FLOOR_Y },
  switch: { x: 214, y: FLOOR_Y },
  viviSeat: { x: 150, y: SEAT_Y[1] },
  woodshed: { x: 208, y: FLOOR_Y },
} satisfies Record<string, Point>

/** Where the places away from the sauna are put up, one at a time. */
export const ELSEWHERE = { width: 200, x: 700, y: 118 }
