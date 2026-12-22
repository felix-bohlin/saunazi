import type { NightDef, Season } from "../../shared/nights.ts"

export const ENDLESS_DAY_SECONDS = 600

type Sun = { depth: number; peak: number; rise: number; set: number }

export const SUN: Record<Season, Sun> = {
  autumn: { depth: 0.9, peak: 0.45, rise: 7.5, set: 17 },
  lucia: { depth: 1, peak: 0.2, rise: 8.7, set: 14.8 },
  midsummer: { depth: 0.3, peak: 1, rise: 3.5, set: 22.1 },
  spring: { depth: 0.75, peak: 0.85, rise: 5, set: 21 },
  winter: { depth: 1, peak: 0.28, rise: 8.5, set: 15.2 },
}

export type Daylight = {
  elevation: number
  moon: number | null
  morning: boolean
  sun: number | null
}

const wrap = (hour: number) => ((hour % 24) + 24) % 24

export const clockHour = (night: NightDef, seconds: number) => {
  const [opens, closes] = night.hours
  const passed = Number.isFinite(night.duration)
    ? (seconds / night.duration) * (closes - opens)
    : (seconds / ENDLESS_DAY_SECONDS) * 24
  return wrap(opens + passed)
}

export const daylight = (season: Season, hour: number): Daylight => {
  const { depth, peak, rise, set } = SUN[season]
  const h = wrap(hour)
  if (h >= rise && h <= set) {
    const sun = (h - rise) / (set - rise)
    return {
      elevation: Math.sin(sun * Math.PI) * peak,
      moon: null,
      morning: sun < 0.5,
      sun,
    }
  }
  const moon = wrap(h - set) / (24 - (set - rise))
  return {
    elevation: -Math.sin(moon * Math.PI) * depth,
    moon,
    morning: moon > 0.5,
    sun: null,
  }
}

export const formatClock = (hour: number) => {
  const minutes = Math.floor((wrap(hour) * 60) / 10) * 10
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
}
