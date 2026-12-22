import type { NightDef } from "../../shared/nights.ts"
import { CHOIR_SIZE, presentGuests, spawnGuest } from "./guests.ts"
import { BASKET_SIZE } from "./host.ts"
import { areaOf, DOOR_X, DT, ENTRY_X, WALK_SPEED } from "./layout.ts"
import { interrupt, isActive } from "./nazis.ts"
import { chance, pick } from "./rng.ts"
import type {
  Guest,
  NightState,
  TraditionPhase,
  TraditionState,
} from "./types.ts"
import { addVibe, emit, moveToward, say, seconds } from "./world.ts"

export const CHOIR_WARNING = 20
export const DANCE_SECONDS = 10
export const POLE_COOLDOWN = 45
export const POLE_X = 270
export const SONG_COOLDOWN = 30
export const TOMTE_GIFTS_AT = 2.5
export const TOMTE_SPOT = DOOR_X + 26

export const createTradition = (night: NightDef): TraditionState => ({
  bonfire: false,
  cooldown: night.tradition?.at ?? 0,
  dance: 0,
  fired: false,
  tomte: null,
  warned: false,
})

const announce = (s: NightState, phase: TraditionPhase) => {
  const tradition = s.night.tradition
  if (tradition) emit(s, { kind: tradition.kind, phase, type: "tradition" })
}

const cheer = (s: NightState, chill: number, vibe: number) => {
  for (const guest of presentGuests(s)) guest.chill += chill
  addVibe(s, vibe)
}

const outdoors = (guest: Guest) =>
  ["beer", "rest", "sing", "wait"].includes(guest.state)

export const choirExpected = (s: NightState) =>
  s.night.tradition?.kind === "lucia" &&
  ((s.tradition.warned && !s.tradition.fired) ||
    s.guests.some((guest) => guest.kind === "lucia"))

const updateLucia = (s: NightState, at: number) => {
  const t = seconds(s)
  if (!s.tradition.warned && t >= at - CHOIR_WARNING) {
    s.tradition.warned = true
    announce(s, "coming")
  }
  if (!s.tradition.fired && t >= at) {
    s.tradition.fired = true
    for (let index = 0; index < CHOIR_SIZE; index++)
      spawnGuest(s, "lucia", index * 14).wantCycles = 1
    announce(s, "arrive")
  }
  const choir = s.guests.filter(
    (guest) => guest.state === "sing" && guest.x === guest.targetX,
  )
  if (choir.length === 0) return
  for (const guest of presentGuests(s))
    if (guest.state !== "sing") guest.chill += 0.5 * DT
  addVibe(s, 0.2 * DT)
  if (chance(s.rng, 0.015))
    say(s, "guest", pick(s.rng, choir).id, "guest.lucia")
}

const updateCrayfish = (s: NightState) => {
  if (s.tradition.cooldown > 0) return
  const drinkers = s.guests.filter((guest) => guest.state === "beer")
  if (drinkers.length + (s.host.state === "bench" ? 1 : 0) < 2) return
  s.tradition.cooldown = SONG_COOLDOWN
  cheer(s, 6, 4)
  announce(s, "song")
  const singer = drinkers[0]
  if (singer) say(s, "guest", singer.id, "guest.skal")
}

const giveGifts = (s: NightState) => {
  if (s.vibe >= 50) {
    s.supplies.basket = BASKET_SIZE
    s.supplies.beer += 6
    cheer(s, 8, 6)
    say(s, "visitor", 0, "tomte.gift")
    announce(s, "gift")
  } else {
    s.supplies.basket = Math.min(BASKET_SIZE, s.supplies.basket + 2)
    say(s, "visitor", 0, "tomte.small")
    announce(s, "smallGift")
  }
  const naughty = s.nazis.filter(isActive)
  if (naughty.length === 0) return
  for (const nazi of naughty) nazi.heat += nazi.tolerance * 0.35
  const first = naughty[0]
  if (first) say(s, "nazi", first.id, "nazi.coal")
  announce(s, "coal")
}

const joinSauna = (s: NightState, x: number) => {
  const guest = spawnGuest(s, "tomte")
  guest.x = x
  guest.targetX = x
  say(s, "guest", guest.id, "tomte.sauna")
}

const updateChristmas = (s: NightState, at: number) => {
  if (!s.tradition.fired && seconds(s) >= at) {
    s.tradition.fired = true
    s.tradition.tomte = { state: "arrive", time: 0, x: ENTRY_X }
    announce(s, "arrive")
  }
  const tomte = s.tradition.tomte
  if (!tomte) return
  tomte.time += DT
  switch (tomte.state) {
    case "arrive":
      tomte.x = moveToward(tomte.x, TOMTE_SPOT, WALK_SPEED * DT)
      if (tomte.x !== TOMTE_SPOT) break
      tomte.state = "knock"
      tomte.time = 0
      say(s, "visitor", 0, "tomte.knock")
      break
    case "knock":
      if (tomte.time < TOMTE_GIFTS_AT) break
      giveGifts(s)
      tomte.state = "give"
      tomte.time = 0
      break
    case "give":
      if (tomte.time < 3) break
      s.tradition.tomte = null
      joinSauna(s, tomte.x)
      break
  }
}

const updateValborg = (s: NightState, at: number) => {
  if (!s.tradition.fired && seconds(s) >= at) {
    s.tradition.fired = true
    s.tradition.bonfire = true
    cheer(s, 10, 6)
    announce(s, "light")
    const singer = presentGuests(s)[0]
    if (singer) say(s, "guest", singer.id, "guest.spring")
  }
  if (!s.tradition.bonfire) return
  for (const guest of presentGuests(s))
    if (outdoors(guest)) guest.chill += 0.4 * DT
}

export const poleReady = (s: NightState) =>
  s.night.tradition?.kind === "midsummer" &&
  s.tradition.cooldown <= 0 &&
  s.tradition.dance <= 0

export const dancing = (s: NightState) => s.tradition.dance > 0

export const startDance = (s: NightState) => {
  if (!poleReady(s)) return false
  s.tradition.dance = DANCE_SECONDS
  s.tradition.cooldown = POLE_COOLDOWN + DANCE_SECONDS
  announce(s, "dance")
  const dancers = s.nazis.filter(
    (nazi) => isActive(nazi) && areaOf(nazi.x) === "deck",
  )
  for (const nazi of dancers) interrupt(s, nazi)
  const nazi = dancers[0]
  if (nazi) say(s, "nazi", nazi.id, "nazi.frog")
  const present = presentGuests(s)
  const guest = present.find(outdoors) ?? present[0]
  if (guest) say(s, "guest", guest.id, "guest.frog")
  return true
}

const updateMidsummer = (s: NightState) => {
  if (!dancing(s)) return
  s.tradition.dance = Math.max(0, s.tradition.dance - DT)
  for (const guest of presentGuests(s)) guest.chill += 1.2 * DT
  addVibe(s, 0.6 * DT)
  for (const nazi of s.nazis)
    if (isActive(nazi) && areaOf(nazi.x) === "deck") nazi.heat += 4 * DT
}

export const updateTraditions = (s: NightState) => {
  const tradition = s.night.tradition
  if (!tradition) return
  s.tradition.cooldown = Math.max(0, s.tradition.cooldown - DT)
  switch (tradition.kind) {
    case "christmas":
      return updateChristmas(s, tradition.at)
    case "crayfish":
      return updateCrayfish(s)
    case "lucia":
      return updateLucia(s, tradition.at)
    case "midsummer":
      return updateMidsummer(s)
    case "valborg":
      return updateValborg(s, tradition.at)
  }
}
