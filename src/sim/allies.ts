import type { AllyKind } from "../../shared/nights.ts"
import { areaOf, DT } from "./layout.ts"
import { meetRequests } from "./guests.ts"
import { flee, isActive } from "./nazis.ts"
import { throwWater } from "./sauna.ts"
import type { Nazi, NightState } from "./types.ts"
import { emit } from "./world.ts"

export const ALLY_COOLDOWN: Record<AllyKind, number> = {
  birgitta: 40,
  moose: 60,
  pertti: 25,
  playlist: 45,
  swan: 35,
}

export const MOOSE_SECONDS = 20
export const PLAYLIST_SECONDS = 25
export const ALLY_BONUS = 50

const target = (s: NightState, deckOnly: boolean) => {
  const candidates = s.nazis.filter(
    (nazi) => isActive(nazi) && (!deckOnly || areaOf(nazi.x) === "deck"),
  )
  const winding = candidates.find((nazi) => nazi.state === "windup")
  if (winding) return winding
  return candidates.reduce<Nazi | null>(
    (best, nazi) =>
      best === null || nazi.heat / nazi.tolerance > best.heat / best.tolerance
        ? nazi
        : best,
    null,
  )
}

export const allyReady = (s: NightState, kind: AllyKind) => {
  const ally = s.allies.find((candidate) => candidate.kind === kind)
  if (!ally || ally.cooldown > 0) return false
  if (kind === "birgitta") return target(s, false) !== null
  if (kind === "swan") return target(s, true) !== null
  return true
}

export const useAlly = (s: NightState, kind: AllyKind) => {
  const ally = s.allies.find((candidate) => candidate.kind === kind)
  if (!ally || !allyReady(s, kind)) return
  let targetId: number | null = null
  switch (kind) {
    case "pertti":
      throwWater(s.sauna, 3)
      emit(s, { amount: 1, type: "steam" })
      meetRequests(s)
      break
    case "birgitta":
    case "swan": {
      const nazi = target(s, kind === "swan")
      if (!nazi) return
      targetId = nazi.id
      flee(s, nazi, ALLY_BONUS)
      break
    }
    case "moose":
      s.effects.mooseLeft = MOOSE_SECONDS
      break
    case "playlist":
      s.effects.playlistLeft = PLAYLIST_SECONDS
      break
  }
  ally.cooldown = ALLY_COOLDOWN[kind]
  emit(s, { ally: kind, targetId, type: "ally" })
}

export const updateAllies = (s: NightState) => {
  for (const ally of s.allies) ally.cooldown = Math.max(0, ally.cooldown - DT)
  s.effects.mooseLeft = Math.max(0, s.effects.mooseLeft - DT)
  s.effects.playlistLeft = Math.max(0, s.effects.playlistLeft - DT)
  s.effects.nagLeft = Math.max(0, s.effects.nagLeft - DT)
}
