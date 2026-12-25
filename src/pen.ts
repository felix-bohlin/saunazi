/**
 * A pen that writes in whole pixels. Everyone's hand is made of the same
 * strokes, but leans and presses in its own way, so that two notes by the same
 * person can be seen to match. It has to be drawn when the page is, since the
 * name of the keeper can be anything.
 */
export type Hand = {
  /** How far a tall letter leans, as part of its height. */
  lean: number
  /** How wide the letters are, where 1 is as they are drawn below. */
  wide: number
  /** How wide the pen is on its way up and on its way down, in pixels. */
  nib: readonly [number, number]
}

type Glyph = readonly [width: number, ...strokes: string[]]

const BOWL = "9.5,8.5 6.5,10 3,8 1.5,4 3,.7 5.5,.7 8.5,4 10,10"
const LOOP = "0,3 4,11 6,17 5.2,21 3.2,19 2.2,12"
const HOOK = "1,16 3.5,19.5 4,14"
const ROUND = "8,19.8 4,17.5 2,11 3,3.5 7,.2 12,3.5 14,11 12,17.8 8,19.8"

/**
 * Letters as the points that the pen goes through. The line is at 0, small
 * letters are 10 high and tall ones 20. A stroke ends where the next begins.
 */
const GLYPHS: Record<string, Glyph> = {
  a: [12, BOWL, "10,10 9,4 9.3,1 10.5,.3 12,2.5"],
  b: [10, `${LOOP} 2,5 3,1 5.5,.3 8,2.5 8.2,6.5 6,9 3,7`],
  c: [9, "8,8 6.5,10 3.5,9 1.5,5 2.5,1.2 5,.2 9,2.8"],
  d: [12, BOWL, "10,21 10,10 9.3,3 9.9,.5 12,2.5"],
  e: [9, "0,2.8 3,4.5 7,7 6.5,9.8 4,9.5 1.8,6 2,2 4.5,.2 9,2.8"],
  f: [
    8,
    "0,3 4,11 6.5,17 6,21 4,20 3,14 3,0 2.8,-8 4,-10 5.5,-7 5,-2 3.5,.5",
    "3.5,.5 8,2.8",
  ],
  g: [12, BOWL, "10,10 9.6,0 9,-7 6.5,-10 4.3,-8 6,-4.5 12,2.5"],
  h: [12, `${LOOP} 2,0`, "2,4 4.5,8.5 7,10 9,8 9,3 9.8,.3 12,2.5"],
  i: [6, "0,3 3,10", "3,10 2.7,3 3.3,.4 6,2.5", "3.2,15 3.2,15.6"],
  j: [
    6,
    "0,3 4,10",
    "4,10 3.6,0 3,-7 1,-10 -1,-8 1,-4 6,2.5",
    "4.2,15 4.2,15.6",
  ],
  k: [
    11,
    `${LOOP} 2,0`,
    "2,4.5 5,9 8,9.5 7.5,6.5 3,5",
    "3.5,5 6.5,4 7.5,1 9,.2 11,2.5",
  ],
  l: [7, `${LOOP} 2.4,3 3.5,.3 7,2.5`],
  m: [
    17,
    "0,3 1,8 2.5,9.8 3,8 3,0",
    "3,4 5.5,9 7.5,9.8 8.5,7.5 8.5,0",
    "8.5,4 11,9 13,9.8 14,7.5 14,2.5 15,.3 17,2.5",
  ],
  n: [
    12,
    "0,3 1,8 2.5,9.8 3,8 3,0",
    "3,4 5.5,9 8,9.8 9,7.5 9,2.5 10,.3 12,2.5",
  ],
  o: [
    11,
    "7,9.7 4,9.5 1.5,5.5 2.3,1.3 5,.2 8,3 8.3,7 6.5,9.7",
    "6.5,9.5 8,7.8 11,8",
  ],
  p: [
    12,
    "0,3 3,10",
    "3,11 2.8,0 2.6,-10",
    "3,6 5,9.5 8,9.5 9.5,6 8,1.5 5,.3 3,2",
    "7,.7 9,.5 12,2.5",
  ],
  q: [12, BOWL, "10,10 9.6,0 9.5,-10", "9.5,-10 12,-4"],
  r: [8, "0,3 1.2,8 2.4,9.8 3,8 3,0", "3,5 5,9 7.8,9.6"],
  s: [8, "7,8.5 5,10 2.8,9 3,6.7 6,4.5 6.5,2 4.5,.2 1.2,1.2"],
  t: [7, "0,3 3.5,11", "3.5,16 3,5 3.2,1 4.5,.3 7,2.5", ".8,10.5 6.5,10.7"],
  u: [
    12,
    "0,3 2,10",
    "2,10 2,3 3.5,.3 6,1 9,6 9.5,10",
    "9.5,10 9,3 9.8,.4 12,2.5",
  ],
  v: [10, "0,5 1.2,9 2.4,9.6 3,7 4.5,.3", "4.5,.3 7,5 8,9.5 10,8.3"],
  w: [
    15,
    "0,5 1.2,9 2.4,9.6 3,6 4.3,.3",
    "4.3,.3 6.5,4 7.7,9",
    "7.7,9 8.3,4 9.5,.3",
    "9.5,.3 11.5,4 12.7,9.5 15,8.3",
  ],
  x: [10, ".5,8 2.5,9.8 4.5,6 6,1.5 7.5,.3 10,2.5", "8,9.8 5,5 1,.2"],
  y: [
    12,
    "0,3 2,10",
    "2,10 2,4 3.5,1 6,1.5 9,6 9.6,10",
    "9.6,10 9.4,0 8.5,-7 6,-10 4.3,-8 6,-4.5 12,2.5",
  ],
  z: [9, "1,9 3,10 7.5,9.5", "7.5,9.5 4,5 1,.4", "1,.4 4,.9 9,1.5"],
  A: [
    16,
    "0,1 2,.2 5,4 9,13 12,20",
    "12,20 12.2,8 12.5,2 13.6,.3 16,2.5",
    "5,7 13,7.5",
  ],
  B: [
    14,
    "4,19 3.5,8 3,0",
    "1,17 5,20 10,19.5 11,15.5 8,11.5 4.5,11",
    "6,11 11,10 12.5,5.5 10,1 5,0 2,1.5",
  ],
  C: [13, "12,16 10.5,19.8 6.5,19 2.5,13 2,6 4.5,1 8,.3 13,3.5"],
  D: [16, "5,19 4.3,8 3.5,1", "1,16 5,20 10,18.5 13.5,12 12,4.5 7,.3 2,.8"],
  E: [
    12,
    "11,17 9,20 5.5,19 4.5,15 7,11.5 9,11",
    "7.5,11.3 3.5,9.5 2,5 4,.8 7.5,.3 12,3",
  ],
  F: [
    12,
    "2,17 4,19.7 8,19 13,20",
    "8,19 7.5,8 6,1.5 3,0 1,2",
    "4.5,10.5 11,11",
  ],
  G: [
    15,
    "12,16 10.5,19.8 6.5,19 2.5,13 2,6 4.5,1 8,1 11,5 11.5,9",
    "11.5,9.5 11.3,0 10,-6 7,-8 5.5,-5.5 8,-2.5 15,2.5",
  ],
  H: [
    16,
    `${HOOK} 3.5,0`,
    "12.5,20 12,8 12.3,2 13.5,.3 16,2.5",
    "3.8,10 12.2,10.5",
  ],
  I: [8, "2,16 4.5,19.5 5,13 4.3,3 2.5,0 .5,1.5"],
  J: [11, "2,17 5,20 8,19.5", "8,19.5 7.5,6 6.5,-5 4,-8.5 1.5,-6 4,-2 11,2.5"],
  K: [
    14,
    `${HOOK} 3.5,0`,
    "12.5,19.5 8.5,13.5 4,9.5",
    "6,11 8.5,5 11,.3 14,2.5",
  ],
  L: [
    13,
    "9.5,17 8,20 5.5,17.5 5.5,8 4.5,2 2.5,.3 1.2,1.8 3.5,2.5 8,.5 13,2.5",
  ],
  M: [
    19,
    "0,1 1.5,.3 3,6 4.5,20",
    "4.5,20 8.5,4",
    "8.5,4 14.5,20",
    "14.5,20 14.8,8 15,2 16.3,.3 19,2.5",
  ],
  N: [16, "0,1 1.5,.3 3,6 4,20", "4,20 12,1", "12,1 13,14 15.5,20"],
  O: [15, ROUND],
  P: [12, "4.5,19 4,8 3.5,0", "1,16 5,20 10,19.5 12,15.5 10,11 5,9.5"],
  Q: [15, ROUND, "8,5 12,1 15,-1"],
  R: [
    14,
    "4.5,19 4,8 3.5,0",
    "1,16 5,20 10,19.5 12,15.5 10,11 5,9.5",
    "7,10 9.5,4 11.5,.5 14,2.5",
  ],
  S: [12, "12,17 10,20 6.5,19 5.5,15.5 8,11.5 10.5,7 9.5,2 6,0 2,1.5 1,4.5"],
  T: [12, "1,16 3,19.5 8,18.7 14,20", "8.5,19 8,8 6.5,1.5 4,0 2,2"],
  U: [
    16,
    `${HOOK} 3.7,4 6,.5 9.5,3 12.5,12 13,20`,
    "13,20 12.5,6 12.8,1 13.8,.3 16,2.5",
  ],
  V: [13, "1,16 3,19.5 4.5,15 7,.3", "7,.3 10,9 13,19 15,19.5"],
  W: [
    18,
    "1,16 3,19.5 4.5,15 6.5,.3",
    "6.5,.3 11,15",
    "11,15 13,.3",
    "13,.3 16,10 19,19.5",
  ],
  X: [14, "1,17 3.5,19.5 6,14 10,3 12,.3 14,2.5", "13.5,19.5 7.5,10 1.5,.3"],
  Y: [
    15,
    `${HOOK} 5.5,10 8,10 12,15 13,20`,
    "13,20 12.5,4 11,-5 8,-8.5 5.5,-6 8,-2 15,2.5",
  ],
  Z: [13, "2,17 4,19.7 12,19.5", "12,19.5 7,11 2,.5", "2,.5 6,1.5 13,.8"],
  0: [10, "5,16 2,12 1.5,6 4,.2 7.5,3 8.3,10 5.5,16"],
  1: [8, "1.5,12 5,16", "5,16 4.7,0"],
  2: [10, "1.5,12 3.5,15.8 7,14.5 7,10.5 1.2,.5", "1.2,.5 4,1 9,.5"],
  3: [9, "1.5,14 4.5,16 7.5,13.5 4,9", "4,9 8,6.5 6.5,1 3,.2 .8,2.5"],
  4: [10, "5.5,16 1,5.5", "1,5.5 9,5.5", "7,10 6.5,0"],
  5: [9, "8,16 3,15.5", "3,15.5 2,9.5 6,9.8 8,5.5 5,.3 1,1.5"],
  6: [9, "7.5,15.5 3,11 1.5,5 3.5,.3 7,2 7,6.5 4,8 1.8,5"],
  7: [9, "1,15.5 8.5,15.5", "8.5,15.5 4.5,6 3.5,0", "2.5,8 7.5,8"],
  8: [9, "7,14 4.5,16 2,13.5 4.5,9 7.5,5 5,.2 1.8,3 4,8 7,14"],
  9: [9, "7.5,12.5 4.5,16 1.8,12 4.5,8.5 7.5,12", "7.8,14 7.5,6 5,0"],
  æ: [18, BOWL, "9.5,4.5 16,7 15.5,9.8 13,9.5 10.5,6 11,2 13.5,.2 18,2.8"],
  ø: [11, "7,9.7 4,9.5 1.5,5.5 2.3,1.3 5,.2 8,3 8.3,7 6.5,9.7", "1,-1 9.5,11"],
  Æ: [
    20,
    "0,1 2,.2 5,4 9,13 12,20",
    "12,20 11,0",
    "12,20 19,19.5",
    "11.5,10.5 17,10.5",
    "11,.3 19,1",
    "5,7 11,7.5",
  ],
  Ø: [15, ROUND, "1,-1 14,21"],
  ß: [
    11,
    "0,3 2.5,12 4,19 7,20 8,16 5,11",
    "5,11 9,7 8,1.5 5,.3",
    "2.5,12 2.4,-6",
  ],
  ł: [7, `${LOOP} 2.4,3 3.5,.3 7,2.5`, "0,9 6,13"],
  ð: [11, "9,10 6,10 2.5,8 1.5,4 3,.7 6,.5 9,5 8,14 4,20", "3.5,14 9.5,18"],
  þ: [12, "3,20 2.6,-10", "3,6 5,9.5 8,9.5 9.5,6 8,1.5 5,.3 3,2"],
  đ: [12, BOWL, "10,21 10,10 9.3,3 9.9,.5 12,2.5", "6,16 13,17"],
  Đ: [
    16,
    "5,19 4.3,8 3.5,1",
    "1,16 5,20 10,18.5 13.5,12 12,4.5 7,.3 2,.8",
    "1,10 8,10.5",
  ],
  Ł: [
    13,
    "9.5,17 8,20 5.5,17.5 5.5,8 4.5,2 2.5,.3 1.2,1.8 3.5,2.5 8,.5 13,2.5",
    "2,8 9,13",
  ],
  " ": [8],
  ".": [7, "4,.6 4.2,1"],
  ",": [6, "3.6,1 2.2,-3.5"],
  ":": [6, "2.4,8 2.5,8.6", "2,.6 2.1,1.2"],
  "!": [6, "3.5,20 2.8,6", "2.4,.6 2.5,1"],
  "?": [9, "1.5,16 4.5,19.8 7.5,17 6.5,12 4,9 4,6", "3.8,.6 3.9,1"],
  "-": [8, "1.5,6 6,6"],
  "·": [6, "2.5,6 2.7,6.5"],
  "'": [4, "2.5,20 2,15.5"],
  "’": [4, "2.8,20 1.6,15.5"],
}

