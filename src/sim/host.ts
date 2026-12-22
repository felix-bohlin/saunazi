import {
  areaOf,
  BENCH_SEATS,
  BUCKET_X,
  DOOR_X,
  DT,
  PLUNGE_X,
  STOVE_X,
  WALK_SPEED,
  WOODPILE_X,
} from "./layout.ts"
import { meetRequests } from "./guests.ts"
import { naziById, stopAntic } from "./nazis.ts"
import { addLog, felt, throwWater } from "./sauna.ts"
import type { Command, Host, HostTask, NightState } from "./types.ts"
import { outdoorCooling } from "./weather.ts"
import {
  addVibe,
  benchX,
  emit,
  freeBenchSeat,
  moveToward,
  say,
} from "./world.ts"

export const STOVE_SPOT = STOVE_X + 12
export const BUCKET_SPOT = BUCKET_X + 10
export const WOODPILE_SPOT = WOODPILE_X - 4
export const BASKET_SIZE = 8
export const CARRY = 4
export const FAINT_SECONDS = 5

export const createHost = (): Host => ({
  beer: false,
  carrying: 0,
  heat: 20,
  queued: null,
  seat: null,
  state: "idle",
  stateTime: 0,
  targetX: STOVE_SPOT + 20,
  task: null,
  workLeft: 0,
  x: STOVE_SPOT + 20,
})

const busy = (host: Host) =>
  host.state === "fainted" ||
  host.state === "plunge" ||
  host.state === "swim" ||
  host.state === "climb"

export const hostAvailable = (host: Host) => !busy(host)

const assign = (s: NightState, task: HostTask, x: number) => {
  const host = s.host
  if (busy(host)) {
    host.queued = { task, x }
    return
  }
  host.seat = null
  host.task = task
  host.targetX = x
  host.state = "walk"
}

const taskFor = (
  s: NightState,
  command: Command,
): [HostTask, number] | null => {
  switch (command.type) {
    case "stove":
      return [{ type: "addLog" }, STOVE_SPOT]
    case "bucket":
      return [{ type: "throwWater" }, BUCKET_SPOT]
    case "woodpile":
      return [{ type: "fetchWood" }, WOODPILE_SPOT]
    case "plunge":
      return s.supplies.ice >= 1
        ? [{ type: "chopIce" }, PLUNGE_X - 6]
        : [{ type: "plunge" }, PLUNGE_X]
    case "bench": {
      const seat = freeBenchSeat(s, s.host.x)
      return [
        { type: "beer" },
        seat === null ? (BENCH_SEATS[0] ?? 300) - 12 : benchX(seat),
      ]
    }
    case "removeObject": {
      const object = s.objects.find(
        (candidate) => candidate.id === command.objectId,
      )
      if (!object) return null
      return [{ objectId: object.id, type: "removeObject" }, object.x + 8]
    }
    case "intervene": {
      const nazi = naziById(s, command.naziId)
      if (!nazi) return null
      return [
        { naziId: nazi.id, type: "intervene" },
        nazi.x + (nazi.x > s.host.x ? -10 : 10),
      ]
    }
    case "ally":
    case "pole":
      return null
  }
}

export const commandHost = (s: NightState, command: Command) => {
  if (command.type === "intervene") {
    const nazi = naziById(s, command.naziId)
    if (!nazi || nazi.state !== "windup") return
    if (hostAvailable(s.host) && areaOf(s.host.x) === areaOf(nazi.x)) {
      say(s, "host", 0, "host.schhh")
      stopAntic(s, nazi)
      return
    }
  }
  const assignment = taskFor(s, command)
  if (assignment) assign(s, assignment[0], assignment[1])
}

const startWork = (host: Host, seconds: number) => {
  host.state = "work"
  host.workLeft = seconds
}

const arrive = (s: NightState) => {
  const host = s.host
  const task = host.task
  if (!task) {
    host.state = "idle"
    return
  }
  switch (task.type) {
    case "addLog":
      if (s.sauna.blockedBy !== null) return fail(s, "host.blocked")
      if (s.supplies.basket <= 0) return fail(s, "host.basketEmpty")
      return startWork(host, 0.6)
    case "throwWater":
      if (s.sauna.blockedBy !== null) return fail(s, "host.blocked")
      if (s.supplies.bucket !== null && s.supplies.bucket <= 0)
        return fail(s, "host.bucketEmpty")
      return startWork(host, 0.5)
    case "fetchWood":
      if (s.supplies.woodpile <= 0) return fail(s, "host.noWood")
      return startWork(host, 1)
    case "storeWood":
      s.supplies.basket = Math.min(
        BASKET_SIZE,
        s.supplies.basket + host.carrying,
      )
      emit(s, { logs: host.carrying, type: "basketFilled" })
      host.carrying = 0
      host.task = null
      host.state = "idle"
      return
    case "chopIce":
      return startWork(host, 2.5)
    case "plunge":
      host.state = "plunge"
      host.stateTime = 0
      host.task = null
      emit(s, { type: "splash", x: PLUNGE_X })
      return
    case "beer": {
      const seat = freeBenchSeat(s, host.x)
      host.task = null
      if (seat === null) {
        host.state = "idle"
        return
      }
      host.seat = seat
      host.x = benchX(seat)
      host.state = "bench"
      host.stateTime = 0
      if (s.supplies.beer > 0) {
        s.supplies.beer--
        host.beer = true
        addVibe(s, 4)
      } else {
        host.beer = false
        say(s, "host", 0, "host.noBeer")
      }
      return
    }
    case "removeObject":
      return startWork(host, 0.8)
    case "intervene": {
      const nazi = naziById(s, task.naziId)
      host.task = null
      if (nazi && nazi.state === "windup") {
        say(s, "host", 0, "host.schhh")
        stopAntic(s, nazi)
        host.state = "schhh"
        host.stateTime = 0.6
      } else host.state = "idle"
      return
    }
  }
}

