import {
  MIN_TELL_SECONDS,
  type AnticKind,
  type ArrivalKind,
  type NaziKind,
} from "../../shared/nights.ts"
import {
  areaOf,
  CRATE_X,
  DOOR_X,
  DT,
  LANDING_X,
  PLUNGE_X,
  RUN_SPEED,
  STOVE_X,
  WALK_SPEED,
} from "./layout.ts"
import { chance, next, pick, range } from "./rng.ts"
import { felt } from "./sauna.ts"
import type { Nazi, NightState, SpeechKey } from "./types.ts"
import { foggy } from "./weather.ts"
import {
  addScore,
  addVibe,
  deckX,
  emit,
  freeDeckSpot,
  freeSeat,
  moveToward,
  say,
  seatTier,
  seatX,
  seconds,
} from "./world.ts"

type Antic = {
  area: "any" | "deck" | "inside"
  goTo: ((s: NightState, nazi: Nazi) => number | null) | null
  line: SpeechKey
}

const nearestGuest = (s: NightState, x: number, maxDistance: number) => {
  let best: { distance: number; id: number } | null = null
  for (const guest of s.guests) {
    if (!["beer", "rest", "sauna", "sing", "wait"].includes(guest.state))
      continue
    if (areaOf(guest.x) !== areaOf(x)) continue
    const distance = Math.abs(guest.x - x)
    if (distance > maxDistance) continue
    if (best === null || distance < best.distance)
      best = { distance, id: guest.id }
  }
  return best?.id ?? null
}

export const ANTICS: Record<AnticKind, Antic> = {
  achtung: { area: "any", goTo: null, line: "nazi.achtung" },
  beerRaid: {
    area: "deck",
    goTo: (s) => (s.supplies.beer > 0 ? CRATE_X - 8 : null),
    line: "nazi.beer",
  },
  bratwurst: {
    area: "inside",
    goTo: (s) => (s.sauna.blockedBy === null ? STOVE_X + 12 : null),
    line: "nazi.wurst",
  },
  cannonball: {
    area: "deck",
    goTo: () => PLUNGE_X - 6,
    line: "nazi.cannonball",
  },
  doorFlap: { area: "inside", goTo: () => DOOR_X - 8, line: "nazi.door" },
  gramophone: {
    area: "any",
    goTo: (s, nazi) =>
      s.objects.filter((object) => object.kind === "gramophone").length < 2
        ? nazi.x
        : null,
    line: "nazi.gramophone",
  },
  ordnung: { area: "inside", goTo: null, line: "nazi.ordnung" },
  pushups: { area: "inside", goTo: null, line: "nazi.pushups" },
  towelSnap: {
    area: "any",
    goTo: (s, nazi) => {
      const target = nearestGuest(s, nazi.x, 90)
      if (target === null) return null
      nazi.anticTarget = target
      const guest = s.guests.find((candidate) => candidate.id === target)
      if (!guest) return null
      return guest.x + (guest.x > nazi.x ? -9 : 9)
    },
    line: "nazi.snap",
  },
}

const TOLERANCE: Record<NaziKind, number> = {
  boss: 260,
  paratrooper: 110,
  sailor: 100,
  soldier: 100,
}

export const ARRIVAL_TIME: Record<ArrivalKind, number> = {
  dinghy: 4,
  parachute: 4,
  uboat: 5,
  zeppelin: 6,
}

const BOAT_SPACING = 12
const LANDING_GAP = 0.8

/** Seconds since the boat (or parachute) of an arriving Nazi showed up. */
export const arrivalAge = ({ arrival, stateTime, x }: Nazi) => {
  const index = (x - LANDING_X[arrival]) / BOAT_SPACING
  return ARRIVAL_TIME[arrival] + index * LANDING_GAP - stateTime
}

export const STOP_EMBARRASSMENT = 30
export const STOP_SCORE = 30
export const STEAMED_OUT_SCORE = 150
export const BOSS_STEAMED_OUT_SCORE = 600

export const tellSeconds = (s: NightState) =>
  s.night.id === 0
    ? Math.max(MIN_TELL_SECONDS, s.night.tellSeconds - seconds(s) / 90)
    : Math.max(MIN_TELL_SECONDS, s.night.tellSeconds)

