import type { NightDef } from "../../shared/nights.ts"
import { DT } from "./layout.ts"
import type { Sauna } from "./types.ts"
import { clamp } from "./world.ts"

export const LOG_BURN = 36
export const MAX_STEAM = 1.6

export const createSauna = (): Sauna => ({
  air: 72,
  blockedBy: null,
  logs: [LOG_BURN * 0.5, LOG_BURN * 0.8],
  steam: 0,
  stones: 220,
})

export const firePower = (sauna: Sauna) => {
  let power = 0
  for (const left of sauna.logs) {
    const age = LOG_BURN - left
    power += Math.min(1, (age + 1) / 5) * Math.min(1, left / 6)
  }
  return Math.min(4, power)
}

export const updateSauna = (
  sauna: Sauna,
  night: NightDef,
  outsideTemp = night.outsideTemp,
) => {
  sauna.logs = sauna.logs.map((left) => left - DT).filter((left) => left > 0)
  const stonesTarget = 40 + firePower(sauna) * 100
  sauna.stones += (stonesTarget - sauna.stones) * 0.035 * DT
  const chill = Math.max(0, 12 - outsideTemp) * 0.35 * night.stoveLoss
  const airTarget = 18 + (sauna.stones - 20) * 0.27 - chill
  sauna.air += (airTarget - sauna.air) * 0.06 * night.stoveLoss * DT
  sauna.steam = Math.max(0, sauna.steam - sauna.steam * 0.13 * DT)
}

export const addLog = (sauna: Sauna) => {
  sauna.logs.push(LOG_BURN)
}

export const throwWater = (sauna: Sauna, multiplier = 1) => {
  const amount = 0.32 * clamp((sauna.stones - 80) / 180, 0.15, 1.5) * multiplier
  sauna.steam = Math.min(MAX_STEAM, sauna.steam + amount)
  sauna.stones = Math.max(20, sauna.stones - 5)
  sauna.air += 1.5
  return amount
}

export const felt = (sauna: Sauna, tier: number) =>
  sauna.air + sauna.steam * 22 + tier * 6
