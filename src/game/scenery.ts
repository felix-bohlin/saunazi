import {
  BUCKET_X,
  CRATE_X,
  DOOR_X,
  FLOOR_Y,
  PLUNGE_X,
  STOVE_X,
  WOODPILE_X,
} from "../sim/layout.ts"

export const SEAT_Y = [136, 126] as const
export const BENCH_Y = 138
export const LOWER_BENCH_X = 90
export const STOVE = { bottom: FLOOR_Y, left: STOVE_X - 8, top: 112, width: 16 }
export const FIRE = { x: STOVE_X - 5, y: 135 }
export const STONES = { x: STOVE_X, y: 116 }
export const BASKET = { x: STOVE_X - 13, y: FLOOR_Y }
export const BUCKET = { x: BUCKET_X, y: FLOOR_Y }
export const DOOR = { x: DOOR_X - 4, y: FLOOR_Y - 34 }
export const WOODPILE = { x: WOODPILE_X, y: FLOOR_Y }
export const CRATE = { x: CRATE_X, y: FLOOR_Y }
export const PLUNGE = { x: PLUNGE_X, y: 164 }
export const INTERIOR_LAMP = { x: 122, y: 92 }
export const BRIDGE_Y = 88
export const HORIZON_Y = 110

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