export const spawnNazi = (
  s: NightState,
  kind: NaziKind,
  via: ArrivalKind,
  index: number,
) => {
  const nazi: Nazi = {
    antic: null,
    anticTarget: null,
    arrival: via,
    cooldown: 0,
    heat: 0,
    id: s.nextId++,
    kind,
    seat: null,
    spot: null,
    state: "arrive",
    stateTime: ARRIVAL_TIME[via] + index * LANDING_GAP,
    targetX: LANDING_X[via] + index * BOAT_SPACING,
    tolerance: TOLERANCE[kind] * s.night.naziTolerance,
    windupTotal: 0,
    x: LANDING_X[via] + index * BOAT_SPACING,
  }
  s.nazis.push(nazi)
  emit(s, { naziId: nazi.id, type: "arrival", via })
  return nazi
}

const homeX = (nazi: Nazi) =>
  nazi.seat !== null
    ? seatX(nazi.seat)
    : nazi.spot !== null
      ? deckX(nazi.spot)
      : nazi.x

const chooseSpot = (s: NightState, nazi: Nazi) => {
  nazi.seat = null
  nazi.spot = null
  const canGoInside = s.effects.mooseLeft <= 0 || areaOf(nazi.x) === "inside"
  if (canGoInside && chance(s.rng, 0.7 + s.weather.rain * 0.25))
    nazi.seat = freeSeat(s, true)
  if (nazi.seat === null) nazi.spot = freeDeckSpot(s)
  nazi.targetX = homeX(nazi)
  nazi.state = "toSpot"
}

const startCooldown = (s: NightState, nazi: Nazi) => {
  const [min, max] = s.night.anticInterval
  nazi.cooldown = range(s.rng, min, max) * (nazi.kind === "boss" ? 0.6 : 1)
}

const LOST_IN_FOG: AnticKind[] = ["beerRaid", "cannonball"]

const availableAntics = (s: NightState, nazi: Nazi) => {
  const area = areaOf(nazi.x)
  const fog = foggy(s)
  return s.night.antics.filter((kind) => {
    const antic = ANTICS[kind]
    if (fog && LOST_IN_FOG.includes(kind)) return false
    if (nazi.kind === "boss") return true
    return antic.area === "any" || antic.area === area
  })
}

const startAntic = (s: NightState, nazi: Nazi) => {
  const options = availableAntics(s, nazi)
  if (options.length === 0) {
    nazi.cooldown = 3
    return
  }
  const kind = pick(s.rng, options)
  const antic = ANTICS[kind]
  nazi.anticTarget = null
  const target = antic.goTo ? antic.goTo(s, nazi) : nazi.x
  if (target === null) {
    nazi.cooldown = 2
    return
  }
  if (
    s.effects.mooseLeft > 0 &&
    areaOf(target) === "inside" &&
    areaOf(nazi.x) === "deck"
  ) {
    nazi.cooldown = 2
    return
  }
  nazi.antic = kind
  nazi.targetX = target
  nazi.state = "goTo"
}

const beginWindup = (s: NightState, nazi: Nazi) => {
  if (!nazi.antic) return
  nazi.state = "windup"
  nazi.windupTotal = tellSeconds(s)
  nazi.stateTime = nazi.windupTotal
  emit(s, { antic: nazi.antic, naziId: nazi.id, type: "windup" })
  say(s, "nazi", nazi.id, ANTICS[nazi.antic].line)
}

const returnHome = (s: NightState, nazi: Nazi) => {
  nazi.antic = null
  nazi.anticTarget = null
  startCooldown(s, nazi)
  if (chance(s.rng, 0.3)) chooseSpot(s, nazi)
  else {
    nazi.targetX = homeX(nazi)
    nazi.state = "toSpot"
  }
}

const snapGuest = (s: NightState, guestId: number | null, x: number) => {
  const guest =
    s.guests.find((candidate) => candidate.id === guestId) ??
    s.guests.find((candidate) => candidate.id === nearestGuest(s, x, 40))
  if (!guest || Math.abs(guest.x - x) > 40) return false
  guest.chill -= 35
  say(s, "guest", guest.id, "guest.aj")
  return true
}

