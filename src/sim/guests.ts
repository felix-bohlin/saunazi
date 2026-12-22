import type { GuestKind } from "../../shared/nights.ts"
import {
  areaOf,
  DOOR_X,
  DT,
  ENTRY_X,
  PLUNGE_X,
  RUN_SPEED,
  WALK_SPEED,
} from "./layout.ts"
import { isActive } from "./nazis.ts"
import { chance, next, pick, range } from "./rng.ts"
import { felt } from "./sauna.ts"
import type { Guest, GuestMood, NightState } from "./types.ts"
import { outdoorMood } from "./weather.ts"
import {
  addScore,
  addVibe,
  benchX,
  clamp,
  emit,
  freeBenchSeat,
  freeSeat,
  moveToward,
  say,
  seatTier,
  seatX,
  seconds,
} from "./world.ts"

type Profile = {
  cool: "bench" | "plunge"
  cycles: [number, number]
  hi: number
  lo: number
  requestRate: number
}

export const PROFILES: Record<GuestKind, Profile> = {
  birgitta: {
    cool: "plunge",
    cycles: [2, 3],
    hi: 108,
    lo: 86,
    requestRate: 0.04,
  },
  hipster: { cool: "bench", cycles: [1, 2], hi: 80, lo: 62, requestRate: 0.01 },
  lucia: { cool: "bench", cycles: [1, 1], hi: 82, lo: 60, requestRate: 0.01 },
  pertti: {
    cool: "plunge",
    cycles: [2, 3],
    hi: 104,
    lo: 82,
    requestRate: 0.07,
  },
  techbro: { cool: "bench", cycles: [2, 2], hi: 92, lo: 70, requestRate: 0.02 },
  tomte: { cool: "plunge", cycles: [2, 2], hi: 106, lo: 84, requestRate: 0.06 },
}

export const CHOIR_PATIENCE = 40
export const CHOIR_SIZE = 5
export const CHOIR_SPOTS = [214, 226, 260, 272, 284] as const

export const HAPPY_BASE = 60
export const NEUTRAL_SCORE = 20
export const UNHAPPY_SCORE = -30
export const REQUEST_SCORE = 25
export const REQUEST_SECONDS = 7

const present = (guest: Guest) =>
  guest.state !== "leave" && guest.state !== "stormOff"

export const spawnGuest = (s: NightState, kind: GuestKind, offset = 0) => {
  const profile = PROFILES[kind]
  const center = (profile.lo + profile.hi) / 2
  const half = ((profile.hi - profile.lo) / 2) * s.night.comfortWidth
  const guest: Guest = {
    chill: 55,
    coolSpot: null,
    cycles: 0,
    heat: 10,
    heatLimit: range(s.rng, 82, 100),
    hi: center + half,
    id: s.nextId++,
    kind,
    lo: center - half,
    request: null,
    seat: null,
    state: "enter",
    stateTime: 0,
    targetX: DOOR_X + 4,
    wantCycles: Math.round(range(s.rng, profile.cycles[0], profile.cycles[1])),
    x: ENTRY_X + offset,
  }
  s.guests.push(guest)
  emit(s, { guestId: guest.id, type: "guestArrived" })
  return guest
}

export const presentGuests = (s: NightState) => s.guests.filter(present)

export const closingTime = (s: NightState) => {
  for (const guest of presentGuests(s)) {
    if (guest.state === "enter") continue
    depart(s, guest, moodOf(guest.chill))
  }
}

export const spawnGuests = (s: NightState) => {
  const t = seconds(s)
  if (t < s.nextGuestAt) return
  const [min, max] = s.night.guestInterval
  const speedUp = s.night.id === 0 ? Math.max(0.55, 1 - t / 600) : 1
  s.nextGuestAt = t + range(s.rng, min, max) * speedUp
  if (presentGuests(s).length >= s.night.maxGuests) return
  spawnGuest(s, pick(s.rng, s.night.guestKinds))
}

const choirSpot = (s: NightState, guest: Guest) => {
  const taken = new Set(
    s.guests
      .filter((other) => other !== guest && other.state === "sing")
      .map((other) => other.targetX),
  )
  return CHOIR_SPOTS.find((x) => !taken.has(x)) ?? CHOIR_SPOTS[0]
}

const tooHotToSing = (s: NightState, guest: Guest) =>
  guest.kind === "lucia" && felt(s.sauna, 0) > guest.hi - 2

const sing = (s: NightState, guest: Guest) => {
  guest.state = "sing"
  guest.stateTime = 0
  guest.targetX = choirSpot(s, guest)
}

