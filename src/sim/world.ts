import { areaOf, BENCH_SEATS, DECK_SPOTS, SEATS } from "./layout.ts"
import { next } from "./rng.ts"
import type { NightState, SimEvent, SpeechKey } from "./types.ts"

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

export const emit = (s: NightState, event: SimEvent) => {
  s.events.push(event)
}

export const say = (
  s: NightState,
  actor: "guest" | "host" | "nazi",
  id: number,
  key: SpeechKey,
) => emit(s, { actor, id, key, type: "speech" })

export const addScore = (s: NightState, amount: number, x: number) => {
  s.score = Math.max(0, s.score + amount)
  emit(s, { amount, type: "score", x })
}

export const addVibe = (s: NightState, amount: number) => {
  s.vibe = clamp(s.vibe + amount, 0, 100)
}

export const moveToward = (x: number, target: number, step: number) =>
  Math.abs(target - x) <= step ? target : x + Math.sign(target - x) * step

export const seconds = (s: NightState) => s.tick / 10

export const takenSeats = (s: NightState) => {
  const taken = new Set<number>()
  for (const guest of s.guests) if (guest.seat !== null) taken.add(guest.seat)
  for (const nazi of s.nazis) if (nazi.seat !== null) taken.add(nazi.seat)
  return taken
}

export const freeSeat = (s: NightState, preferUpper: boolean) => {
  const taken = takenSeats(s)
  const free = SEATS.map((seat, index) => ({ ...seat, index })).filter(
    (seat) => !taken.has(seat.index),
  )
  if (free.length === 0) return null
  const preferred = free.filter((seat) => (seat.tier === 1) === preferUpper)
  const pool = preferred.length > 0 ? preferred : free
  return pool[Math.floor(next(s.rng) * pool.length)]?.index ?? null
}

export const takenBenchSeats = (s: NightState) => {
  const taken = new Set<number>()
  for (const guest of s.guests) {
    if (guest.coolSpot !== null) taken.add(guest.coolSpot)
  }
  if (s.host.seat !== null) taken.add(s.host.seat)
  return taken
}

export const freeBenchSeat = (s: NightState, nearX: number) => {
  const taken = takenBenchSeats(s)
  let best: number | null = null
  BENCH_SEATS.forEach((x, index) => {
    if (taken.has(index)) return
    if (best === null) best = index
    else if (Math.abs(x - nearX) < Math.abs((BENCH_SEATS[best] ?? 0) - nearX))
      best = index
  })
  return best
}

export const freeDeckSpot = (s: NightState) => {
  const taken = new Set<number>()
  for (const nazi of s.nazis) if (nazi.spot !== null) taken.add(nazi.spot)
  const free = DECK_SPOTS.map((_, index) => index).filter(
    (index) => !taken.has(index),
  )
  if (free.length === 0) return null
  return free[Math.floor(next(s.rng) * free.length)] ?? null
}

export const seatX = (seat: number) => SEATS[seat]?.x ?? 120

export const seatTier = (seat: number) => SEATS[seat]?.tier ?? 0

export const benchX = (seat: number) => BENCH_SEATS[seat] ?? 300

export const deckX = (spot: number) => DECK_SPOTS[spot] ?? 230

export const sameArea = (a: number, b: number) => areaOf(a) === areaOf(b)