const land = (s: NightState, nazi: Nazi) => {
  const kind = nazi.antic
  if (!kind) return
  s.stats.anticsLanded++
  emit(s, { antic: kind, naziId: nazi.id, type: "landed", x: nazi.x })
  const area = areaOf(nazi.x)
  switch (kind) {
    case "towelSnap": {
      const hit = snapGuest(s, nazi.anticTarget, nazi.x)
      if (nazi.kind === "boss") {
        const second = s.guests.find(
          (guest) =>
            guest.id !== nazi.anticTarget &&
            Math.abs(guest.x - nazi.x) < 40 &&
            ["sauna", "rest", "beer", "wait"].includes(guest.state),
        )
        if (second) snapGuest(s, second.id, nazi.x)
      }
      if (hit) addVibe(s, -10)
      break
    }
    case "gramophone":
      s.objects.push({ id: s.nextId++, kind: "gramophone", x: nazi.x })
      addVibe(s, -3)
      break
    case "cannonball":
      emit(s, { type: "splash", x: PLUNGE_X })
      for (const guest of s.guests) {
        if (areaOf(guest.x) !== "deck") continue
        if (
          !["rest", "beer", "wait", "toSeat", "toBench", "toPlunge"].includes(
            guest.state,
          )
        )
          continue
        guest.chill -= 12
        if (guest.state === "beer") guest.heat += 25
      }
      if (s.host.state === "bench") {
        s.host.heat += 20
        s.host.seat = null
        s.host.state = "idle"
      }
      addVibe(s, -6)
      nazi.state = "splash"
      nazi.x = PLUNGE_X
      nazi.stateTime = 2.5
      nazi.antic = null
      return
    case "achtung":
      for (const guest of s.guests) guest.chill -= 10
      s.sauna.steam *= 0.4
      addVibe(s, -6)
      break
    case "doorFlap":
      s.sauna.air -= 12
      addVibe(s, -4)
      break
    case "bratwurst": {
      const id = s.nextId++
      s.objects.push({ id, kind: "sausage", x: STOVE_X })
      s.sauna.blockedBy = id
      addVibe(s, -4)
      break
    }
    case "ordnung":
      s.effects.nagLeft = 8
      addVibe(s, -4)
      break
    case "pushups":
      for (const guest of s.guests) {
        if (areaOf(guest.x) === area && Math.abs(guest.x - nazi.x) < 30)
          guest.chill -= 12
      }
      addVibe(s, -4)
      break
    case "beerRaid":
      if (s.supplies.beer > 0) s.supplies.beer--
      addVibe(s, -5)
      break
  }
  returnHome(s, nazi)
}

export const interrupt = (s: NightState, nazi: Nazi) => {
  if (nazi.state === "windup" || nazi.state === "goTo") returnHome(s, nazi)
}

export const isActive = (nazi: Nazi) =>
  !["arrive", "flee", "splash", "swimAway"].includes(nazi.state)

export const stopAntic = (s: NightState, nazi: Nazi) => {
  if (nazi.state !== "windup") return false
  s.stats.anticsStopped++
  emit(s, { naziId: nazi.id, type: "stopped", x: nazi.x })
  say(s, "nazi", nazi.id, "nazi.embarrassed")
  addScore(s, STOP_SCORE, nazi.x)
  addVibe(s, 3)
  nazi.heat += STOP_EMBARRASSMENT
  if (nazi.heat >= nazi.tolerance) {
    flee(s, nazi)
    return true
  }
  returnHome(s, nazi)
  return true
}

export const flee = (s: NightState, nazi: Nazi, bonus = 0) => {
  if (nazi.state === "flee" || nazi.state === "swimAway") return
  nazi.seat = null
  nazi.spot = null
  nazi.antic = null
  nazi.state = "flee"
  nazi.targetX = PLUNGE_X
  s.stats.steamedOut++
  emit(s, { naziId: nazi.id, type: "steamedOut", x: nazi.x })
  say(s, "nazi", nazi.id, "nazi.flee")
  addScore(
    s,
    (nazi.kind === "boss" ? BOSS_STEAMED_OUT_SCORE : STEAMED_OUT_SCORE) + bonus,
    nazi.x,
  )
  addVibe(s, nazi.kind === "boss" ? 25 : 8)
}

