import { UNVEILED_H, UNVEILED_W } from "../../src/unveiled.ts"
import { Canvas } from "./canvas.ts"
import { fill, grain, inPolygon, rng, tint, type Mask } from "./closeups.ts"
import { P } from "./palette.ts"

/**
 * The two who turn out to be someone else, as large as the screen. Each is in
 * three layers: where they are, what they are, and who they seem to be.
 *
 * Every screen cuts its own piece out of the picture. A phone held upright
 * sees all of the height but only the middle 92 columns, and one on its side
 * sees all of the width but only some 140 rows. The faces are in both.
 */

type Point = readonly [number, number]
type Height = (x: number, y: number) => number | null

const layer = (draw: (c: Canvas) => void) => {
  const c = new Canvas(UNVEILED_W, UNVEILED_H)
  draw(c)
  return c
}

// Shapes that light can fall on

/** Half an egg, lying on the picture, with corners the more `box` there is. */
const egg =
  (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rz: number,
    { box = 3.4, z = 0 } = {},
  ): Height =>
  (x, y) => {
    const left =
      1 - Math.abs((x - cx) / rx) ** box - Math.abs((y - cy) / ry) ** box
    return left < 0 ? null : z + rz * Math.sqrt(left)
  }

/** An arm or a finger: round, and as thick as it is told at each end. */
const limb =
  ([ax, ay]: Point, [bx, by]: Point, from: number, to: number, z = 0): Height =>
  (x, y) => {
    const [dx, dy] = [bx - ax, by - ay]
    const at = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
    )
    const r = from + (to - from) * at
    const off = Math.hypot(x - ax - dx * at, y - ay - dy * at)
    return off > r ? null : z + Math.sqrt(r * r - off * off)
  }

/** Grown together, softly where they are about as high. */
const joined =
  (soft: number, ...parts: Height[]): Height =>
  (x, y) => {
    let top: number | null = null
    for (const part of parts) {
      const h = part(x, y)
      if (h === null) continue
      if (top === null) top = h
      else {
        const k: number = Math.max(0, soft - Math.abs(top - h)) / soft
        top = Math.max(top, h) + (k * k * soft) / 4
      }
    }
    return top
  }

const maskOf = (height: Height): Mask => ({
  has: (x, y) => height(x, y) !== null,
})

type Light = {
  /** How much there is where none of it falls. */
  dim: number
  /** What it comes from, near enough for its place to matter. */
  lamp: { at: readonly [number, number, number]; power: number; reach: number }
  /** What is far off and falls on everything alike. */
  sky: { from: readonly [number, number, number]; power: number }
}

/** What it looks like from dark to light, and by the light of the lamp. */
type Stuff = { lamp: string[]; sky: string[] }

const unit = (v: readonly [number, number, number]) => {
  const long = Math.hypot(...v)
  return v.map((part) => part / long) as [number, number, number]
}

/** Picks from a row of colors, with a thin pattern between two of them. */
const toneOf = (tones: string[], amount: number, x: number, y: number) => {
  const at = Math.max(0, Math.min(0.999, amount)) * (tones.length - 1)
  const low = Math.floor(at)
  const edge = 0.5 + (grain(x, y) - 0.5) * 0.3
  return tones[at - low > edge ? low + 1 : low] ?? "#000000"
}

const sculpt = (
  c: Canvas,
  height: Height,
  { dim, lamp, sky }: Light,
  stuff: Stuff | ((x: number, y: number) => Stuff),
  /** Darker or lighter in places, as for wrinkles and shadows. */
  shade: (x: number, y: number) => number = () => 0,
) => {
  const far = unit(sky.from)
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const h = height(x, y)
      if (h === null) continue
      const side = (dx: number, dy: number) => height(x + dx, y + dy) ?? h - 3
      const n = unit([
        (side(-1, 0) - side(1, 0)) / 2,
        (side(0, -1) - side(0, 1)) / 2,
        1,
      ])
      const falls = ([lx, ly, lz]: [number, number, number]) =>
        Math.max(0, n[0] * lx + n[1] * ly + n[2] * lz)
      const [tx, ty, tz] = lamp.at
      const to: [number, number, number] = [tx - x, ty - y, tz - h]
      const near =
        (falls(unit(to)) * lamp.power) /
        (1 + (Math.hypot(...to) / lamp.reach) ** 2)
      const tone = dim + falls(far) * sky.power + shade(x, y)
      const { lamp: warm, sky: cold } =
        typeof stuff === "function" ? stuff(x, y) : stuff
      c.set(
        x,
        y,
        near > 0.3 + grain(x, y) * 0.08
          ? toneOf(warm, tone * 0.45 + near, x, y)
          : toneOf(cold, tone + near * 0.4, x, y),
      )
    }
}