/** Marks over a small letter, from its middle. Capitals have them higher. */
const MARKS: Record<string, string[]> = {
  "\u0300": ["-2,17 1,13.5"],
  "\u0301": ["-1,13.5 2,17"],
  "\u0302": ["-3,13.5 0,16.5", "0,16.5 3,13.5"],
  "\u0303": ["-3.5,14 -1.5,16 1.5,14 3.5,16"],
  "\u0304": ["-3,15 3,15"],
  "\u0306": ["-3,16 0,13.5 3,16"],
  "\u0307": ["0,15 0,15.6"],
  "\u0308": ["-2.6,14.8 -2.6,15.6", "2.6,14.8 2.6,15.6"],
  "\u030a": ["0,13 -2.2,14.8 0,17 2.2,14.8 0,13"],
  "\u030b": ["-2,13.5 0,17", "1.5,13.5 3.5,17"],
  "\u030c": ["-3,16.5 0,13.5", "0,13.5 3,16.5"],
  "\u0327": ["0,0 1,-2.5 -1.5,-4"],
  "\u0328": ["2,0 .5,-2.5 3,-4"],
}

type Point = readonly [number, number]

const points = (stroke: string): Point[] =>
  stroke.split(" ").map((pair) => {
    const [x, y] = pair.split(",").map(Number)
    return [x ?? 0, y ?? 0]
  })

