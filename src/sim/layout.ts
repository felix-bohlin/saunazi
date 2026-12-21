export const WIDTH = 384
export const HEIGHT = 216
export const TICK_RATE = 10
export const DT = 1 / TICK_RATE

export const FLOOR_Y = 150
export const WATER_Y = 162

export const SAUNA_LEFT = 40
export const DOOR_X = 190
export const STOVE_X = 60
export const BUCKET_X = 76
export const WOODPILE_X = 206
export const PLUNGE_X = 246
export const CRATE_X = 358
export const ENTRY_X = 400

export const SEATS = [
  { tier: 1, x: 96 },
  { tier: 1, x: 114 },
  { tier: 1, x: 132 },
  { tier: 1, x: 150 },
  { tier: 1, x: 168 },
  { tier: 0, x: 104 },
  { tier: 0, x: 122 },
  { tier: 0, x: 140 },
  { tier: 0, x: 158 },
  { tier: 0, x: 176 },
] as const

export const BENCH_SEATS = [298, 312, 326, 340] as const

export const DECK_SPOTS = [218, 230, 266, 280, 290, 372] as const

export const LANDING_X = {
  dinghy: 252,
  parachute: 300,
  uboat: 252,
  zeppelin: 320,
}

export const WALK_SPEED = 42
export const RUN_SPEED = 70

export const areaOf = (x: number) => (x < DOOR_X ? "inside" : "deck")
