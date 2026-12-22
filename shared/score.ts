import { naziCount, nightById, NIGHTS, type NightDef } from "./nights.ts"

export type Mode = "campaign" | "endless"

const NAZI_ALLOWANCE = 900
const BASE_ALLOWANCE = 1500
const ENDLESS_RATE = 60

const perSecond = (night: NightDef) =>
  night.maxGuests * 1.5 +
  12 +
  (NAZI_ALLOWANCE * naziCount(night)) / night.duration

export const maxScore = (night: NightDef, seconds: number) => {
  if (night.id === 0) return Math.ceil(seconds * ENDLESS_RATE + BASE_ALLOWANCE)
  const full =
    night.duration * (night.maxGuests * 1.5 + 12) +
    naziCount(night) * NAZI_ALLOWANCE +
    BASE_ALLOWANCE
  return Math.ceil(Math.min(full, seconds * perSecond(night) + BASE_ALLOWANCE))
}

export const boardFor = (mode: Mode, night: number) =>
  mode === "endless" ? "endless" : `night:${night}`

export const isValidNight = (mode: Mode, night: number) =>
  mode === "endless"
    ? night === 0
    : night >= 1 && nightById(night) !== undefined

export const CAMPAIGN_BOARD = "campaign"

export const BOARDS = [
  ...NIGHTS.map((night) => boardFor("campaign", night.id)),
  boardFor("endless", 0),
  CAMPAIGN_BOARD,
]

export const modeFor = (night: number): Mode =>
  night === 0 ? "endless" : "campaign"