/** A soft line through all the points, in so many steps for each unit. */
const curve = (through: Point[], fine: number) => {
  const out: Point[] = []
  for (let i = 0; i < through.length - 1; i++) {
    const b = through[i] ?? [0, 0]
    const c = through[i + 1] ?? b
    const a = through[i - 1] ?? b
    const d = through[i + 2] ?? c
    const steps = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * fine) || 1
    const at = (axis: 0 | 1, t: number) =>
      0.5 *
      (2 * b[axis] +
        (c[axis] - a[axis]) * t +
        (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
        (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3)
    for (let step = 0; step <= steps; step++)
      out.push([at(0, step / steps), at(1, step / steps)])
  }
  return out
}

/** Every stroke of a text, along with how wide it is. */
const strokes = (text: string) => {
  const lines: Point[][] = []
  let x = 0
  let last = { from: 0, tall: false, width: 0 }
  for (const char of text.normalize("NFD")) {
    const mark = MARKS[char]
    const shapes = mark ?? GLYPHS[char]
    if (!shapes) return null
    if (!mark) {
      const [width] = shapes as Glyph
      last = {
        from: x,
        tall: char !== char.toLowerCase(),
        width: Number(width),
      }
      x += last.width
    }
    const left = mark
      ? last.from + last.width / 2 - (last.tall ? -1.5 : 0.3)
      : last.from
    const up = mark && last.tall ? 9 : 0
    for (const shape of shapes)
      if (typeof shape === "string")
        lines.push(points(shape).map(([px, py]) => [px + left, py + up]))
  }
  return { lines, width: x }
}

/** Runs of pixels as one path. */
export const runs = (
  has: (x: number, y: number) => boolean,
  left: number,
  top: number,
  right: number,
  bottom: number,
) => {
  let path = ""
  for (let y = top; y < bottom; y++)
    for (let x = left; x < right; x++) {
      if (!has(x, y)) continue
      const from = x
      while (x < right && has(x, y)) x++
      path += `M${from} ${y}h${x - from}v1h${from - x}z`
    }
  return path
}

/** How much of a pixel has to be covered for it to be ink, or a trace of it. */
const INK = 0.5
const TRACE = 0.2
/** How many parts a pixel is measured in, each way. */
const FINE = 4

export type Written = { ink: string; trace: string; width: number }

/** How wide a text is, in pixels, or nothing if it has letters we lack. */
export const measure = (text: string, size: number, { wide }: Hand) => {
  const found = strokes(text)
  return found && (found.width * wide * size) / 10
}

/** What has been written, since the same papers are shown again and again. */
const kept = new Map<string, Written | null>()

/**
 * Writes a text with its line at `y`. `size` is how many pixels high a small
 * letter is. Gives nothing if there is a letter that we have no strokes for.
 */
export const write = (
  text: string,
  x: number,
  y: number,
  size: number,
  hand: Hand,
): Written | null => {
  const key = JSON.stringify([text, x, y, size, hand])
  const before = kept.get(key)
  if (before !== undefined) return before
  const written = draw(text, x, y, size, hand)
  kept.set(key, written)
  return written
}

const draw = (
  text: string,
  x: number,
  y: number,
  size: number,
  { lean, nib, wide }: Hand,
): Written | null => {
  const found = strokes(text)
  if (!found) return null
  const unit = size / 10
  const covered = new Set<number>()
  // Wide enough for any text, so that a part of a pixel is one number.
  const ROW = 8192
  const stamp = (cx: number, cy: number, r: number) => {
    const reach = r * FINE
    for (let py = Math.floor(cy * FINE - reach); py <= cy * FINE + reach; py++)
      for (
        let px = Math.floor(cx * FINE - reach);
        px <= cx * FINE + reach;
        px++
      )
        if (Math.hypot(px + 0.5 - cx * FINE, py + 0.5 - cy * FINE) <= reach)
          covered.add((py + ROW / 4) * ROW + px + ROW / 4)
  }
  for (const line of found.lines) {
    let before: Point | null = null
    // A dot is a whole pixel, so that it is not lost between two.
    const [start, end] = line
    const dot =
      line.length === 2 &&
      !!start &&
      !!end &&
      Math.hypot(end[0] - start[0], end[1] - start[1]) < 1
    for (const [px, py] of curve(line, unit * FINE)) {
      const at: Point = [x + (px * wide + py * lean) * unit, y - py * unit]
      if (dot) {
        const reach = nib[1] > 2 ? 0 : 0.5
        stamp(
          Math.floor(at[0]) + reach,
          Math.floor(at[1]) + reach,
          Math.max(0.7, nib[1] / 2),
        )
        break
      }
      const length = before
        ? Math.hypot(at[0] - before[0], at[1] - before[1])
        : 0
      const down = before && length ? (at[1] - before[1]) / length : 0
      stamp(...at, (nib[0] + (nib[1] - nib[0]) * Math.max(0, down)) / 2)
      before = at
    }
  }
  const pixels = new Map<number, number>()
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const part of covered) {
    const px = Math.floor(((part % ROW) - ROW / 4) / FINE)
    const py = Math.floor((Math.floor(part / ROW) - ROW / 4) / FINE)
    const key = (py + ROW) * ROW + px + ROW / 4
    pixels.set(key, (pixels.get(key) ?? 0) + 1 / FINE ** 2)
    left = Math.min(left, px)
    right = Math.max(right, px + 1)
    top = Math.min(top, py)
    bottom = Math.max(bottom, py + 1)
  }
  const cover = (px: number, py: number) =>
    pixels.get((py + ROW) * ROW + px + ROW / 4) ?? 0
  const area = [left, top, right, bottom] as const
  return {
    ink: runs((px, py) => cover(px, py) >= INK, ...area),
    trace: runs(
      (px, py) => cover(px, py) >= TRACE && cover(px, py) < INK,
      ...area,
    ),
    width: found.width * wide * unit,
  }
}
