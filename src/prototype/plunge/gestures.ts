export type Point = { x: number; y: number }

export type Glyph = "caret" | "circle" | "u" | "w" | "z"

const SAMPLES = 48
const THRESHOLD = 0.19
const MIN_LENGTH = 28

const line = (...corners: [number, number][]) => {
  const points: Point[] = []
  for (let index = 0; index < corners.length - 1; index++) {
    const [ax, ay] = corners[index] ?? [0, 0]
    const [bx, by] = corners[index + 1] ?? [0, 0]
    for (let step = 0; step < 12; step++) {
      const t = step / 12
      points.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t })
    }
  }
  const [x, y] = corners.at(-1) ?? [0, 0]
  points.push({ x, y })
  return points
}

const curve = (from: number, to: number, at: (angle: number) => Point) =>
  Array.from({ length: 40 }, (_, index) =>
    at(from + ((to - from) * index) / 39),
  )

export const SHAPES: Record<Glyph, Point[]> = {
  caret: line([0, 1], [0.5, 0], [1, 1]),
  circle: Array.from({ length: 40 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 39
    return { x: 0.5 + 0.5 * Math.sin(angle), y: 0.5 - 0.5 * Math.cos(angle) }
  }),
  u: curve(Math.PI, 0, (angle) => ({
    x: 0.5 + 0.5 * Math.cos(angle),
    y: Math.sin(angle),
  })),
  w: line([0, 0], [0.25, 1], [0.5, 0.35], [0.75, 1], [1, 0]),
  z: line([0, 0], [1, 0], [0, 1], [1, 1]),
}

const length = (points: Point[]) => {
  let total = 0
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1]
    const b = points[index]
    if (a && b) total += Math.hypot(b.x - a.x, b.y - a.y)
  }
  return total
}

const resample = (input: Point[]) => {
  const points = input.map((point) => ({ ...point }))
  const interval = length(points) / (SAMPLES - 1)
  const first = points[0]
  if (!first || interval === 0) return []
  const out: Point[] = [first]
  let travelled = 0
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1]
    const b = points[index]
    if (!a || !b) continue
    const step = Math.hypot(b.x - a.x, b.y - a.y)
    if (travelled + step >= interval && step > 0) {
      const t = (interval - travelled) / step
      const point = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
      out.push(point)
      points.splice(index, 0, point)
      travelled = 0
    } else travelled += step
  }
  const last = input.at(-1)
  if (last) while (out.length < SAMPLES) out.push({ ...last })
  return out.slice(0, SAMPLES)
}

const normalize = (input: Point[]) => {
  const points = resample(input)
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const width = Math.max(...xs) - Math.min(...xs)
  const height = Math.max(...ys) - Math.min(...ys)
  const big = Math.max(width, height, 1e-6)
  const sx = width < big * 0.15 ? big : width
  const sy = height < big * 0.15 ? big : height
  const cx = xs.reduce((sum, x) => sum + x, 0) / points.length
  const cy = ys.reduce((sum, y) => sum + y, 0) / points.length
  return points.map((point) => ({
    x: (point.x - cx) / sx,
    y: (point.y - cy) / sy,
  }))
}

const distance = (a: Point[], b: Point[]) => {
  let total = 0
  for (let index = 0; index < a.length; index++) {
    const p = a[index]
    const q = b[index]
    if (p && q) total += Math.hypot(p.x - q.x, p.y - q.y)
  }
  return total / a.length
}

const ring = (turn: number) =>
  curve(0, Math.PI * 2 * turn, (angle) => ({
    x: 0.5 + 0.5 * Math.sin(angle),
    y: 0.5 - 0.5 * Math.cos(angle),
  }))

const VARIANTS: [Glyph, Point[]][] = [
  ...(Object.entries(SHAPES) as [Glyph, Point[]][]),
  ["circle", ring(0.8)],
  ["circle", ring(0.7)],
]

const TEMPLATES = VARIANTS.flatMap(([glyph, points]) => [
  { glyph, points: normalize(points) },
  { glyph, points: normalize(points.toReversed()) },
])

export const recognize = (stroke: Point[]) => {
  if (stroke.length < 4 || length(stroke) < MIN_LENGTH) return null
  const points = normalize(stroke)
  let best: { glyph: Glyph; score: number } | null = null
  for (const template of TEMPLATES) {
    const score = distance(points, template.points)
    if (!best || score < best.score) best = { glyph: template.glyph, score }
  }
  return best && best.score < THRESHOLD ? best : null
}

export const glyphPath = (glyph: Glyph, size = 1, pad = 0) =>
  SHAPES[glyph]
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"}${(pad + point.x * size).toFixed(2)} ${(pad + point.y * size).toFixed(2)}`,
    )
    .join(" ")