/** A dark edge around what stands in front, like everyone in the game has. */
const edged = (c: Canvas, thick = 2, color: string = P.outline) => {
  const copy = c.crop(0, 0, c.width, c.height)
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      if (copy.get(x, y)) continue
      let near = false
      for (let dy = -thick; dy <= thick && !near; dy++)
        for (let dx = -thick; dx <= thick && !near; dx++) {
          const [px, py] = [x + dx, y + dy]
          if (px < 0 || py < 0 || px >= c.width || py >= c.height) continue
          near = Math.hypot(dx, dy) <= thick + 0.3 && copy.get(px, py) > 0
        }
      if (near) c.set(x, y, color)
    }
}

/** A stroke through some points, as thick as `wide` says along it. */
const stroke = (
  c: Canvas,
  points: readonly Point[],
  color: string,
  wide: (at: number) => number = () => 1,
) => {
  const parts = points.length - 1
  const at = (t: number): Point => {
    const from = Math.min(parts - 1, Math.floor(t * parts))
    const f = t * parts - from
    const pick = (index: number) =>
      points[Math.max(0, Math.min(parts, index))] ?? [0, 0]
    const [a, b, d, e] = [
      pick(from - 1),
      pick(from),
      pick(from + 1),
      pick(from + 2),
    ]
    const along = (k: 0 | 1) =>
      0.5 *
      (2 * b[k] +
        (d[k] - a[k]) * f +
        (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * f * f +
        (3 * b[k] - a[k] - 3 * d[k] + e[k]) * f * f * f)
    return [along(0), along(1)]
  }
  const steps = parts * 60
  for (let step = 0; step <= steps; step++) {
    const [x, y] = at((step / steps) * 0.9999)
    const r = wide(step / steps) / 2
    if (r <= 0.5) {
      c.set(x, y, color)
      continue
    }
    for (let dy = -Math.ceil(r); dy <= r; dy++)
      for (let dx = -Math.ceil(r); dx <= r; dx++)
        if (Math.hypot(dx, dy) <= r) c.set(x + dx, y + dy, color)
  }
}

const polygon = (c: Canvas, corners: readonly Point[], color: string) =>
  fill(c, { has: (x, y) => inPolygon(x + 0.5, y + 0.5, corners) }, color)

/** Fills between points, which are where the corners are. */
const patch = (c: Canvas, color: string, ...corners: Point[]) =>
  polygon(c, corners, color)

/** A drop of sweat, as large as the rest of the picture asks for. */
const drop = (c: Canvas, x: number, y: number) => {
  c.rect(x, y, 1, 2, "#9adcff")
  c.rect(x - 1, y + 2, 3, 3, "#9adcff")
  c.set(x - 1, y + 3, "#ffffff")
}

// Agda, who is Eisvogel

const LAMP = { x: 187, y: 112 }

const NIGHT: Light = {
  dim: 0.3,
  lamp: { at: [LAMP.x - 2, LAMP.y + 4, 34], power: 1.2, reach: 34 },
  sky: { from: [-0.5, -0.5, 0.8], power: 0.62 },
}

const PALE: Stuff = {
  lamp: ["#3f70b8", "#6aa8e8", "#a8d8fa", "#e2f6ff"],
  sky: ["#8a6478", "#c09a92", "#e6c4aa", "#f6dcc4"],
}
const FUR: Stuff = {
  lamp: ["#3a5690", "#6390cc", "#9cc8ee"],
  sky: ["#4d4048", "#6a5a4a", "#9a8672", "#b8a48c"],
}
const HAIR: Stuff = {
  lamp: ["#6a9cd4", "#b4dcf8"],
  sky: ["#8c8490", "#b8b0ac", "#d9d3c6", "#f0ebe0"],
}
const RED: Stuff = {
  lamp: ["#6a2a78", "#a850a8", "#dc92d4"],
  sky: ["#5c1a2a", "#8f2a24", "#c8463a", "#dc6a58"],
}
const BLUE: Stuff = {
  lamp: ["#1f50b4", "#3f86e6", "#8cc4ff"],
  sky: ["#1a2850", "#22345f", "#35508c", "#4868a8"],
}

const bay = layer((c) => {
  const SHORE = 116
  const random = rng(77)
  c.gradient(0, 0, UNVEILED_W, SHORE, [
    "#080c1c",
    "#0d1428",
    "#131c36",
    "#1a2544",
    "#2b3a62",
  ])
  for (let i = 0; i < 90; i++)
    c.set(
      random() * UNVEILED_W,
      random() * (SHORE - 26),
      random() > 0.6 ? "#f0f3ff" : "#6a78a8",
    )
  for (let x = -3; x < UNVEILED_W;) {
    const w = 10 + Math.floor(random() * 14)
    const h = 7 + Math.floor(random() * 15)
    const color = random() > 0.5 ? "#161e3a" : "#10162e"
    c.rect(x, SHORE - h, w, h, color)
    c.hline(x, SHORE - h, w, "#6d7fac")
    if (random() > 0.5) c.rect(x + 2, SHORE - h - 3, 2, 3, color)
    for (let y = SHORE - h + 3; y < SHORE - 2; y += 4)
      for (let wx = x + 2; wx < x + w - 2; wx += 4)
        if (random() > 0.86) c.rect(wx, y, 2, 2, P.amber)
    x += w
  }
  // The ice, in the same three blues as around the pontoon.
  c.rect(0, SHORE, UNVEILED_W, UNVEILED_H - SHORE, "#5f86ac")
  for (let i = 0; i < 150; i++) {
    const near = random()
    const y = SHORE + 1 + Math.floor(near ** 1.2 * (UNVEILED_H - SHORE))
    c.rect(
      random() * UNVEILED_W - 8,
      y,
      5 + near * 18,
      near > 0.5 ? 2 : 1,
      random() > 0.45 ? "#8fb2cf" : "#4a7098",
    )
  }
  // Open water, from the shore to where the boat has come from.
  const water: Mask = {
    has: (x, y) => {
      if (y < SHORE + 1) return false
      const t = (y - SHORE) / 50
      const middle = 84 - t * 34 + Math.round(Math.sin(t * 5) * 4)
      const jag = ((y >> 1) * 7) % 5
      return Math.abs(x - middle) + jag < 22 + t * 26
    },
  }
  fill(c, { has: (x, y) => water.has(x, y + 1) && !water.has(x, y) }, "#e8f4fc")
  fill(c, water, (x, y) =>
    !water.has(x, y - 2)
      ? "#38588e"
      : y % 4 < 1 && (x * 3 + (((y >> 2) * 37) % 61)) % 61 < 14
        ? "#2c4674"
        : "#0d1530",
  )
  // Eleven of them, close together, and one who rows.
  const [bx, by] = [58, 126]
  for (let index = 0; index < 11; index++) {
    const [x, up] = [bx + 5 + index * 3, index % 2]
    c.rect(x, by - 3 - up, 3, 4, index % 2 ? "#1c2446" : "#2a3560")
    c.rect(x, by - 5 - up, 2, 2, "#c09a92")
    c.hline(x, by - 6 - up, 2, "#10162e")
  }
  c.rect(bx, by - 5, 3, 5, "#3f573a")
  c.rect(bx, by - 8, 2, 2, "#e6c4aa")
  c.rect(bx, by - 10, 3, 2, "#d8a234")
  c.line(bx - 5, by - 5, bx + 5, by + 4, "#a8845c")
  c.rect(bx - 2, by, 42, 4, "#4c3220")
  c.hline(bx - 3, by, 44, "#bd8a5a")
  c.hline(bx + 1, by + 4, 36, "#1c1420")
  c.hline(bx + 4, by + 6, 28, "#38588e")
})

/** A kingfisher, drawn by the light of the lamp. */
const bird = layer((c) => {
  const [X, Y] = [138, 41]
  const wing = (root: Point, side: 1 | -1, long: number) => {
    for (let index = 0; index < 8; index++) {
      const t = index / 7
      const turn = -1.12 + t * 1.2
      const from: Point = [root[0] + side * (6 + t * 3), root[1] - 8 + t * 10]
      const reach = long * (1 - t * 0.42)
      const feather = limb(
        from,
        [
          from[0] + side * Math.cos(turn) * reach,
          from[1] + Math.sin(turn) * reach,
        ],
        5,
        3,
      )
      fill(c, maskOf(feather), (x, y) => {
        if (feather(x + side, y) === null) return "#c4ecff"
        const out = Math.hypot(x - from[0], y - from[1]) / reach
        return out > 0.66 ? "#1c5cb4" : out > 0.33 ? "#2f8cdc" : "#58b4f0"
      })
    }
  }
  wing([X - 10, Y - 2], -1, 28)
  wing([X + 2, Y - 4], 1, 28)
  // A short tail, and an orange belly.
  patch(
    c,
    "#1c5cb4",
    [X - 22, Y - 2],
    [X - 42, Y + 8],
    [X - 38, Y + 13],
    [X - 14, Y + 8],
  )
  const body = joined(
    4,
    egg(X - 4, Y, 22, 12, 9, { box: 2.4 }),
    egg(X + 17, Y - 9, 12, 11, 10, { box: 2.6 }),
  )
  fill(c, maskOf(body), (x, y) => {
    if (body(x, y - 1) === null) return "#c4ecff"
    if (y > Y + 1 + (x < X - 8 ? 3 : 0) && x < X + 20)
      return y > Y + 6 ? "#c8602c" : "#f09a4c"
    if (x > X + 6 && (x * 3 + y * 5) % 11 === 0 && y < Y - 10) return "#a8ecff"
    return y < Y - 3 ? "#38a4e8" : "#2478cc"
  })
  // White behind the cheek, and a beak as long as the rest of its head.
  c.rect(X + 7, Y - 6, 5, 4, "#eefaff")
  c.rect(X + 12, Y - 7, 7, 4, "#f09a4c")
  patch(c, "#16285c", [X + 27, Y - 14], [X + 54, Y - 7], [X + 27, Y - 5])
  c.line(X + 27, Y - 14, X + 53, Y - 8, "#8cdcfc")
  c.rect(X + 19, Y - 14, 4, 4, "#080c1c")
  c.rect(X + 19, Y - 14, 2, 2, "#ffffff")
  const random = rng(12)
  for (let i = 0; i < 60; i++) {
    const turn = random() * Math.PI
    const far = 46 + random() * 40
    c.rect(
      X + Math.cos(turn) * far * 1.2,
      Y + 4 - Math.sin(turn) * far * 0.7,
      random() > 0.7 ? 2 : 1,
      1,
      random() > 0.5 ? "#8cdcfc" : "#2f8cdc",
    )
  }
})

const agda = layer((c) => {
  // Bare shoulders, and a bathing suit whatever the weather.
  const body = joined(
    6,
    egg(138, 208, 40, 52, 20),
    limb([116, 168], [102, 172], 12, 12, 8),
    limb([160, 168], [176, 173], 12, 12, 8),
    limb([102, 172], [98, 210], 12, 11, 6),
  )
  const suit: Mask = {
    has: (x, y) => x > 110 && x < 167 && y > 158 - Math.abs(x - 138) * 0.45,
  }
  sculpt(c, body, NIGHT, (x, y) =>
    suit.has(x, y)
      ? suit.has(x, y - 3) && suit.has(x - 3, y) && suit.has(x + 3, y)
        ? BLUE
        : RED
      : PALE,
  )
  sculpt(
    c,
    joined(
      3,
      limb([178, 176], [196, 192], 12, 10, 6),
      limb([197, 190], [190, 104], 10, 6, 6),
    ),
    NIGHT,
    PALE,
  )

  const head = joined(
    3,
    egg(141, 112, 26, 28, 20),
    egg(166, 117, 8, 6, 8, { box: 2.6, z: 14 }),
  )
  sculpt(c, head, NIGHT, PALE)
  c.hline(160, 123, 10, "#4f7fc0")
  // Under the hat, and under the chin.
  for (let x = 116; x < 168; x++)
    c.vline(x, 90, 4, x > 158 ? "#5a92d4" : "#c09a92")

  const hair = joined(
    3,
    egg(119, 106, 9, 19, 12, { z: 12 }),
    egg(116, 120, 6, 9, 9, { z: 12 }),
  )
  sculpt(c, hair, NIGHT, HAIR, (x, y) => ((x + (y >> 2)) % 4 === 0 ? -0.25 : 0))

  // The near eye is about to wink, and both of them smile.
  const eye = (x: number, w: number, lid: number, white: string) => {
    const y = 104
    c.rect(x, y, w, 9, white)
    c.rect(x + w - 5, y, 4, 9, "#15131c")
    c.rect(x + w - 5, y + 5, 4, 3, "#2f5ca8")
    c.rect(x + w - 5, y + lid + 2, 2, 2, "#ffffff")
    c.rect(x - 1, y - 1, w + 1, lid + 1, "#d9b09c")
    c.rect(x, y + lid, w - 1, 2, "#54344a")
    c.rect(x - 2, y + lid + 1, 2, 3, "#54344a")
    c.rect(x + w - 1, y + lid + 1, 2, 2, "#54344a")
    c.rect(x, y + 8, w - 2, 2, "#d9b09c")
  }
  eye(136, 9, 2, P.white)
  eye(154, 8, 0, "#d8f0ff")
  for (const [y, long] of [
    [105, 5],
    [109, 6],
    [113, 5],
  ] as const)
    c.line(132, y, 132 - long, y + (y - 108) / 2, "#b08480")
  // Brows as white as her hair, one of them up.
  c.rect(134, 98, 10, 3, "#a29aa0")
  c.rect(132, 99, 3, 3, "#a29aa0")
  c.rect(154, 97, 9, 3, "#5a7cb0")
  c.rect(162, 98, 3, 3, "#5a7cb0")
  c.rect(133, 118, 9, 6, "#e89a8c")
  c.rect(132, 119, 11, 4, "#e89a8c")
  c.rect(134, 119, 5, 2, "#f2b4a2")
  // A smile that keeps most of it to herself.
  c.rect(144, 126, 2, 3, "#c09a92")
  c.rect(145, 128, 2, 2, "#4a1c30")
  c.rect(147, 130, 13, 2, "#4a1c30")
  c.rect(159, 128, 3, 2, "#4a1c30")
  c.rect(161, 126, 2, 2, "#4a1c30")
  c.rect(149, 132, 9, 2, "#c86464")
  c.hline(150, 137, 9, "#c09a92")

  // The scarf, in rows of one knit and four purl.
  const scarf = joined(
    3,
    egg(139, 146, 32, 9, 12, { z: 16 }),
    egg(126, 178, 9, 34, 9, { box: 6, z: 20 }),
  )
  sculpt(c, scarf, NIGHT, RED, (x, y) => {
    const row = Math.floor(y / 3)
    if (y % 3 === 0) return -0.2
    return row % 5 === 0 ? ((x + y) % 3 === 0 ? 0 : 0.3) : 0
  })
  c.line(112, 152, 164, 153, "#5c1a2a")

  // The hat, which is most of what anyone remembers of her.
  const hat = joined(
    3,
    egg(138, 75, 28, 18, 18, { z: 12 }),
    egg(138, 84, 33, 11, 24, { box: 4, z: 14 }),
  )
  sculpt(c, hat, NIGHT, FUR, (x, y) => {
    const row = Math.floor(y / 5)
    const tuft = (x + row * 5) % 10
    return tuft < 5 && y % 5 < 3 ? 0.22 : y % 5 === 4 ? -0.14 : 0
  })
  for (let x = 106; x < 171; x += 5) {
    c.rect(x + 1, 94, 3, 2, x > 156 ? "#6390cc" : "#9a8672")
    c.hline(x + 1, 96, 2, x > 156 ? "#3a5690" : "#6a5a4a")
  }
  for (let x = 112; x < 165; x += 6)
    c.rect(x, 56 + (Math.abs(x - 138) > 20 ? 2 : 0), 3, 2, "#b8a48c")
  edged(c)

  // The lamp, shaded on all sides but this one.
  const { x, y } = LAMP
  c.rect(x - 5, y - 17, 11, 2, "#8a94ac")
  c.rect(x - 6, y - 16, 2, 6, "#8a94ac")
  c.rect(x + 5, y - 16, 2, 6, "#8a94ac")
  c.rect(x - 9, y - 11, 19, 27, P.outline)
  c.rect(x - 7, y - 13, 15, 3, P.outline)
  c.rect(x - 7, y - 11, 15, 3, "#4c5a88")
  c.hline(x - 6, y - 11, 13, "#8c9cc8")
  c.rect(x - 6, y - 7, 13, 17, "#2f7ce8")
  c.rect(x - 5, y - 6, 11, 15, "#6cbcff")
  c.rect(x - 3, y - 3, 7, 11, "#c8f0ff")
  c.rect(x - 1, y, 3, 6, "#ffffff")
  c.rect(x - 7, y + 11, 15, 3, "#4c5a88")
  c.hline(x - 6, y + 11, 13, "#8c9cc8")
  // Four fingers around the ring of it.
  const fist = new Canvas(c.width, c.height)
  sculpt(fist, egg(x + 1, y - 19, 9, 6, 8, { z: 10 }), NIGHT, PALE)
  for (const at of [-4, 1, 6]) fist.vline(x + at, y - 20, 6, "#3f70b8")
  edged(fist)
  c.blit(fist, 0, 0)
})

// Kallfors, who is Oberst von Kaltfuß

const FIRE: Light = {
  dim: 0.34,
  lamp: { at: [214, 176, 60], power: 1.35, reach: 70 },
  sky: { from: [-0.4, -0.6, 0.8], power: 0.5 },
}
const HOT: Stuff = {
  lamp: ["#c8583c", "#e88050", "#ffb070", "#ffd89c"],
  sky: ["#6a2028", "#98342c", "#c8503a", "#dc6a48"],
}
const SKINNY: Stuff = {
  lamp: ["#d88058", "#f0a870", "#ffcf98", "#ffe8bc"],
  sky: ["#6e3830", "#a8644c", "#d9a582", "#f3cfab"],
}
const OILED: Stuff = {
  lamp: ["#2a1c24", "#5c3a38", "#a86848"],
  sky: ["#15131c", "#1f1f27", "#34343e", "#5a5a68"],
}
const LINEN: Stuff = {
  lamp: ["#e8b888", "#ffe0b0", "#fff4d8"],
  sky: ["#8a7a80", "#c9c3b5", "#e8e1d0", "#f4f1e8"],
}

const wall = layer((c) => {
  const random = rng(31)
  for (let y = -4; y < UNVEILED_H; y += 17) {
    const tone = random() > 0.5 ? "#b06c40" : "#a8643a"
    c.rect(0, y, UNVEILED_W, 17, tone)
    c.rect(0, y, UNVEILED_W, 2, "#c88450")
    c.rect(0, y + 15, UNVEILED_W, 2, "#5e3220")
    for (let i = 0; i < 9; i++)
      c.hline(
        random() * UNVEILED_W - 20,
        y + 4 + Math.floor(random() * 9),
        12 + random() * 40,
        random() > 0.5 ? "#98562f" : "#bc7848",
      )
    const joint = Math.floor(random() * UNVEILED_W)
    c.rect(joint, y + 2, 1, 13, "#5e3220")
    c.rect(joint - 4, y + 7, 2, 2, "#5a4a48")
    c.rect(joint + 4, y + 7, 2, 2, "#5a4a48")
  }
  tint(
    c,
    "#ff8c38",
    (x, y) => 0.8 - Math.hypot(x - 78, (y - 176) * 0.9) / 150,
    4,
  )
  tint(c, "#2a0c1c", (x, y) => Math.hypot(x - 112, y - 130) / 210 - 0.22, 4)
})

/** What the fire makes of him on the wall: a tall cap and a high collar. */
const officer = layer((c) => {
  const X = 156
  const sides = (...half: Point[]): Mask => {
    const corners: Point[] = [
      ...half.map(([x, y]): Point => [X + x, y]),
      ...half.toReversed().map(([x, y]): Point => [X - x, y]),
    ]
    return { has: (x, y) => inPolygon(x + 0.5, y + 0.5, corners) }
  }
  const parts = [
    // The crown, higher in front and wider than the head that it is on.
    sides(
      [0, 27],
      [10, 28],
      [26, 34],
      [40, 40],
      [44, 44],
      [42, 49],
      [31, 58],
      [30, 67],
      [0, 67],
    ),
    // The peak, and what is left of a face.
    sides([0, 66], [33, 66], [35, 71], [26, 76], [0, 79]),
    sides([0, 74], [29, 74], [28, 112], [20, 128], [0, 132]),
    sides([0, 120], [24, 120], [28, 142], [0, 142]),
    // Braid on both shoulders, which stand straight out.
    sides(
      [0, 136],
      [34, 138],
      [66, 142],
      [76, 140],
      [82, 146],
      [81, 156],
      [88, 201],
      [0, 201],
    ),
  ]
  const dark = "#1c0a14e0"
  fill(c, { has: (x, y) => parts.some(({ has }) => has(x, y)) }, dark)
  for (let x = X - 78; x <= X + 78; x += 4)
    if (Math.abs(x - X) > 60) c.rect(x, 156, 2, 4, dark)
  // The light gets in around a badge and along the band.
  for (const [y, half] of [
    [42, 2],
    [43, 4],
    [44, 5],
    [45, 4],
    [46, 2],
  ] as const)
    c.hline(X - half, y, half * 2 + 1, "#e07838")
  c.rect(X - 1, 43, 3, 3, "#1c0a14")
  c.hline(X - 30, 59, 61, "#a04c28")
  c.rect(X - 2, 60, 5, 4, "#e07838")
})

/** Combed flat, with a hairline that has gone back at the sides. */
const COMBED: Height = (x, y) =>
  inPolygon(x + 0.5, y + 0.5, [
    [119, 104],
    [117, 86],
    [122, 76],
    [134, 69],
    [156, 69],
    [168, 74],
    [172, 82],
    [170, 87],
    [160, 80],
    [146, 79],
    [134, 84],
    [130, 92],
    [129, 102],
    [124, 100],
    [122, 106],
  ])
    ? 12 - ((x - 146) / 14) ** 2
    : null

/** He faces the other way from how he is drawn here, and so does the fire. */
const kallfors = layer((c) => {
  const body = joined(
    5,
    egg(144, 214, 52, 56, 20),
    limb([122, 168], [98, 172], 14, 15, 8),
    limb([168, 168], [191, 172], 14, 15, 8),
    limb([96, 172], [92, 210], 15, 13, 6),
    limb([193, 172], [197, 210], 15, 13, 6),
  )
  sculpt(c, body, FIRE, SKINNY)
  c.rect(122, 186, 22, 3, "#c08868")
  c.rect(158, 186, 20, 3, "#e09860")
  c.rect(150, 170, 2, 30, "#c08868")
  c.line(128, 164, 144, 168, "#c08868")
  c.line(172, 163, 158, 168, "#e09860")
  sculpt(c, egg(144, 148, 17, 16, 14, { z: 6 }), FIRE, HOT, (_, y) =>
    y < 146 ? -0.3 : 0,
  )
  c.line(138, 146, 146, 160, "#6a2028")
  c.line(156, 146, 150, 160, "#98342c")

  const head = joined(
    3,
    egg(145, 104, 25, 27, 20),
    egg(148, 126, 23, 20, 20),
    egg(172, 109, 8, 6, 9, { box: 2.4, z: 14 }),
  )
  sculpt(c, head, FIRE, HOT)
  c.hline(166, 115, 10, "#8f2a24")
  c.rect(170, 112, 3, 2, "#5a1820")
  sculpt(c, egg(124, 110, 6, 9, 9, { z: 16 }), FIRE, HOT)
  c.rect(123, 107, 3, 6, "#6a2028")

  // A mouth that has stopped speaking Swedish.
  c.rect(143, 121, 28, 20, P.outline)
  c.rect(141, 123, 32, 16, P.outline)
  c.rect(144, 123, 26, 16, "#6e1f1c")
  c.rect(144, 123, 26, 5, P.white)
  c.rect(146, 128, 22, 1, P.whiteShade)
  c.rect(146, 136, 22, 3, P.white)
  c.rect(149, 132, 15, 4, "#d8685e")
  for (let x = 149; x < 170; x += 5) c.vline(x, 123, 5, "#b0a898")
  for (let x = 151; x < 168; x += 5) c.vline(x, 136, 3, "#b0a898")
  c.line(140, 114, 137, 124, "#6a2028")
  c.line(137, 124, 138, 134, "#6a2028")

  // Eyes with a lot of white in them, under brows that press down.
  for (const [x, w] of [
    [141, 10],
    [159, 9],
  ] as const) {
    c.rect(x - 1, 97, w + 2, 11, "#5a1820")
    c.rect(x, 98, w, 9, P.white)
    c.rect(x + w - 5, 101, 3, 3, P.outline)
    c.hline(x, 109, w, "#98342c")
  }
  patch(
    c,
    P.outline,
    [134, 91],
    [139, 88],
    [156, 95],
    [156, 101],
    [151, 101],
    [136, 96],
  )
  patch(
    c,
    P.outline,
    [158, 96],
    [171, 89],
    [174, 91],
    [172, 95],
    [161, 101],
    [158, 101],
  )
  c.line(138, 90, 150, 95, "#34343e")
  c.rect(156, 89, 1, 5, "#6a2028")
  c.rect(159, 88, 1, 5, "#6a2028")
  c.hline(143, 85, 18, "#98342c")
  c.hline(146, 82, 16, "#98342c")

  // The scar, which no sledge ever gave anyone.
  for (let step = 0; step < 6; step++) {
    const [x, y] = [128 + step * 2, 104 + step * 4]
    c.rect(x - 1, y, 5, 4, "#8f2a24")
    c.rect(x, y, 3, 4, "#fff0e0")
  }

  // Hair that has been in order for eight years, up to now.
  sculpt(c, COMBED, FIRE, OILED, (x, y) => {
    const shine = y > 72 && y < 76 && x > 134 && x < 158
    return shine ? 0.5 : (x + y * 2) % 9 === 0 ? 0.12 : -0.12
  })
  for (const lock of [
    [
      [150, 78],
      [156, 82],
      [155, 90],
    ],
    [
      [142, 78],
      [145, 83],
      [143, 88],
    ],
    [
      [134, 71],
      [128, 64],
      [121, 63],
    ],
    [
      [146, 70],
      [147, 62],
      [153, 57],
    ],
    [
      [160, 71],
      [167, 66],
      [173, 67],
    ],
  ] as Point[][])
    stroke(c, lock, "#1f1f27", (at) => 3.4 - at * 2.2)

  // The towel over his shoulder, where the other coat had its braid.
  const towel = egg(106, 178, 19, 25, 12, { box: 5, z: 22 })
  sculpt(
    c,
    towel,
    FIRE,
    (_, y) => (y > 184 && y < 190 ? { lamp: BLUE.sky, sky: BLUE.sky } : LINEN),
    (x) => (x % 9 === 0 ? -0.25 : 0),
  )
  edged(c)
  for (const [x, y] of [
    [133, 128],
    [166, 84],
    [138, 154],
    [128, 172],
    [166, 170],
    [152, 180],
    [112, 98],
    [182, 122],
    [186, 92],
    [108, 74],
  ] as const)
    drop(c, x, y)
}).mirrored()

export const unveiled = {
  "agda-back": bay,
  "agda-behind": bird,
  "agda-front": agda,
  "kallfors-back": wall,
  "kallfors-behind": officer,
  "kallfors-front": kallfors,
}
