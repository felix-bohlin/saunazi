import { describe, expect, it } from "vitest"
import { nightById, type NightDef } from "../../shared/nights.ts"
import { spawnGuest } from "../../src/sim/guests.ts"
import { BASKET_SIZE } from "../../src/sim/host.ts"
import { BENCH_SEATS, DOOR_X } from "../../src/sim/layout.ts"
import { spawnNazi } from "../../src/sim/nazis.ts"
import { applyCommand, createNight, step } from "../../src/sim/night.ts"
import {
  CHOIR_WARNING,
  DANCE_SECONDS,
  poleReady,
  SONG_COOLDOWN,
  TOMTE_SPOT,
} from "../../src/sim/traditions.ts"
import type { NightState, SimEvent } from "../../src/sim/types.ts"

const quiet = (id: number): NightDef => ({
  ...nightById(id)!,
  guestInterval: [9999, 9999],
  waves: [],
})

const until = (
  s: NightState,
  seconds: number,
  before: (s: NightState) => void = () => {},
) => {
  const events: SimEvent[] = []
  while (s.tick < seconds * 10 && !s.ended) {
    before(s)
    events.push(...step(s).events)
  }
  return events
}

const phases = (events: SimEvent[]) =>
  events.flatMap((event) => (event.type === "tradition" ? [event.phase] : []))

const hot = (s: NightState) => {
  s.sauna.air = 100
}

const drinker = (s: NightState, seat: number) => {
  const guest = spawnGuest(s, "techbro")
  guest.state = "beer"
  guest.x = BENCH_SEATS[seat]!
  guest.coolSpot = seat
  guest.heat = 100
  guest.chill = 40
  return guest
}

describe("lucia", () => {
  const at = nightById(7)!.tradition!.at

  it("announces the choir before it arrives", () => {
    const s = createNight(quiet(7), 1)
    const early = until(s, at - CHOIR_WARNING - 1)
    expect(phases(early)).toEqual([])
    const later = until(s, at + 1)
    expect(phases(later)).toEqual(["coming", "arrive"])
  })

  it("sings on the deck while the sauna is too hot, then goes in", () => {
    const s = createNight(quiet(7), 1)
    until(s, at + 12, hot)
    const choir = s.guests.filter((guest) => guest.kind === "lucia")
    expect(choir).toHaveLength(5)
    expect(choir.every((guest) => guest.state === "sing")).toBe(true)
    expect(choir.every((guest) => guest.x > DOOR_X)).toBe(true)

    until(s, at + 30, (state) => {
      state.sauna.air = 62
      state.sauna.steam = 0
    })
    expect(
      s.guests.filter(
        (guest) =>
          guest.kind === "lucia" &&
          ["sauna", "toSeat", "wait"].includes(guest.state),
      ).length,
    ).toBeGreaterThan(0)
  })

  it("leaves without storming off when the sauna never cools", () => {
    const s = createNight(quiet(7), 1)
    until(s, at + 1, hot)
    const choir = new Set(
      s.guests
        .filter((guest) => guest.kind === "lucia")
        .map((guest) => guest.id),
    )
    const events = until(s, at + 60, hot)
    const left = events.flatMap((event) =>
      event.type === "guestLeft" && choir.has(event.guestId) ? [event] : [],
    )
    expect(left).toHaveLength(5)
    expect(left.every((event) => event.mood !== "unhappy")).toBe(true)
  })

  it("cheers the other guests while singing", () => {
    const s = createNight(quiet(7), 1)
    until(s, at + 8, hot)
    const fan = drinker(s, 0)
    fan.heat = 200
    const before = fan.chill
    until(s, at + 13, hot)
    expect(fan.chill).toBeGreaterThan(before + 2)
  })
})