export const updateNazis = (s: NightState) => {
  for (const nazi of s.nazis) {
    const area = areaOf(nazi.x)
    if (isActive(nazi)) {
      if (area === "inside") {
        const tier =
          nazi.seat !== null && nazi.x === seatX(nazi.seat)
            ? seatTier(nazi.seat)
            : 0
        nazi.heat += Math.max(0, felt(s.sauna, tier) - 58) * 0.09 * DT
      } else {
        nazi.heat = Math.max(0, nazi.heat - 0.5 * DT)
      }
      if (nazi.heat >= nazi.tolerance) {
        flee(s, nazi)
        continue
      }
    }
    switch (nazi.state) {
      case "arrive":
        nazi.stateTime -= DT
        if (nazi.stateTime <= 0) {
          say(s, "nazi", nazi.id, "nazi.arrive")
          chooseSpot(s, nazi)
          nazi.cooldown = range(s.rng, 3, 6) * (1 - s.weather.fog * 0.6)
        }
        break
      case "toSpot":
        nazi.x = moveToward(nazi.x, nazi.targetX, WALK_SPEED * DT)
        if (nazi.x === nazi.targetX) nazi.state = "idle"
        break
      case "idle":
        if (s.tradition.dance <= 0 || area !== "deck") nazi.cooldown -= DT
        if (nazi.cooldown <= 0) startAntic(s, nazi)
        break
      case "goTo":
        if (
          s.effects.mooseLeft > 0 &&
          areaOf(nazi.x) === "deck" &&
          areaOf(nazi.targetX) === "inside"
        ) {
          returnHome(s, nazi)
          break
        }
        nazi.x = moveToward(nazi.x, nazi.targetX, WALK_SPEED * DT)
        if (nazi.x === nazi.targetX) beginWindup(s, nazi)
        break
      case "windup":
        nazi.stateTime -= DT
        if (nazi.stateTime <= 0) land(s, nazi)
        break
      case "splash":
        nazi.stateTime -= DT
        if (nazi.stateTime <= 0) {
          nazi.targetX = homeX(nazi)
          nazi.state = "toSpot"
        }
        break
      case "flee":
        nazi.x = moveToward(nazi.x, nazi.targetX, RUN_SPEED * DT)
        if (nazi.x === nazi.targetX) {
          emit(s, { type: "splash", x: nazi.x })
          nazi.state = "swimAway"
          nazi.stateTime = 4
        }
        break
      case "swimAway":
        nazi.stateTime -= DT
        nazi.x += 30 * DT
        break
    }
  }
  s.nazis = s.nazis.filter(
    (nazi) => !(nazi.state === "swimAway" && nazi.stateTime <= 0),
  )
}

export const spawnWaves = (s: NightState) => {
  const t = seconds(s)
  const waves = s.night.waves
  while (s.wavesSpawned < waves.length) {
    const wave = waves[s.wavesSpawned]
    if (!wave || wave.at > t) break
    wave.kinds.forEach((kind, index) => spawnNazi(s, kind, wave.via, index))
    s.wavesSpawned++
  }
  if (s.night.id === 0) spawnEndless(s, t)
}

const spawnEndless = (s: NightState, t: number) => {
  if (t < s.endlessNextWaveAt) return
  const level = Math.floor(t / 60)
  const via = pick(s.rng, ["dinghy", "uboat", "parachute"] as const)
  const kinds: NaziKind[] =
    via === "uboat"
      ? ["sailor"]
      : via === "parachute"
        ? ["paratrooper"]
        : ["soldier"]
  const count = Math.min(
    4,
    1 + Math.floor(level / 2) + (next(s.rng) < 0.3 ? 1 : 0),
  )
  const boss =
    level >= 4 &&
    level % 4 === 0 &&
    !s.nazis.some((nazi) => nazi.kind === "boss")
  if (boss) spawnNazi(s, "boss", "zeppelin", 0)
  else
    for (let index = 0; index < count; index++)
      spawnNazi(s, kinds[0] ?? "soldier", via, index)
  s.endlessNextWaveAt = t + Math.max(28, 70 - level * 6)
}

export const naziById = (s: NightState, id: number) =>
  s.nazis.find((nazi) => nazi.id === id)