const goToSauna = (s: NightState, guest: Guest) => {
  if (guest.cycles === 0 && tooHotToSing(s, guest)) return sing(s, guest)
  const seat = freeSeat(s, guest.hi > 95)
  if (seat === null) {
    guest.state = "wait"
    guest.stateTime = 0
    guest.targetX = DOOR_X + 18 + Math.floor(next(s.rng) * 22)
    if (chance(s.rng, 0.5)) say(s, "guest", guest.id, "guest.noSeat")
    return
  }
  guest.seat = seat
  guest.targetX = seatX(seat)
  guest.state = "toSeat"
}

const goCool = (s: NightState, guest: Guest) => {
  guest.seat = null
  guest.request = null
  const profile = PROFILES[guest.kind]
  const plungeOpen = s.supplies.ice < 1
  const bench = freeBenchSeat(s, guest.x)
  if ((profile.cool === "plunge" || bench === null) && plungeOpen) {
    guest.state = "toPlunge"
    guest.targetX = PLUNGE_X + Math.round(range(s.rng, -4, 4))
  } else if (bench !== null) {
    guest.coolSpot = bench
    guest.state = "toBench"
    guest.targetX = benchX(bench)
  } else {
    guest.state = "rest"
    guest.stateTime = 8
    guest.targetX = DOOR_X + 20 + Math.floor(next(s.rng) * 30)
  }
}

const finishCycle = (s: NightState, guest: Guest) => {
  guest.cycles++
  guest.coolSpot = null
  if (guest.cycles >= guest.wantCycles) {
    guest.state = "leave"
    guest.targetX = ENTRY_X
    say(s, "guest", guest.id, "guest.bye")
  } else goToSauna(s, guest)
}

export const moodOf = (chill: number): GuestMood =>
  chill >= 60 ? "happy" : chill >= 30 ? "neutral" : "unhappy"

const depart = (s: NightState, guest: Guest, mood: GuestMood) => {
  s.stats.guestsServed++
  if (mood === "happy") {
    s.stats.guestsHappy++
    addScore(s, HAPPY_BASE + Math.round(guest.chill), guest.x)
  } else if (mood === "neutral") addScore(s, NEUTRAL_SCORE, guest.x)
  else {
    s.stats.guestsUnhappy++
    addScore(s, UNHAPPY_SCORE, guest.x)
  }
  emit(s, { guestId: guest.id, mood, type: "guestLeft" })
}

const stormOff = (s: NightState, guest: Guest) => {
  guest.seat = null
  guest.coolSpot = null
  guest.request = null
  guest.state = "stormOff"
  guest.targetX = ENTRY_X
  say(s, "guest", guest.id, "guest.ugh")
  addVibe(s, -8)
}

const outdoors = (s: NightState, guest: Guest, cooling: number) => {
  guest.heat = Math.max(0, guest.heat - cooling * DT)
  guest.chill += outdoorMood(s) * DT
  if (s.weather.rain > 0.5 && chance(s.rng, 0.008))
    say(s, "guest", guest.id, "guest.wet")
}

const naziPressure = (s: NightState, x: number) => {
  const area = areaOf(x)
  return s.nazis.filter((nazi) => isActive(nazi) && areaOf(nazi.x) === area)
    .length
}

const updateComfort = (s: NightState, guest: Guest) => {
  if (guest.seat === null) return
  const tier = seatTier(guest.seat)
  const heat = felt(s.sauna, tier)
  const tooHot = heat > guest.hi
  guest.heat += (Math.max(0, heat - 35) / 32) * (tooHot ? 1.4 : 1) * DT
  if (heat < guest.lo) {
    guest.chill -= (guest.lo - heat) * 0.06 * DT
    if (guest.lo - heat > 8 && chance(s.rng, 0.012))
      say(s, "guest", guest.id, "guest.cold")
  } else if (tooHot) {
    guest.chill -= (heat - guest.hi) * 0.08 * DT
    if (heat - guest.hi > 6 && chance(s.rng, 0.012))
      say(s, "guest", guest.id, "guest.hot")
  } else {
    guest.chill += (1.2 + s.sauna.steam * 0.8) * DT
  }
  if (guest.request) {
    if (s.tick >= guest.request.expires) {
      guest.request = null
      guest.chill -= 6
    }
  } else if (
    guest.stateTime > 8 &&
    chance(s.rng, PROFILES[guest.kind].requestRate * DT)
  ) {
    guest.request = { expires: s.tick + REQUEST_SECONDS * 10 }
    say(s, "guest", guest.id, "guest.loyly")
  }
}

export const meetRequests = (s: NightState) => {
  for (const guest of s.guests) {
    if (!guest.request) continue
    guest.request = null
    guest.chill += 12
    s.stats.requestsMet++
    addScore(s, REQUEST_SCORE, guest.x)
    emit(s, { guestId: guest.id, type: "requestMet" })
    say(s, "guest", guest.id, "guest.thanks")
  }
}