describe("crayfish party", () => {
  it("sings Helan går when two guests drink on the bench", () => {
    const s = createNight(quiet(3), 1)
    until(s, 21)
    const a = drinker(s, 0)
    const b = drinker(s, 1)
    const events = until(s, 22)
    expect(phases(events)).toEqual(["song"])
    expect(a.chill).toBeGreaterThan(45)
    expect(b.chill).toBeGreaterThan(45)
    expect(phases(until(s, 21 + SONG_COOLDOWN - 2))).toEqual([])
  })

  it("needs company", () => {
    const s = createNight(quiet(3), 1)
    until(s, 21)
    drinker(s, 0)
    expect(phases(until(s, 30))).toEqual([])
  })
})

describe("christmas eve", () => {
  const at = nightById(8)!.tradition!.at

  it("brings gifts when the vibe is good", () => {
    const s = createNight(quiet(8), 1)
    s.supplies.basket = 0
    const beer = s.supplies.beer
    const events = until(s, at + 12, (state) => {
      state.vibe = 80
    })
    expect(phases(events)).toEqual(["arrive", "gift"])
    expect(s.supplies.basket).toBe(BASKET_SIZE)
    expect(s.supplies.beer).toBe(beer + 6)
  })

  it("brings a small gift when the vibe is poor", () => {
    const s = createNight(quiet(8), 1)
    s.supplies.basket = 0
    const events = until(s, at + 12, (state) => {
      state.vibe = 30
    })
    expect(phases(events)).toEqual(["arrive", "smallGift"])
    expect(s.supplies.basket).toBe(2)
  })

  it("leaves coal for the vibe-killers", () => {
    const s = createNight(quiet(8), 1)
    until(s, at - 10)
    const nazi = spawnNazi(s, "sailor", "uboat", 0)
    until(s, at)
    const before = nazi.heat
    const events = until(s, at + 12)
    expect(phases(events)).toContain("coal")
    expect(nazi.heat).toBeGreaterThan(before + 20)
  })

  it("knocks, then takes a sauna himself", () => {
    const s = createNight(quiet(8), 1)
    until(s, at + 5)
    expect(s.tradition.tomte?.x).toBe(TOMTE_SPOT)
    until(s, at + 14)
    expect(s.tradition.tomte).toBeNull()
    const tomte = s.guests.find((guest) => guest.kind === "tomte")
    expect(tomte?.state).toBe("sauna")
    expect(tomte?.hi).toBeGreaterThan(100)
  })
})

describe("valborg", () => {
  const at = nightById(10)!.tradition!.at

  it("lights the bonfire and warms the deck", () => {
    const s = createNight(quiet(10), 1)
    until(s, at - 5)
    const fan = drinker(s, 0)
    fan.heat = 500
    const events = until(s, at + 1)
    expect(phases(events)).toEqual(["light"])
    expect(s.tradition.bonfire).toBe(true)
    const lit = fan.chill
    until(s, at + 6)
    expect(fan.chill).toBeGreaterThan(lit)
  })
})

describe("midsummer", () => {
  const at = nightById(12)!.tradition!.at

  it("raises the maypole after a while", () => {
    const s = createNight(quiet(12), 1)
    expect(poleReady(s)).toBe(false)
    until(s, at + 1)
    expect(poleReady(s)).toBe(true)
  })

  it("makes everyone dance, vibe-killers on the deck included", () => {
    const s = createNight(quiet(12), 1)
    until(s, at + 1)
    const nazi = spawnNazi(s, "soldier", "dinghy", 0)
    until(s, at + 12)
    nazi.x = 280
    nazi.state = "windup"
    nazi.antic = "cannonball"
    nazi.stateTime = 2
    nazi.windupTotal = 2
    const heat = nazi.heat
    applyCommand(s, { type: "pole" })
    expect(nazi.state).not.toBe("windup")
    expect(poleReady(s)).toBe(false)
    const events = until(s, at + 12 + DANCE_SECONDS - 1)
    expect(events.some((event) => event.type === "windup")).toBe(false)
    expect(nazi.heat).toBeGreaterThan(heat + 20)
  })

  it("cannot be spammed", () => {
    const s = createNight(quiet(12), 1)
    until(s, at + 1)
    applyCommand(s, { type: "pole" })
    until(s, at + DANCE_SECONDS + 5)
    applyCommand(s, { type: "pole" })
    expect(s.tradition.dance).toBe(0)
  })
})
