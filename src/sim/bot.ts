import type { NightDef } from "../../shared/nights.ts"
import { allyReady } from "./allies.ts"
import { hostAvailable } from "./host.ts"
import { areaOf } from "./layout.ts"
import { createNight, step } from "./night.ts"
import { felt, firePower } from "./sauna.ts"
import { choirExpected, poleReady } from "./traditions.ts"
import type { Command, NightState } from "./types.ts"

export type BotSkill = {
  reaction: number
  thinkEvery: number
}

export const GOOD_BOT: BotSkill = { reaction: 0.6, thinkEvery: 5 }
export const SLOPPY_BOT: BotSkill = { reaction: 1.6, thinkEvery: 15 }

export const decide = (s: NightState, skill: BotSkill): Command | null => {
  const host = s.host
  for (const nazi of s.nazis) {
    if (nazi.state !== "windup") continue
    if (nazi.windupTotal - nazi.stateTime < skill.reaction) continue
    if (hostAvailable(host) && areaOf(host.x) === areaOf(nazi.x))
      return { naziId: nazi.id, type: "intervene" }
    if (allyReady(s, "birgitta")) return { ally: "birgitta", type: "ally" }
    if (areaOf(nazi.x) === "deck" && allyReady(s, "swan"))
      return { ally: "swan", type: "ally" }
    if (hostAvailable(host)) return { naziId: nazi.id, type: "intervene" }
  }
  if (s.tick % skill.thinkEvery !== 0) return null
  if (
    poleReady(s) &&
    (s.vibe < 65 ||
      s.nazis.some(
        (nazi) => areaOf(nazi.x) === "deck" && nazi.state === "idle",
      ))
  )
    return { type: "pole" }
  const requests = s.guests.some((guest) => guest.request !== null)
  if (requests && allyReady(s, "pertti"))
    return { ally: "pertti", type: "ally" }
  if (
    s.objects.some((object) => object.kind === "gramophone") &&
    allyReady(s, "playlist")
  )
    return { ally: "playlist", type: "ally" }
  if (
    s.nazis.some(
      (nazi) => areaOf(nazi.x) === "deck" && nazi.state === "idle",
    ) &&
    allyReady(s, "moose")
  )
    return { ally: "moose", type: "ally" }
  if (host.state !== "idle") return null
  const object = s.objects[0]
  if (object) return { objectId: object.id, type: "removeObject" }
  if (s.night.hostHeat && host.heat > 72)
    return s.supplies.ice >= 1 && s.supplies.beer > 0
      ? { type: "bench" }
      : { type: "plunge" }
  if (s.supplies.ice >= 0.9) return { type: "plunge" }
  if (s.supplies.basket <= 1 && s.supplies.woodpile > 0)
    return { type: "woodpile" }
  const inside = s.guests.filter((guest) => guest.state === "sauna")
  const average =
    inside.length === 0
      ? 82
      : inside.reduce((sum, guest) => sum + (guest.lo + guest.hi) / 2, 0) /
        inside.length
  const target = choirExpected(s) ? Math.min(average, 70) : average
  if (
    s.sauna.air < target - 10 &&
    firePower(s.sauna) < 3.4 &&
    s.supplies.basket > 0
  )
    return { type: "stove" }
  if (firePower(s.sauna) < 1.6 && s.supplies.basket > 0)
    return { type: "stove" }
  if (s.supplies.bucket === 0) return { type: "plunge" }
  if (requests || (felt(s.sauna, 0) < target - 3 && s.sauna.stones > 150))
    return { type: "bucket" }
  return null
}

export const playNight = (
  night: NightDef,
  seed: number,
  skill: BotSkill | null,
  maxSeconds = 600,
) => {
  const s = createNight(night, seed)
  const commands: [number, Command][] = []
  while (!s.ended && s.tick < maxSeconds * 10) {
    const command = skill ? decide(s, skill) : null
    if (command) commands.push([s.tick, command])
    step(s, command ? [command] : [])
  }
  return { commands, state: s }
}
