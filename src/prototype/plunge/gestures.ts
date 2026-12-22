export type Point = { x: number; y: number }

export type Swipe = "circle" | "down" | "side" | "up" | "zigzag"

const MIN_LENGTH = 40

const resample = (points: Point[], spacing: number) => {
  const first = points[0]
  if (!first) return []
  const out: Point[] = [first]
  let last = first
  for (const point of points) {
    const distance = Math.hypot(point.x - last.x, point.y - last.y)
    if (distance < spacing) continue
    out.push(point)
    last = point
  }
  return out
}

const pathLength = (points: Point[]) => {
  let total = 0
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1]
    const b = points[index]
    if (a && b) total += Math.hypot(b.x - a.x, b.y - a.y)
  }
  return total
}

const LEG = 22

const reversals = (points: Point[], axis: "x" | "y") => {
  let count = 0
  let direction = 0
  let run = 0
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1]
    const b = points[index]
    if (!a || !b) continue
    const delta = b[axis] - a[axis]
    const sign = Math.sign(delta)
    if (sign === 0) continue
    if (sign === direction || direction === 0) {
      direction = sign
      run += Math.abs(delta)
      continue
    }
    if (run >= LEG) {
      count++
      direction = sign
      run = Math.abs(delta)
    } else run = Math.max(0, run - Math.abs(delta))
  }
  return run >= LEG ? count : Math.max(0, count - 1)
}

const turning = (points: Point[]) => {
  let total = 0
  for (let index = 2; index < points.length; index++) {
    const a = points[index - 2]
    const b = points[index - 1]
    const c = points[index]
    if (!a || !b || !c) continue
    const first = Math.atan2(b.y - a.y, b.x - a.x)
    const second = Math.atan2(c.y - b.y, c.x - b.x)
    let delta = second - first
    while (delta > Math.PI) delta -= Math.PI * 2
    while (delta < -Math.PI) delta += Math.PI * 2
    total += delta
  }
  return Math.abs(total)
}

export const classify = (stroke: Point[]): Swipe | null => {
  const length = pathLength(stroke)
  if (stroke.length < 3 || length < MIN_LENGTH) return null
  const points = resample(stroke, 10)
  const start = stroke[0]
  const end = stroke.at(-1)
  if (!start || !end) return null
  const dx = end.x - start.x
  const dy = end.y - start.y
  const displacement = Math.hypot(dx, dy)
  const xs = stroke.map((point) => point.x)
  const ys = stroke.map((point) => point.y)
  const size = Math.max(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  )
  if (turning(points) > Math.PI * 1.5 && displacement < size * 0.6)
    return "circle"
  if (Math.max(reversals(points, "x"), reversals(points, "y")) >= 2)
    return "zigzag"
  if (displacement / length < 0.6) return null
  if (Math.abs(dy) > Math.abs(dx)) return dy < 0 ? "up" : "down"
  return "side"
}

export const SWIPE_PATHS: Record<Swipe, string> = {
  circle: "M12 3 A9 9 0 1 1 4.2 7.5 M4 2.5 L4.2 7.5 L9 7",
  down: "M12 2 L12 21 M5.5 14.5 L12 21 L18.5 14.5",
  side: "M2 12 L22 12 M7 7 L2 12 L7 17 M17 7 L22 12 L17 17",
  up: "M12 22 L12 3 M5.5 9.5 L12 3 L18.5 9.5",
  zigzag: "M2 6 L8 18 L12 8 L16 18 L22 6",
}

export const swipeSvg = (swipe: Swipe) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SWIPE_PATHS[swipe]}"/></svg>`