export const updateGuests = (s: NightState) => {
  const nagging = s.effects.nagLeft > 0
  const playlist = s.effects.playlistLeft > 0
  const gramophones = playlist
    ? 0
    : s.objects.filter((object) => object.kind === "gramophone").length
  const sausage = s.objects.some((object) => object.kind === "sausage")

  for (const guest of s.guests) {
    guest.stateTime += DT
    const inside = areaOf(guest.x) === "inside"
    if (present(guest)) {
      guest.chill -= naziPressure(s, guest.x) * 0.2 * DT
      guest.chill -= gramophones * 0.6 * DT
      if (inside && (nagging || sausage))
        guest.chill -= (nagging ? 1 : 0.4) * DT
    }

    switch (guest.state) {
      case "enter":
        guest.x = moveToward(guest.x, guest.targetX, WALK_SPEED * DT)
        if (guest.x === guest.targetX) goToSauna(s, guest)
        break
      case "wait":
        guest.x = moveToward(guest.x, guest.targetX, WALK_SPEED * DT)
        guest.chill -= 0.4 * DT
        if (guest.stateTime > 20) {
          guest.state = "leave"
          guest.targetX = ENTRY_X
        } else if (Math.round(guest.stateTime * 10) % 10 === 0) {
          const seat = freeSeat(s, guest.hi > 95)
          if (seat !== null) {
            guest.seat = seat
            guest.targetX = seatX(seat)
            guest.state = "toSeat"
          }
        }
        break
      case "sing":
        guest.x = moveToward(guest.x, guest.targetX, WALK_SPEED * DT)
        guest.chill -= 0.1 * DT
        if (guest.stateTime > CHOIR_PATIENCE) {
          guest.state = "leave"
          guest.targetX = ENTRY_X
          say(s, "guest", guest.id, "guest.bye")
        } else if (
          Math.round(guest.stateTime * 10) % 10 === 0 &&
          !tooHotToSing(s, guest)
        )
          goToSauna(s, guest)
        break
      case "toSeat":
        guest.x = moveToward(guest.x, guest.targetX, WALK_SPEED * DT)
        if (guest.x === guest.targetX) {
          guest.state = "sauna"
          guest.stateTime = 0
          if (guest.cycles === 0) say(s, "guest", guest.id, "guest.ahh")
        }
        break
      case "sauna":
        updateComfort(s, guest)
        if (guest.heat >= guest.heatLimit) goCool(s, guest)
        break
      case "toPlunge":
        guest.x = moveToward(guest.x, guest.targetX, WALK_SPEED * DT)
        if (guest.x === guest.targetX) {
          if (s.supplies.ice >= 1) {
            goCool(s, guest)
            break
          }
          guest.state = "plunge"
          guest.stateTime = 0
          emit(s, { type: "splash", x: guest.x })
        }
        break
      case "plunge":
        guest.heat = Math.max(0, guest.heat - 25 * DT)
        if (guest.stateTime > 3.5) {
          guest.state = "rest"
          guest.stateTime = 0
          guest.chill += 10
          guest.targetX = DOOR_X + 20 + Math.floor(next(s.rng) * 30)
          say(s, "guest", guest.id, "guest.ahh")
        }
        break
      case "toBench":
        guest.x = moveToward(guest.x, guest.targetX, WALK_SPEED * DT)
        if (guest.x === guest.targetX) {
          guest.state = "beer"
          guest.stateTime = 0
          if (s.supplies.beer > 0) {
            s.supplies.beer--
            guest.chill += 8
          } else guest.chill += 2
          say(s, "guest", guest.id, "guest.ahh")
        }
        break
      case "beer":
        outdoors(s, guest, 5)
        guest.chill += 0.3 * DT
        if (guest.heat <= 25) finishCycle(s, guest)
        break
      case "rest":
        guest.x = moveToward(guest.x, guest.targetX, WALK_SPEED * DT)
        outdoors(s, guest, 3)
        guest.chill += 0.5 * DT
        if (guest.stateTime > 5 && guest.heat < 60) finishCycle(s, guest)
        break
      case "leave":
        guest.x = moveToward(guest.x, guest.targetX, WALK_SPEED * DT)
        break
      case "stormOff":
        guest.x = moveToward(guest.x, guest.targetX, RUN_SPEED * DT)
        break
    }

    guest.chill = clamp(guest.chill, 0, 100)
    if (guest.chill <= 0 && present(guest)) stormOff(s, guest)
  }

  for (const guest of s.guests) {
    if (
      (guest.state === "leave" || guest.state === "stormOff") &&
      guest.x >= ENTRY_X
    ) {
      depart(
        s,
        guest,
        guest.state === "stormOff" ? "unhappy" : moodOf(guest.chill),
      )
    }
  }
  s.guests = s.guests.filter(
    (guest) =>
      !(
        (guest.state === "leave" || guest.state === "stormOff") &&
        guest.x >= ENTRY_X
      ),
  )
}
