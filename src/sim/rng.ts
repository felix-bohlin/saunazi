export type Rng = { state: number }

export const createRng = (seed: number): Rng => ({ state: seed >>> 0 || 1 })

export const next = (rng: Rng) => {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0
  let t = rng.state
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const range = (rng: Rng, min: number, max: number) =>
  min + next(rng) * (max - min)

export const pick = <T>(rng: Rng, items: readonly T[]): T => {
  const item = items[Math.floor(next(rng) * items.length)]
  if (item === undefined) throw new Error("pick from empty list")
  return item
}

export const chance = (rng: Rng, p: number) => next(rng) < p
