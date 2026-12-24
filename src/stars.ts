import { WIDTH } from "./layout.ts"

/** A star: how bright it is, how much that varies, and how fast. */
export type Star = {
  alpha: number
  bright: boolean
  phase: number
  sways: number
  tempo: number
  x: number
  y: number
}

const FIELD = 56

const numbers = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

/** The same stars every night. */
export const stars = (): Star[] => {
  const place = numbers(7)
  const light = numbers(19)
  const field = Array.from({ length: FIELD }, () => ({
    x: Math.floor(place() * WIDTH),
    y: Math.floor(place() * 58),
    bright: place() > 0.7,
  }))
  // The upper field is the same one upside down, and fainter.
  return [
    ...field.map((star) => ({ ...star, alpha: 0.8 })),
    ...field.map((star) => ({ ...star, alpha: 0.5, y: -1 - star.y })),
  ].map((star) => ({
    ...star,
    phase: light() * Math.PI * 2,
    // Every third one hardly moves, or the whole sky would shimmer.
    sways: light() < 0.33 ? 0.06 : 0.22 + light() * 0.2,
    tempo: 0.7 + light() * 1.5,
  }))
}

/** How strongly a star shines at a time, in seconds. */
export const shine = ({ alpha, phase, sways, tempo }: Star, time: number) => {
  // Two waves that never quite meet, so that it does not blink to a beat.
  const wave =
    Math.sin(time * tempo + phase) * 0.65 +
    Math.sin(time * tempo * 2.7 + phase * 3) * 0.35
  return Math.min(1, Math.max(0, alpha * (1 + wave * sways)))
}
