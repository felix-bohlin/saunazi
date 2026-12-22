import { describe, expect, it } from "vitest"
import { NIGHTS, type NightDef } from "../../shared/nights.ts"
import { allyReady } from "../../src/sim/allies.ts"
import { playNight, GOOD_BOT } from "../../src/sim/bot.ts"
import { spawnGuest } from "../../src/sim/guests.ts"
import { DOOR_X, SEATS } from "../../src/sim/layout.ts"
import {
  arrivalAge,
  spawnNazi,
  STOP_EMBARRASSMENT,
} from "../../src/sim/nazis.ts"
import {
  applyCommand,
  createNight,
  runReplay,
  starsFor,
  step,
} from "../../src/sim/night.ts"
import type { NightState } from "../../src/sim/types.ts"

const quiet = (overrides: Partial<NightDef> = {}): NightDef => ({
  ...NIGHTS[3]!,
  guestInterval: [9999, 9999],
  waves: [],
  ...overrides,
})

const seatedGuest = (s: NightState, seat = 0) => {
  const guest = spawnGuest(s, "techbro")
  guest.seat = seat
  guest.x = SEATS[seat]!.x
  guest.state = "sauna"
  return guest
}

const windingNazi = (s: NightState, x: number, targetId: number | null) => {
  const nazi = spawnNazi(s, "soldier", "dinghy", 0)
  nazi.x = x
  nazi.state = "windup"
  nazi.antic = "towelSnap"
  nazi.anticTarget = targetId
  nazi.stateTime = 1
  nazi.windupTotal = 1
  return nazi
}

const advance = (s: NightState, seconds: number) => {
  for (let tick = 0; tick < seconds * 10 && !s.ended; tick++) step(s)
}

describe("night", () => {
  it("replays the same night the same way", () => {
    const night = NIGHTS[7]!
    const first = playNight(night, 42, GOOD_BOT)
    const second = playNight(night, 42, GOOD_BOT)
    expect(second.state.score).toBe(first.state.score)
    const replay = runReplay(night, 42, first.commands)
    expect(replay.score).toBe(first.state.score)
    expect(replay.stats).toEqual(first.state.stats)
  })

  it("gives different nights for different seeds", () => {
    const night = NIGHTS[5]!
    expect(playNight(night, 1, GOOD_BOT).state.score).not.toBe(
      playNight(night, 2, GOOD_BOT).state.score,
    )
  })

  it("knows how long ago everyone in a boat showed up", () => {
    const s = createNight(quiet(), 1)
    const crew = [0, 1, 2].map((i) => spawnNazi(s, "soldier", "dinghy", i))
    advance(s, 2)
    for (const nazi of crew) expect(arrivalAge(nazi)).toBeCloseTo(2)
  })

  it("ends on time", () => {
    const s = createNight(quiet({ duration: 5 }), 1)
    advance(s, 10)
    expect(s.ended).toBe("time")
  })

  it("ends early when the vibe dies", () => {
    const s = createNight(quiet(), 1)
    s.vibe = 0.5
    for (let id = 90; id < 95; id++)
      s.objects.push({ id, kind: "gramophone", x: 120 })
    advance(s, 2)
    expect(s.ended).toBe("vibe")
  })

  it("makes guests chill in a comfortable sauna", () => {
    const s = createNight(quiet(), 1)
    const guest = seatedGuest(s, 6)
    guest.chill = 40
    s.sauna.air = (guest.lo + guest.hi) / 2
    s.sauna.stones = 260
    advance(s, 3)
    expect(guest.chill).toBeGreaterThan(40)
  })

  it("makes guests unhappy in a cold sauna", () => {
    const s = createNight(quiet(), 1)
    const guest = seatedGuest(s, 6)
    guest.chill = 50
    s.sauna.air = 30
    s.sauna.stones = 40
    s.sauna.logs = []
    advance(s, 3)
    expect(guest.chill).toBeLessThan(50)
  })

  it("lets a landed towel snap hit the guest", () => {
    const s = createNight(quiet(), 1)
    const guest = seatedGuest(s, 6)
    guest.chill = 80
    windingNazi(s, guest.x - 9, guest.id)
    advance(s, 1.1)
    expect(guest.chill).toBeLessThanOrEqual(80 - 35 + 2)
    expect(s.stats.anticsLanded).toBe(1)
  })

  it("stops a towel snap when the host intervenes in the same area", () => {
    const s = createNight(quiet(), 1)
    const guest = seatedGuest(s, 6)
    guest.chill = 80
    const nazi = windingNazi(s, guest.x - 9, guest.id)
    const heat = nazi.heat
    applyCommand(s, { naziId: nazi.id, type: "intervene" })
    expect(nazi.state).not.toBe("windup")
    expect(nazi.heat).toBe(heat + STOP_EMBARRASSMENT)
    advance(s, 1.1)
    expect(guest.chill).toBeGreaterThan(70)
    expect(s.stats.anticsStopped).toBe(1)
    expect(s.stats.anticsLanded).toBe(0)
  })

  it("sends the host over when the antic is in the other area", () => {
    const s = createNight(quiet(), 1)
    const nazi = windingNazi(s, DOOR_X + 60, null)
    nazi.stateTime = 10
    nazi.windupTotal = 10
    applyCommand(s, { naziId: nazi.id, type: "intervene" })
    expect(s.host.state).toBe("walk")
    advance(s, 6)
    expect(s.stats.anticsStopped).toBe(1)
  })

  it("steams a Nazi out of a hot sauna", () => {
    const s = createNight(quiet(), 1)
    const nazi = spawnNazi(s, "soldier", "dinghy", 0)
    nazi.state = "idle"
    nazi.cooldown = 999
    nazi.seat = 0
    nazi.x = SEATS[0]!.x
    s.sauna.stones = 400
    s.sauna.air = 110
    s.sauna.steam = 1.2
    advance(s, 40)
    expect(s.stats.steamedOut).toBe(1)
  })

  it("faints the host who stays too long", () => {
    const s = createNight(quiet(), 1)
    s.host.heat = 99.9
    s.host.x = 120
    s.sauna.air = 100
    advance(s, 0.3)
    expect(s.host.state).toBe("fainted")
  })

  it("only readies Birgitta when there is a Nazi to shove", () => {
    const s = createNight(quiet({ allies: ["birgitta"] }), 1)
    s.allies[0]!.cooldown = 0
    expect(allyReady(s, "birgitta")).toBe(false)
    const nazi = spawnNazi(s, "soldier", "dinghy", 0)
    nazi.state = "idle"
    expect(allyReady(s, "birgitta")).toBe(true)
    applyCommand(s, { ally: "birgitta", type: "ally" })
    expect(nazi.state).toBe("flee")
  })

  it("counts stars by threshold", () => {
    const night = NIGHTS[0]!
    expect(starsFor(night, 0)).toBe(0)
    expect(starsFor(night, night.stars[0])).toBe(1)
    expect(starsFor(night, night.stars[2] + 1)).toBe(3)
  })
})
