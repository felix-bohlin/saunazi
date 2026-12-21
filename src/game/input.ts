import { naziById } from "../sim/nazis.ts"
import {
  BUCKET_X,
  CRATE_X,
  FLOOR_Y,
  PLUNGE_X,
  STOVE_X,
  WOODPILE_X,
} from "../sim/layout.ts"
import { POLE_X } from "../sim/traditions.ts"
import type { Command, NightState } from "../sim/types.ts"

type Zone = {
  bottom: number
  command: Command
  left: number
  right: number
  top: number
}

export const ZONES: Zone[] = [
  {
    bottom: FLOOR_Y + 2,
    command: { type: "stove" },
    left: STOVE_X - 22,
    right: STOVE_X + 10,
    top: 96,
  },
  {
    bottom: FLOOR_Y + 4,
    command: { type: "bucket" },
    left: BUCKET_X - 8,
    right: BUCKET_X + 16,
    top: 118,
  },
  {
    bottom: FLOOR_Y + 4,
    command: { type: "woodpile" },
    left: WOODPILE_X - 14,
    right: WOODPILE_X + 14,
    top: 122,
  },
  {
    bottom: 196,
    command: { type: "plunge" },
    left: PLUNGE_X - 14,
    right: PLUNGE_X + 14,
    top: 126,
  },
  {
    bottom: FLOOR_Y + 4,
    command: { type: "bench" },
    left: 284,
    right: CRATE_X + 10,
    top: 112,
  },
]

const NAZI_REACH_X = 16
const NAZI_REACH_UP = 36
const NAZI_REACH_DOWN = 10
const OBJECT_REACH = 14

export const pick = (s: NightState, x: number, y: number): Command | null => {
  let best: { distance: number; id: number } | null = null
  for (const nazi of s.nazis) {
    if (nazi.state !== "windup") continue
    const dx = Math.abs(nazi.x - x)
    const footY = nazi.seat !== null ? FLOOR_Y - 14 : FLOOR_Y
    if (
      dx > NAZI_REACH_X ||
      y < footY - NAZI_REACH_UP ||
      y > footY + NAZI_REACH_DOWN
    )
      continue
    if (!best || dx < best.distance) best = { distance: dx, id: nazi.id }
  }
  if (best) return { naziId: best.id, type: "intervene" }

  for (const object of s.objects) {
    const objectY = object.kind === "sausage" ? 112 : FLOOR_Y - 6
    if (
      Math.abs(object.x - x) <= OBJECT_REACH &&
      Math.abs(objectY - y) <= OBJECT_REACH
    )
      return { objectId: object.id, type: "removeObject" }
  }

  if (
    s.night.tradition?.kind === "midsummer" &&
    x >= POLE_X - 10 &&
    x <= POLE_X + 12 &&
    y >= FLOOR_Y - 64 &&
    y <= FLOOR_Y + 2
  )
    return { type: "pole" }

  for (const zone of ZONES)
    if (x >= zone.left && x <= zone.right && y >= zone.top && y <= zone.bottom)
      return zone.command
  return null
}

export const urgentNazi = (s: NightState) => {
  let best: { id: number; left: number } | null = null
  for (const nazi of s.nazis) {
    if (nazi.state !== "windup") continue
    if (!best || nazi.stateTime < best.left)
      best = { id: nazi.id, left: nazi.stateTime }
  }
  return best ? naziById(s, best.id) : undefined
}

export const KEYS: Record<string, Command["type"]> = {
  Digit1: "stove",
  Digit2: "bucket",
  Digit3: "woodpile",
  Digit4: "plunge",
  Digit5: "bench",
  Digit6: "pole",
}

export const ALLY_KEYS = ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT"] as const
