import { describe, expect, it } from "vitest"
import { nightById, type NightDef } from "../../shared/nights.ts"
import { spawnGuest } from "../../src/sim/guests.ts"
import { BENCH_SEATS, DOOR_X } from "../../src/sim/layout.ts"
import { createNight, step } from "../../src/sim/night.ts"
import type { NightState, SimEvent } from "../../src/sim/types.ts"
import {
  BLEND_SECONDS,
  forecast,
  sunshine,
  weatherAt,
  type WeatherKind,
} from "../../src/sim/weather.ts"

const quiet = (id: number): NightDef => ({
  ...nightById(id)!,
  guestInterval: [9999, 9999],
  waves: [],
})

const under = (kind: WeatherKind, night: NightDef, seed = 1) => {
  const s = createNight(night, seed)
  s.forecast = [{ from: 0, kind }]
  return s
}

const run = (s: NightState, ticks: number) => {
  const events: SimEvent[] = []
  for (let tick = 0; tick < ticks && !s.ended; tick++)
    events.push(...step(s).events)
  return events
}

const hostCooling = (kind: WeatherKind) => {
  const s = under(kind, quiet(11))
  s.host.x = DOOR_X + 30
  s.host.heat = 80
  run(s, 50)
  return 80 - s.host.heat
}

const beerChill = (kind: WeatherKind) => {
  const s = under(kind, quiet(11))
  const guest = spawnGuest(s, "techbro")
  guest.state = "beer"
  guest.x = BENCH_SEATS[0]
  guest.coolSpot = 0
  guest.heat = 100
  guest.chill = 50
  run(s, 60)
  return guest.chill
}

const windups = (kind: WeatherKind, seed: number) =>
  run(under(kind, nightById(12)!, seed), 3000).flatMap((event) =>
    event.type === "windup" ? [event.antic] : [],
  )

describe("weather", () => {
  it("is the same for the same seed", () => {
    expect(forecast("autumn", 42)).toEqual(forecast("autumn", 42))
    expect(forecast("autumn", 42)).not.toEqual(forecast("autumn", 43))
  })

  it("never snows at midsummer or in spring", () => {
    for (let seed = 0; seed < 40; seed++)
      for (const season of ["midsummer", "spring"] as const)
        expect(forecast(season, seed).some((s) => s.kind === "snow")).toBe(
          false,
        )
  })

  it("changes weather during a shift", () => {
    const segments = forecast("winter", 7)
    expect(
      segments.filter((segment) => segment.from < 300).length,
    ).toBeGreaterThan(1)
    for (let index = 1; index < segments.length; index++)
      expect(segments[index]?.kind).not.toBe(segments[index - 1]?.kind)
  })

  it("blends smoothly between spells", () => {
    const segments = forecast("autumn", 3)
    const change = segments[1]?.from ?? 0
    for (let t = change - 1; t < change + BLEND_SECONDS + 1; t += 0.1) {
      const a = weatherAt(segments, t)
      const b = weatherAt(segments, t + 0.1)
      expect(Math.abs(a.cloud - b.cloud)).toBeLessThan(0.05)
      expect(Math.abs(a.rain - b.rain)).toBeLessThan(0.05)
    }
  })
})

describe("weather gameplay", () => {
  it("lets the sun shine only by day under clear skies", () => {
    const clear = weatherAt([{ from: 0, kind: "clear" }], 0)
    const cloudy = weatherAt([{ from: 0, kind: "cloudy" }], 0)
    const midsummer = nightById(11)!
    expect(sunshine(midsummer, clear, 0)).toBeGreaterThan(0.5)
    expect(sunshine(midsummer, cloudy, 0)).toBeLessThan(0.3)
    expect(sunshine(nightById(8)!, clear, 300)).toBe(0)
  })

  it("cools the host faster in rain and snow, slower in the sun", () => {
    expect(hostCooling("rain")).toBeGreaterThan(hostCooling("cloudy"))
    expect(hostCooling("snow")).toBeGreaterThan(hostCooling("cloudy"))
    expect(hostCooling("clear")).toBeLessThan(hostCooling("cloudy"))
  })

  it("soaks beer drinkers in the rain and cheers them in the sun", () => {
    expect(beerChill("rain")).toBeLessThan(beerChill("cloudy"))
    expect(beerChill("clear")).toBeGreaterThan(beerChill("cloudy"))
  })

  it("fills a limited bucket in the rain", () => {
    const wet = under("rain", quiet(9))
    wet.supplies.bucket = 0
    const events = run(wet, 200)
    expect(wet.supplies.bucket).toBe(2)
    expect(events.filter((event) => event.type === "rainFill")).toHaveLength(2)

    const dry = under("cloudy", quiet(9))
    dry.supplies.bucket = 0
    run(dry, 200)
    expect(dry.supplies.bucket).toBe(0)
  })

  it("freezes the swim hole faster and chills the stove in snow", () => {
    const snowy = under("snow", quiet(5))
    const grey = under("cloudy", quiet(5))
    run(snowy, 300)
    run(grey, 300)
    expect(snowy.supplies.ice).toBeGreaterThan(grey.supplies.ice)
    expect(snowy.sauna.air).toBeLessThan(grey.sauna.air)
  })

  it("keeps vibe-killers in fog away from the ladder and the crate", () => {
    const lost = ["beerRaid", "cannonball"]
    const foggy = [1, 2, 3, 4].flatMap((seed) => windups("fog", seed))
    expect(foggy.length).toBeGreaterThan(20)
    expect(foggy.filter((antic) => lost.includes(antic))).toHaveLength(0)
    expect(
      windups("cloudy", 4).filter((antic) => lost.includes(antic)).length,
    ).toBeGreaterThan(0)
  })
})
