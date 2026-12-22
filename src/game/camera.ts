import { areaOf, DOOR_X, HEIGHT, SAUNA_LEFT, WIDTH } from "../sim/layout.ts"
import type { NightState } from "../sim/types.ts"
import { urgentNazi } from "./input.ts"

export const MIN_VIEW = 160
export const PORTRAIT_TOP = 16
export const PORTRAIT_HEIGHT = 184
const SETTLE_RATE = 5

const CENTERS = {
  deck: (DOOR_X + WIDTH) / 2,
  inside: (SAUNA_LEFT + DOOR_X) / 2 + 4,
}

const centerOf = (x: number) => CENTERS[areaOf(x)]

export const viewWidth = (
  boxWidth: number,
  boxHeight: number,
  viewHeight = HEIGHT,
) =>
  Math.round(
    Math.min(WIDTH, Math.max(MIN_VIEW, (viewHeight * boxWidth) / boxHeight)),
  )

export const scrollTop = (viewHeight: number) =>
  Math.min(PORTRAIT_TOP, HEIGHT - viewHeight)

export const focusX = (s: NightState) => {
  const nazi = urgentNazi(s)
  if (nazi) return centerOf(nazi.x)
  const host = s.host
  return centerOf(host.state === "walk" ? host.targetX : host.x)
}

export const scrollFor = (focus: number, view: number) =>
  Math.round(Math.min(WIDTH - view, Math.max(0, focus - view / 2)))

export const settle = (current: number, target: number, seconds: number) => {
  const next =
    current + (target - current) * (1 - Math.exp(-seconds * SETTLE_RATE))
  return Math.abs(target - next) < 0.5 ? target : next
}

export const visible = (x: number, scroll: number, view: number, margin = 0) =>
  x >= scroll + margin && x <= scroll + view - margin