const fail = (s: NightState, key: Parameters<typeof say>[3]) => {
  say(s, "host", 0, key)
  s.host.task = null
  s.host.state = "idle"
}

const finishWork = (s: NightState) => {
  const host = s.host
  const task = host.task
  host.task = null
  host.state = "idle"
  if (!task) return
  switch (task.type) {
    case "addLog":
      if (s.sauna.blockedBy !== null || s.supplies.basket <= 0) return
      s.supplies.basket--
      addLog(s.sauna)
      s.stats.logs++
      emit(s, { type: "log" })
      return
    case "throwWater": {
      if (s.sauna.blockedBy !== null) return
      if (s.supplies.bucket !== null) s.supplies.bucket--
      const amount = throwWater(s.sauna)
      s.stats.throws++
      emit(s, { amount, type: "steam" })
      meetRequests(s)
      return
    }
    case "fetchWood": {
      const carry = Math.min(CARRY, s.supplies.woodpile)
      s.supplies.woodpile -= carry
      host.carrying = carry
      host.task = { type: "storeWood" }
      host.targetX = STOVE_SPOT
      host.state = "walk"
      return
    }
    case "chopIce":
      s.supplies.ice = 0
      emit(s, { type: "chop" })
      return
    case "removeObject": {
      const object = s.objects.find(
        (candidate) => candidate.id === task.objectId,
      )
      if (!object) return
      s.objects = s.objects.filter((candidate) => candidate.id !== object.id)
      if (s.sauna.blockedBy === object.id) s.sauna.blockedBy = null
      emit(s, { objectId: object.id, type: "objectRemoved" })
      addVibe(s, 3)
      return
    }
    default:
      return
  }
}

const runQueued = (s: NightState) => {
  const queued = s.host.queued
  s.host.queued = null
  if (queued) assign(s, queued.task, queued.x)
}

const updateHeat = (s: NightState) => {
  const host = s.host
  if (!s.night.hostHeat) {
    host.heat = Math.min(host.heat, 30)
    return
  }
  const cooling = outdoorCooling(s)
  const outsideCooling =
    (0.6 + Math.max(0, 10 - s.night.outsideTemp) * 0.04) * cooling
  switch (host.state) {
    case "swim":
      host.heat -= 28 * DT
      break
    case "bench":
      host.heat -= (host.beer ? 6 : 4) * cooling * DT
      break
    case "fainted":
    case "plunge":
    case "climb":
      break
    default:
      if (areaOf(host.x) === "inside")
        host.heat += (Math.max(0, felt(s.sauna, 0) - 40) / 45) * DT
      else host.heat -= outsideCooling * DT
  }
  host.heat = Math.max(0, host.heat)
  if (host.heat >= 100 && host.state !== "fainted") faint(s)
}

const faint = (s: NightState) => {
  const host = s.host
  host.state = "fainted"
  host.stateTime = FAINT_SECONDS
  host.task = null
  host.queued = null
  host.seat = null
  host.x = DOOR_X + 14
  host.heat = 50
  addVibe(s, -10)
  for (const guest of s.guests) guest.chill -= 4
  emit(s, { type: "faint" })
  say(s, "host", 0, "host.woozy")
}

export const updateHost = (s: NightState) => {
  const host = s.host
  updateHeat(s)
  switch (host.state) {
    case "walk":
      host.x = moveToward(host.x, host.targetX, WALK_SPEED * DT)
      if (host.x === host.targetX) arrive(s)
      break
    case "work":
      host.workLeft -= DT
      if (host.workLeft <= 0) finishWork(s)
      break
    case "plunge":
      host.stateTime += DT
      if (host.stateTime >= 0.5) {
        host.state = "swim"
        host.stateTime = 0
      }
      break
    case "swim":
      host.stateTime += DT
      if (host.stateTime >= 2.5) {
        host.state = "climb"
        host.stateTime = 0
        if (s.night.bucket !== null) s.supplies.bucket = s.night.bucket
      }
      break
    case "climb":
      host.stateTime += DT
      if (host.stateTime >= 0.8) {
        host.state = "idle"
        runQueued(s)
      }
      break
    case "bench":
      host.stateTime += DT
      if (host.heat <= 15) {
        host.seat = null
        host.state = "idle"
      }
      break
    case "fainted":
      host.stateTime -= DT
      if (host.stateTime <= 0) host.state = "idle"
      break
    case "schhh":
      host.stateTime -= DT
      if (host.stateTime <= 0) host.state = "idle"
      break
    case "idle":
      break
  }
}
