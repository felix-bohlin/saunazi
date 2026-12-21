import type { Season } from "../../shared/nights.ts"
import { createRng, next, range } from "./rng.ts"

export type WeatherKind = "clear" | "cloudy" | "fog" | "rain" | "snow"

export type Weather = {
  cloud: number
  fog: number
  kind: WeatherKind
  rain: number
  snow: number
}

type Segment = { from: number; kind: WeatherKind }

const CHANCES: Record<Season, [WeatherKind, number][]> = {
  autumn: [
    ["clear", 0.3],
    ["cloudy", 0.3],
    ["fog", 0.15],
    ["rain", 0.25],
  ],
  lucia: [
    ["clear", 0.2],
    ["cloudy", 0.2],
    ["fog", 0.1],
    ["snow", 0.5],
  ],
  midsummer: [
    ["clear", 0.6],
    ["cloudy", 0.25],
    ["rain", 0.15],
  ],
  spring: [
    ["clear", 0.45],
    ["cloudy", 0.3],
    ["fog", 0.05],
    ["rain", 0.2],
  ],
  winter: [
    ["clear", 0.3],
    ["cloudy", 0.25],
    ["fog", 0.1],
    ["snow", 0.35],
  ],
}

const LOOK: Record<WeatherKind, Omit<Weather, "kind">> = {
  clear: { cloud: 0.12, fog: 0, rain: 0, snow: 0 },
  cloudy: { cloud: 0.75, fog: 0, rain: 0, snow: 0 },
  fog: { cloud: 0.45, fog: 1, rain: 0, snow: 0 },
  rain: { cloud: 1, fog: 0.15, rain: 1, snow: 0 },
  snow: { cloud: 0.85, fog: 0.1, rain: 0, snow: 1 },
}

export const BLEND_SECONDS = 8
const SPELL: [number, number] = [45, 110]
const HORIZON = 3600

const roll = (season: Season, value: number, not: WeatherKind | null) => {
  const options = CHANCES[season].filter(([kind]) => kind !== not)
  const total = options.reduce((sum, [, weight]) => sum + weight, 0)
  let left = value * total
  for (const [kind, weight] of options) {
    left -= weight
    if (left <= 0) return kind
  }
  return options.at(-1)?.[0] ?? "clear"
}

export const forecast = (season: Season, seed: number): Segment[] => {
  const rng = createRng((seed ^ 0x9e3779b9) >>> 0)
  const segments: Segment[] = []
  let from = 0
  let kind: WeatherKind | null = null
  while (from < HORIZON) {
    kind = roll(season, next(rng), kind)
    segments.push({ from, kind })
    from += range(rng, SPELL[0], SPELL[1])
  }
  return segments
}

const smooth = (t: number) => t * t * (3 - 2 * t)

export const weatherAt = (segments: Segment[], seconds: number): Weather => {
  const time = seconds % HORIZON
  let index = 0
  while ((segments[index + 1]?.from ?? Infinity) <= time) index++
  const current = segments[index] ?? { from: 0, kind: "clear" as const }
  const previous = segments[index - 1]
  const look = LOOK[current.kind]
  if (!previous) return { ...look, kind: current.kind }
  const t = smooth(Math.min(1, (time - current.from) / BLEND_SECONDS))
  const before = LOOK[previous.kind]
  const mix = (key: keyof typeof look) =>
    before[key] + (look[key] - before[key]) * t
  return {
    cloud: mix("cloud"),
    fog: mix("fog"),
    kind: t < 0.5 ? previous.kind : current.kind,
    rain: mix("rain"),
    snow: mix("snow"),
  }
}
