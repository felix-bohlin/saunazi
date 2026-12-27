import { typed } from "../../src/type.ts"
import { Canvas } from "./canvas.ts"
import { map } from "./map.ts"
import { mix, P, SKIES, SKIN } from "./palette.ts"

/**
 * What the keeper sees up close: the picture on a card, without what is
 * written there. `src/art.ts` writes that on top, since it depends on the
 * language and on what the keeper is called.
 */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/** From 0 to 1, in a pattern that makes few colors look like more. */
const grain = (x: number, y: number) =>
  ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + 0.5) / 16

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

const picture = (w: number, h: number, draw: (c: Canvas) => void) => {
  const c = new Canvas(w, h)
  draw(c)
  return c
}

const colorAt = (c: Canvas, x: number, y: number) => {
  const i = (y * c.width + x) * 4
  return `#${[0, 1, 2]
    .map((part) => (c.data[i + part] ?? 0).toString(16).padStart(2, "0"))
    .join("")}`
}

/** Paints over what is there with a color, as much as `amount` says. */
const tint = (
  c: Canvas,
  color: string,
  amount: (x: number, y: number) => number,
  steps = 5,
) => {
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const wanted = Math.min(1, Math.max(0, amount(x, y))) * steps
      const part = Math.floor(wanted + grain(x, y) * 0.999) / steps
      if (part > 0) c.set(x, y, mix(colorAt(c, x, y), color, Math.min(1, part)))
    }
}

type Mask = { has: (x: number, y: number) => boolean }

const inEllipse = (
  x: number,
  y: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1

const inPolygon = (
  x: number,
  y: number,
  corners: readonly (readonly [number, number])[],
) => {
  let inside = false
  corners.forEach(([ax, ay], index) => {
    const [bx, by] = corners.at(index - 1) ?? [ax, ay]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside
  })
  return inside
}

/** Fills whatever a mask covers. The color can depend on where it is. */
const fill = (
  c: Canvas,
  { has }: Mask,
  color: string | ((x: number, y: number) => string | null),
) => {
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (has(x, y))
        c.set(x, y, typeof color === "string" ? color : color(x, y))
}

/** A shadow that a mask throws, down and to the right. */
const shadow = (c: Canvas, { has }: Mask, dx: number, dy: number) =>
  fill(c, { has: (x, y) => has(x - dx, y - dy) && !has(x, y) }, "#0a081080")

type Wood = { base: string; dark: string; gap: string; light: string }

const DECK: Wood = {
  base: "#80573a",
  dark: "#694530",
  gap: "#2a1a14",
  light: "#96694a",
}
const TABLE: Wood = {
  base: "#6a4229",
  dark: "#583522",
  gap: "#2c1912",
  light: "#7d5133",
}

/** Boards that lie across the picture, each with a grain of its own. */
const boards = (
  c: Canvas,
  { base, dark, gap, light }: Wood,
  tall: number,
  seed: number,
  left = 0,
  top = 0,
) => {
  const random = rng(seed)
  for (let y = top; y < c.height; y += tall) {
    const tone = mix(base, random() > 0.5 ? light : dark, random() * 0.5)
    c.rect(left, y, c.width - left, tall, tone)
    for (let vein = 0; vein < tall * 1.5; vein++) {
      const from = left + random() * (c.width - left) - 20
      const at = y + 2 + Math.floor(random() * (tall - 3))
      const long = 14 + random() * 60
      const color = mix(tone, random() > 0.4 ? dark : light, 0.75)
      const drift = random() * 6
      for (let x = Math.max(left, from); x < from + long; x++)
        if (at + Math.round(Math.sin(x / 19 + drift) * 0.7) < y + tall)
          c.set(x, at + Math.round(Math.sin(x / 19 + drift) * 0.7), color)
    }
    if (random() > 0.35) {
      const x = left + 12 + Math.floor(random() * (c.width - left - 24))
      const at = y + Math.floor(tall / 2)
      c.ellipse(x, at, 4, 2, dark)
      c.ellipse(x, at, 2, 1, gap)
      c.hline(x - 1, at - 2, 3, light)
    }
    c.hline(left, y, c.width - left, gap)
    c.hline(left, y + 1, c.width - left, mix(tone, light, 0.8))
    c.hline(left, y + tall - 1, c.width - left, mix(tone, gap, 0.45))
    // A joint, with the nails that hold it.
    const joint = left + 20 + Math.floor(random() * (c.width - left - 40))
    c.vline(joint, y + 1, tall - 1, mix(gap, dark, 0.3))
    for (const x of [joint - 4, joint + 4])
      for (const at of [y + 4, y + tall - 5]) {
        c.set(x, at, "#2c2a30")
        c.set(x, at - 1, "#a09aa0")
      }
  }
}

const FROST = {
  deep: "#7fa9c4",
  edge: "#a8cade",
  glint: "#ffffff",
  main: "#d6e8f2",
  shade: "#241a20",
}

/** Something that has frozen onto the deck, thick and white in the middle. */
const frozen = (c: Canvas, { has }: Mask, random: () => number) => {
  fill(c, { has: (x, y) => has(x, y - 1) && !has(x, y) }, `${FROST.shade}c0`)
  // Crystals that have grown out over the edge.
  fill(
    c,
    {
      has: (x, y) =>
        !has(x, y) &&
        (has(x - 1, y) || has(x + 1, y) || has(x, y + 1)) &&
        random() > 0.9,
    },
    FROST.deep,
  )
  fill(c, { has }, (x, y) => {
    const lit = !has(x, y - 1) || !has(x - 1, y)
    const low = !has(x, y + 1) || !has(x + 1, y)
    const roll = random()
    if (lit) return FROST.glint
    if (low) return roll > 0.3 ? FROST.edge : FROST.deep
    if (roll > 0.94) return FROST.glint
    return roll < 0.1 ? FROST.edge : FROST.main
  })
}

const sparkle = (c: Canvas, x: number, y: number, size = 2) => {
  for (let at = 1; at <= size; at++) {
    const color = at === size ? "#ffffff70" : "#ffffffc0"
    for (const [dx, dy] of [
      [at, 0],
      [-at, 0],
      [0, at],
      [0, -at],
    ] as const)
      c.set(x + dx, y + dy, color)
  }
  c.set(x, y, "#ffffff")
}

/** A left foot on its way to the left. Each number is a toe. */
const FOOT = [
  "..1111............................",
  ".111111......#####................",
  ".111111....#########..............",
  "..1111....############............",
  ".........##############.....####..",
  ".222.....###############..########",
  ".222.....#########################",
  "..........########################",
  "..333.....########################",
  "..333......######################.",
  "............#####################.",
  "....444......###########....####..",
  "....444........#######............",
  "........55........................",
  "........55........................",
]

/** Tommy's left foot. The gap is where he lost a toe to a skate. */
const LOST = "3"

/** A bare foot, with its top left at a point. A right one is turned over. */
const bareFoot = (
  left: number,
  top: number,
  foot: "left" | "right",
  lost: string | null = LOST,
): Mask => ({
  has: (x, y) => {
    const row = foot === "left" ? y - top : FOOT.length - 1 - (y - top)
    const dot = FOOT[row]?.[x - left] ?? "."
    return dot !== "." && !(foot === "left" && dot === lost)
  },
})

/** The two parts of a wooden sole. It points to the left, or to the right. */
const clogPrint = (
  cx: number,
  cy: number,
  way: 1 | -1,
  inner: 1 | -1,
): Mask => ({
  has: (px, py) => {
    const x = (px - cx) * way
    const y = (py - cy) * inner
    if ((x === 10 || x === 14) && Math.abs(y) === 3) return false
    const front =
      x >= -18 &&
      x <= 4 &&
      Math.abs(y + (x < -9 ? 0.5 : 0)) <=
        (x < -9 ? 7 * Math.sqrt(1 - ((x + 9) / 9.4) ** 2) : 7 - (x + 9) * 0.13)
    const heel = x >= 8 && x <= 17 && Math.abs(y) <= (x > 15 ? 4 : 5.4)
    return front || heel
  },
})

/** The deck from above, where two went to the ladder and one came back. */
const prints = picture(176, 124, (c) => {
  const EDGE = 40
  boards(c, DECK, 20, 12)
  const random = rng(77)
  // What the scraper did not get, in the grain and along the gaps.
  for (let i = 0; i < 620; i++) {
    const x = Math.floor(random() * 176)
    const row = Math.floor(random() * 6) * 20
    const y = random() > 0.45 ? row + 1 + random() * 2 : random() * 124
    c.hline(x, Math.floor(y), 1 + Math.floor(random() * 3), "#cfe2ee66")
  }
  // Out over the edge there is black water, with new ice on it.
  c.rect(0, 0, EDGE, 124, "#0d1530")
  c.gradient(0, 0, EDGE - 3, 124, ["#16244a", "#0f1a3a", "#0b1128"])
  for (const [x, y, w, h] of [
    [-2, 4, 17, 13],
    [18, 12, 14, 11],
    [2, 46, 12, 14],
    [20, 50, 13, 10],
    [-3, 84, 15, 12],
    [17, 82, 16, 9],
  ] as const) {
    const plate: Mask = {
      has: (px, py) =>
        inPolygon(px, py, [
          [x + 2, y],
          [x + w - 3, y + 1],
          [x + w, y + h * 0.4],
          [x + w - 4, y + h],
          [x + 3, y + h - 1],
          [x, y + h * 0.6],
        ]),
    }
    fill(c, { has: (px, py) => plate.has(px, py - 2) }, "#3b638a")
    fill(c, plate, (px, py) =>
      !plate.has(px, py - 1)
        ? "#f2fbff"
        : grain(px, py) > 0.7
          ? "#a3c8dc"
          : "#8bb3cd",
    )
  }
  c.rect(EDGE - 3, 0, 3, 124, "#3a2419")
  c.vline(EDGE - 3, 0, 124, "#1a100e")
  c.vline(EDGE, 0, 124, "#b98a62")
  for (let y = 0; y < 124; y++)
    if (random() > 0.35) c.hline(EDGE, y, 1 + random() * 4, "#e4f1f8")
  // The ladder comes up over the edge, and is bolted to the deck.
  for (const x of [5, 17, 29]) {
    c.rect(x, 34, 4, 36, "#6d7686")
    c.vline(x, 34, 36, "#d5dde6")
    c.vline(x + 3, 34, 36, "#39404f")
  }
  for (const y of [30, 68]) {
    fill(
      c,
      { has: (x, py) => x < 51 && x > 0 && py >= y + 5 && py < y + 8 },
      "#0a081070",
    )
    c.rect(0, y, 48, 5, "#8d97a6")
    c.hline(0, y, 48, "#c9d2da")
    c.hline(0, y + 1, 48, "#f2f7fa")
    c.hline(0, y + 4, 48, "#434b5b")
    c.rect(45, y - 2, 6, 9, "#6d7686")
    c.hline(45, y - 2, 6, "#dde5ec")
    c.vline(50, y - 1, 8, "#39404f")
    c.set(47, y, "#2a303c")
    c.set(47, y + 4, "#2a303c")
    for (let x = 2; x < 44; x++) if (random() > 0.5) c.set(x, y, "#ffffff")
  }
  tint(
    c,
    "#ffb45a",
    (x, y) => 0.36 - Math.hypot(x - 104, (y - 60) * 1.25) / 240,
  )
  for (const [index, x] of [54, 83, 112, 141].entries())
    frozen(
      c,
      index % 2 ? bareFoot(x, 3, "right") : bareFoot(x, 21, "left"),
      random,
    )
  for (const [index, x] of [75, 104, 133, 162].entries())
    frozen(c, clogPrint(x, index % 2 ? 48 : 65, 1, index % 2 ? 1 : -1), random)
  for (const [index, x] of [68, 97, 126, 155].entries())
    frozen(
      c,
      clogPrint(x, index % 2 ? 88 : 106, -1, index % 2 ? 1 : -1),
      random,
    )
  // The lantern does not reach far.
  tint(
    c,
    "#080c1e",
    (x, y) => Math.hypot(x - 104, (y - 60) * 1.25) / 145 - 0.4,
    8,
  )
  for (const [x, y] of [
    [72, 27],
    [102, 8],
    [101, 66],
    [158, 45],
    [133, 86],
    [60, 104],
    [47, 31],
  ] as const)
    sparkle(c, x, y, x % 2 ? 2 : 3)
})

/** Each finger of the keeper's left hand: from where to where, and how thick. */
const FINGERS = [
  [[116, 50], [70, 43], 5],
  [[116, 58], [62, 55], 5.5],
  [[116, 67], [65, 68], 5.5],
  [[116, 76], [74, 80], 4.5],
  [[134, 48], [98, 25], 6],
] as const

/** Small bare prints with every toe, and the keeper's hand held next to them. */
const smallPrints = picture(176, 124, (c) => {
  boards(c, DECK, 20, 31)
  const random = rng(12)
  for (let i = 0; i < 420; i++) {
    const row = Math.floor(random() * 6) * 20
    const y = random() > 0.45 ? row + 1 + random() * 2 : random() * 124
    c.hline(
      Math.floor(random() * 176),
      Math.floor(y),
      1 + Math.floor(random() * 3),
      "#cfe2ee66",
    )
  }
  tint(c, "#ffb45a", (x, y) => 0.34 - Math.hypot(x - 84, y - 56) / 260)
  frozen(c, bareFoot(18, 14, "right", null), random)
  frozen(c, bareFoot(66, 99, "left", null), random)
  frozen(c, bareFoot(14, 58, "left", null), random)
  const [skin, dim] = SKIN.medium
  const finger = (index: number): Mask => {
    const [[ax, ay], [bx, by], thick] = FINGERS[index]!
    return {
      has: (x, y) => {
        const along =
          ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) /
          ((bx - ax) ** 2 + (by - ay) ** 2)
        const at = Math.min(1, Math.max(0, along))
        return (
          Math.hypot(x - ax - at * (bx - ax), y - ay - at * (by - ay)) <= thick
        )
      },
    }
  }
  const fingers = FINGERS.map((_, index) => finger(index))
  const palm: Mask = {
    has: (x, y) =>
      inEllipse(x, y, 124, 63, 21, 20) ||
      (x >= 124 && x < 156 && y >= 50 && y < 76),
  }
  const hand: Mask = {
    has: (x, y) => palm.has(x, y) || fingers.some((each) => each.has(x, y)),
  }
  const sleeve: Mask = {
    has: (x, y) =>
      x >= 150 && y >= 44 - (x - 150) * 0.2 && y < 82 + (x - 150) * 0.2,
  }
  shadow(c, hand, 2, 4)
  shadow(c, sleeve, 0, 4)
  const line = mix(dim, "#2a1210", 0.55)
  fill(c, hand, (x, y) => {
    if (!hand.has(x, y + 1) || !hand.has(x - 1, y)) return line
    // Where two fingers meet, and on the shaded side of each.
    if (
      x < 112 &&
      fingers.some((each) => each.has(x, y) && !each.has(x, y + 1))
    )
      return line
    if (!hand.has(x, y - 1)) return mix(skin, "#ffffff", 0.3)
    return !hand.has(x, y + 3) || y > 74 ? dim : skin
  })
  // Nails and knuckles.
  for (const [[ax, ay], [bx, by]] of FINGERS) {
    const long = Math.hypot(bx - ax, by - ay)
    const x = Math.round(bx + ((ax - bx) / long) * 1)
    const y = Math.round(by + ((ay - by) / long) * 1)
    c.rect(x - 2, y - 2, 5, 4, mix(skin, "#ffffff", 0.45))
    c.vline(x + 3, y - 2, 4, dim)
    const middle = Math.round((ax + bx) / 2)
    c.vline(middle, Math.round((ay + by) / 2) - 2, 4, dim)
  }
  fill(c, sleeve, (x, y) => {
    if (!sleeve.has(x, y - 1)) return "#8b93a6"
    if (!sleeve.has(x, y + 1) || x === 150) return "#2b3040"
    return x < 156 ? "#6b7388" : grain(x, y) > 0.8 ? "#4a5164" : "#555d72"
  })
  tint(
    c,
    "#080c1e",
    (x, y) => Math.hypot(x - 84, (y - 58) * 1.2) / 150 - 0.42,
    8,
  )
  for (const [x, y] of [
    [26, 16],
    [46, 62],
    [94, 103],
  ] as const)
    sparkle(c, x, y, 3)
})

const KRAFT = {
  base: "#c99f69",
  dark: "#a67c4a",
  deep: "#7d5a34",
  light: "#dfbd88",
}

/** Paper that has been folded and held, with a fold for every line. */
const creased = (
  c: Canvas,
  mask: Mask,
  folds: readonly (readonly [number, number, number, number])[],
  light: string,
  dark: string,
) => {
  for (const [ax, ay, bx, by] of folds) {
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay))
    const steep = Math.abs(by - ay) > Math.abs(bx - ax)
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(ax + ((bx - ax) * i) / steps)
      const y = Math.round(ay + ((by - ay) * i) / steps)
      const [nx, ny] = steep ? [1, 0] : [0, 1]
      if (!mask.has(x, y) || !mask.has(x + nx, y + ny)) continue
      if (grain(x, y) > 0.12) c.set(x, y, dark)
      if (grain(y, x) > 0.2) c.set(x + nx, y + ny, light)
      if (grain(x, y) > 0.6 && mask.has(x - nx, y - ny))
        c.set(x - nx, y - ny, mix(dark, colorAt(c, x - nx, y - ny), 0.6))
    }
  }
}

/** A cinnamon bun that sticks up out of its paper. */
const bun = picture(176, 118, (c) => {
  boards(c, TABLE, 24, 5)
  tint(c, "#ffb45a", (x, y) => 0.3 - Math.hypot(x - 80, y - 40) / 300)
  const random = rng(31)
  const back: Mask = {
    has: (x, y) =>
      inPolygon(x, y, [
        [22, 58],
        [17, 33],
        [34, 25],
        [46, 14],
        [66, 18],
        [90, 9],
        [112, 17],
        [131, 13],
        [142, 26],
        [160, 34],
        [155, 58],
      ]),
  }
  shadow(c, back, 4, 5)
  fill(c, back, (x, y) =>
    !back.has(x, y - 1)
      ? KRAFT.light
      : (x * 7 + y * 3) % 31 < 9
        ? "#9a7143"
        : "#8b643a",
  )
  creased(
    c,
    back,
    [
      [46, 14, 58, 50],
      [112, 17, 104, 50],
      [142, 26, 126, 56],
      [34, 25, 46, 56],
    ],
    "#ab8150",
    "#6b4a2a",
  )
  const [CX, CY, RX, RY] = [88, 47, 48, 31]
  const dough: Mask = {
    has: (x, y) => {
      const turn = Math.atan2((y - CY) / RY, (x - CX) / RX)
      const bulge = 1 + Math.sin(turn * 5 + 0.6) * 0.022
      return Math.hypot((x - CX) / RX, (y - CY) / RY) <= bulge
    },
  }
  fill(c, dough, (x, y) => {
    const dx = (x - CX) / RX
    const dy = (y - CY + 7) / (RY - 5)
    const away = Math.hypot(dx, dy)
    const turn = Math.atan2(dy, dx) / (Math.PI * 2)
    // One long strip, rolled up from the middle with cinnamon inside.
    const roll = (((away * 3.1 - turn) % 1) + 1) % 1
    if (!dough.has(x, y - 1) || !dough.has(x - 1, y)) return "#7a3f18"
    if (roll < 0.14) return "#4a2110"
    if (roll < 0.24) return "#7a3f18"
    const glow =
      (roll > 0.42 && roll < 0.68 ? 0.32 : roll > 0.86 ? -0.22 : 0) +
      0.62 -
      dy * 0.42 -
      dx * 0.22 +
      (grain(x, y) - 0.5) * 0.28
    return (
      ["#9a5420", "#b86a2a", "#d08a40", "#e4a859", "#f4c67c", "#ffe0a4"][
        Math.min(5, Math.max(0, Math.floor(glow * 5)))
      ] ?? "#d08a40"
    )
  })
  for (let i = 0; i < 74; i++) {
    const turn = random() * Math.PI * 2
    const away = Math.sqrt(random()) * 0.86
    const x = Math.round(CX + Math.cos(turn) * RX * away)
    const y = Math.round(CY - 5 + Math.sin(turn) * (RY - 5) * away)
    c.set(x + 1, y + 2, "#6a3414")
    c.set(x, y + 2, "#6a3414")
    c.rect(x, y, 2, 2, "#fffaf0")
    c.set(x + 1, y + 1, "#d8cdbc")
  }
  const front: Mask = {
    has: (x, y) =>
      inPolygon(x, y, [
        [16, 44],
        [30, 49],
        [48, 45],
        [70, 51],
        [92, 47],
        [116, 52],
        [138, 46],
        [161, 45],
        [165, 74],
        [162, 109],
        [148, 112],
        [28, 112],
        [13, 107],
        [11, 76],
      ]),
  }
  // The edge of the paper throws its shadow up on the bun.
  fill(
    c,
    { has: (x, y) => front.has(x, y + 2) && !front.has(x, y) },
    "#3a1c1080",
  )
  shadow(c, front, 4, 4)
  fill(c, front, (x, y) => {
    if (!front.has(x, y - 1)) return "#f6dcae"
    if (!front.has(x, y - 2)) return KRAFT.light
    if (!front.has(x, y + 1) || !front.has(x + 1, y)) return KRAFT.deep
    const wave =
      Math.sin(x / 17 + y / 23) + Math.sin(x / 31 - y / 13) * 0.8 + grain(x, y)
    return wave > 1.35 ? KRAFT.light : wave < -0.75 ? KRAFT.dark : KRAFT.base
  })
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(random() * 176)
    const y = Math.floor(40 + random() * 78)
    if (front.has(x, y) && front.has(x + 2, y))
      c.hline(x, y, 1 + random() * 2, random() > 0.5 ? "#b98e5a" : "#d8b27c")
  }
  creased(
    c,
    front,
    [
      [16, 44, 32, 78],
      [32, 78, 13, 107],
      [161, 45, 147, 76],
      [147, 76, 162, 109],
      [32, 78, 30, 112],
      [147, 76, 146, 112],
    ],
    "#ecce9c",
    "#946c3e",
  )
  // Butter that has come through.
  for (const [x, y, rx, ry] of [
    [64, 100, 13, 6],
    [122, 96, 9, 5],
    [40, 62, 6, 4],
  ] as const)
    fill(
      c,
      { has: (px, py) => front.has(px, py) && inEllipse(px, py, x, y, rx, ry) },
      (px, py) => (grain(px, py) > 0.35 ? "#a8763a55" : "#a8763a30"),
    )
  // The stamp: a pretzel in a ring, a little short of ink.
  const stamp = (x: number, y: number) => {
    if (random() > 0.13) c.set(x, y, random() > 0.25 ? "#a83226" : "#bf5a40")
  }
  for (let y = -12; y <= 12; y++)
    for (let x = -12; x <= 12; x++) {
      const away = Math.hypot(x, y)
      if ((away > 10.6 && away < 12.2) || (away > 8.5 && away < 9.4))
        stamp(134 + x, 68 + y)
    }
  ;[
    ".###...###.",
    "#...#.#...#",
    "#....#....#",
    "#...#.#...#",
    ".#.#...#.#.",
    "..##...##..",
    ".#..###..#.",
  ].forEach((row, y) =>
    [...row].forEach((dot, x) => {
      if (dot === "#") stamp(129 + x, 65 + y)
    }),
  )
})

const PAPER = {
  base: "#f3e9d0",
  dark: "#d9caa6",
  light: "#fdf7e6",
  warm: "#eadcba",
}

/** Good paper that has gone a little yellow towards its edges. */
const sheet = (c: Canvas, mask: Mask, seed: number) => {
  const random = rng(seed)
  const near = (x: number, y: number, by: number) =>
    !mask.has(x - by, y) ||
    !mask.has(x + by, y) ||
    !mask.has(x, y - by) ||
    !mask.has(x, y + by)
  fill(c, mask, (x, y) => {
    if (!mask.has(x, y - 1) || !mask.has(x - 1, y)) return "#fffdf4"
    if (!mask.has(x, y + 1) || !mask.has(x + 1, y)) return "#b8a67e"
    if (near(x, y, 3)) return grain(x, y) > 0.4 ? PAPER.dark : PAPER.warm
    if (near(x, y, 7)) return grain(x, y) > 0.55 ? PAPER.warm : PAPER.base
    return PAPER.base
  })
  for (let i = 0; i < (c.width * c.height) / 90; i++) {
    const x = Math.floor(random() * c.width)
    const y = Math.floor(random() * c.height)
    if (mask.has(x - 2, y) && mask.has(x + 3, y))
      c.hline(x, y, 1 + random() * 2, random() > 0.5 ? PAPER.warm : PAPER.light)
  }
}

const INK = { deep: "#2b2a4c", trace: "#8a86a6" }

/** A little ladle, drawn with the pen that wrote the poem. */
const doodle = (c: Canvas, x: number, y: number) =>
  c.map(
    x,
    y,
    [
      "...........oo",
      ".........##o.",
      ".......##o...",
      ".....##o.....",
      "######.......",
      "#oooo#.......",
      "#....#.......",
      ".#..#........",
      "..##.........",
    ],
    { "#": INK.deep, o: INK.trace },
  )

/** What Tommy wrote, as it lay folded in a towel. */
const poem = picture(232, 206, (c) => {
  const random = rng(9)
  // Terry cloth: loops in rows, and the stripe along its edge.
  for (let y = 0; y < 206; y++)
    for (let x = 0; x < 232; x++) {
      const loop = (x + (Math.floor(y / 3) % 2) * 2) % 4
      const stripe = x > 218 && x < 228 && x !== 220 && x !== 226
      const [lit, mid, low] = stripe
        ? ["#6f97cf", "#4a76b8", "#355a94"]
        : ["#fbf8f0", "#dcd6ca", "#b9b2a6"]
      c.set(x, y, loop === 0 ? low : y % 3 === 0 ? lit : mid)
    }
  tint(c, "#3a2c3a", (x, y) => 0.12 + Math.hypot(x - 80, y - 60) / 520)
  const page: Mask = {
    has: (x, y) =>
      inPolygon(x, y, [
        [9, 8],
        [120, 6],
        [214, 9],
        [215, 100],
        [213, 184],
        [200, 199],
        [110, 197],
        [10, 199],
        [8, 110],
      ]),
  }
  shadow(c, page, 3, 4)
  sheet(c, page, 41)
  // It has been folded twice one way and once the other, and carried about.
  tint(c, "#c9b68c", (x, y) =>
    page.has(x, y)
      ? Math.max(
          0,
          0.34 - Math.abs(y - 66) / 26,
          y > 134 ? 0.3 - (y - 134) / 40 : 0,
          x > 111 ? 0.2 - (x - 111) / 60 : 0,
        )
      : 0,
  )
  creased(
    c,
    page,
    [
      [9, 71, 215, 70],
      [9, 134, 215, 135],
      [111, 6, 110, 198],
    ],
    "#fffdf2",
    "#cdbb92",
  )
  // The corner has been turned.
  fill(
    c,
    {
      has: (x, y) =>
        x <= 213 &&
        y <= 199 &&
        x >= 200 &&
        y >= 184 &&
        x + y <= 398 &&
        x + y > 384 + 0 &&
        page.has(x, y),
    },
    (x, y) => (x + y > 395 ? "#a8946a" : "#e2d3ae"),
  )
  // Where a wet glass, or a wet hand, has been.
  for (let y = -24; y <= 24; y++)
    for (let x = -24; x <= 24; x++) {
      const away = Math.hypot(x, y * 1.04)
      if (away > 19.5 && away < 21.6 && random() > 0.2)
        c.set(181 + x, 38 + y, "#c0a87855")
      else if (away <= 19.5 && grain(x + 32, y + 32) > 0.78)
        c.set(181 + x, 38 + y, "#c0a87830")
    }
  // Three ladles, for whoever had not understood.
  for (const x of [146, 162, 178]) doodle(c, x, 179)
})

/** A page of the society's book, before anything is written in it. */
const ledger = picture(232, 164, (c) => {
  boards(c, TABLE, 27, 8)
  const cover: Mask = { has: (x, y) => x >= 0 && x < 229 && y >= 2 && y < 162 }
  shadow(c, cover, 2, 2)
  fill(c, cover, (x, y) =>
    y === 2 ? "#5b77b0" : grain(x, y) > 0.8 ? "#3a4f80" : "#2b3d66",
  )
  // The other pages, under this one.
  for (let at = 0; at < 4; at++)
    c.rect(0, 5 + at, 226 - at, 154 - at, at % 2 ? "#b8a77f" : "#efe3c4")
  const page: Mask = { has: (x, y) => x < 222 && y >= 5 && y < 155 }
  sheet(c, { has: (x, y) => x < 0 || page.has(x, y) }, 18)
  // It bends down towards the back of the book.
  tint(c, "#8a7448", (x, y) => (page.has(x, y) ? 0.62 - x / 22 : 0), 6)
  c.rect(12, 9, 206, 14, "#2b3d66")
  c.hline(12, 9, 206, "#4a6096")
  c.hline(12, 22, 206, "#1d2948")
  c.hline(12, 24, 206, "#2b3d66")
  for (const y of [55, 72, 89, 106, 123, 140])
    for (let x = 12; x < 218; x++)
      c.set(x, y, grain(x, y) > 0.15 ? "#a9bccb" : "#c9d2d0")
  for (const x of [48, 50])
    for (let y = 25; y < 155; y++)
      c.set(x, y, grain(x, y) > 0.1 ? "#d08a7c" : "#e4b8a4")
  // Blots everywhere but on the last line, which is what gives him away.
  for (const [x, y, r] of [
    [205, 34, 2],
    [196, 67, 1],
    [41, 83, 1],
    [174, 100, 2],
    [140, 117, 1],
  ] as const) {
    c.ellipse(x, y, r + 1, r, "#6a6474")
    c.ellipse(x, y, r, r, "#2a2338")
    c.set(x + r + 3, y + 1, "#2a2338")
    c.set(x - r - 2, y - 2, "#6a6474")
    if (r > 1) c.set(x + r + 1, y - 3, "#2a2338")
  }
  // The thread that marks the page.
  c.rect(100, 155, 3, 9, "#a8332a")
  c.vline(100, 155, 9, "#d0584a")
})

/** Two pieces of paper side by side, to compare what is written on them. */
const hands = picture(232, 126, (c) => {
  boards(c, TABLE, 26, 21)
  const random = rng(4)
  const torn = Array.from({ length: 130 }, () => Math.floor(random() * 3))
  const wrap: Mask = {
    has: (x, y) =>
      x >= 6 + (torn[y] ?? 0) &&
      x < 112 - (torn[y + 7] ?? 0) &&
      y >= 6 + (torn[x >> 1] ?? 0) &&
      y < 101 - (torn[(x >> 1) + 40] ?? 0),
  }
  shadow(c, wrap, 3, 3)
  fill(c, wrap, (x, y) => {
    if (!wrap.has(x, y - 1) || !wrap.has(x - 1, y)) return "#f0d3a2"
    if (!wrap.has(x, y + 1) || !wrap.has(x + 1, y)) return KRAFT.deep
    const wave =
      Math.sin(x / 13 + y / 19) + Math.sin(x / 29 - y / 9) + grain(x, y)
    return wave > 1.9 ? KRAFT.light : wave < -1.5 ? KRAFT.dark : KRAFT.base
  })
  creased(
    c,
    wrap,
    [
      [6, 82, 44, 100],
      [90, 6, 112, 30],
    ],
    "#ecce9c",
    "#946c3e",
  )
  const letter: Mask = {
    has: (x, y) =>
      inPolygon(x, y, [
        [119, 7],
        [226, 5],
        [227, 100],
        [120, 102],
      ]),
  }
  shadow(c, letter, 3, 3)
  sheet(c, letter, 23)
  creased(c, letter, [[119, 84, 227, 82]], "#fffdf2", "#cdbb92")
  // A strip of paper below, for what they have in common.
  const strip: Mask = {
    has: (x, y) => x >= 26 && x < 206 && y >= 107 && y < 122,
  }
  shadow(c, strip, 2, 2)
  fill(c, strip, (x, y) =>
    y === 107 ? "#fffdf4" : y === 121 || x === 205 ? "#b8a67e" : PAPER.light,
  )
})

const YARN = {
  dark: "#5a4a6c",
  deep: "#3f3350",
  light: "#a08cb2",
  main: "#84719a",
}

/** How wide each letter of the scarf is, and where the first one starts. */
const PANEL = { gap: 4, left: 11, step: 25, top: 9, width: 22 }

/** Agda's scarf, stretched out over the bench to be read. */
const scarf = picture(176, 106, (c) => {
  boards(c, TABLE, 27, 3)
  tint(c, "#ffb45a", (x, y) => 0.24 - Math.hypot(x - 88, y - 40) / 420)
  const cloth: Mask = {
    has: (x, y) => x >= 5 && x < 171 && y >= 4 && y < 66,
  }
  shadow(c, cloth, 0, 3)
  // The fringe at both ends.
  for (let y = 6; y < 66; y += 4) {
    const long = 3 + ((y * 7) % 3)
    c.hline(5 - long, y, long, YARN.main)
    c.hline(5 - long, y + 1, long, YARN.deep)
    c.hline(171, y, long, YARN.light)
    c.hline(171, y + 1, long, YARN.deep)
  }
  // Every stitch is a V, with a light leg and one in its shadow.
  fill(c, cloth, (x, y) => {
    if (y === 4) return YARN.light
    if (y >= 64) return YARN.deep
    const across = (x - 5) % 6
    const down = (y + Math.floor(Math.abs(across - 2.5))) % 4
    if (down === 0) return YARN.dark
    return across < 3 ? (down === 1 ? "#b09cc0" : YARN.light) : YARN.main
  })
  // A furrow between the letters, and a wider one after the number.
  for (let index = 0; index <= 6; index++) {
    const x = PANEL.left + index * PANEL.step + (index >= 2 ? PANEL.gap : 0) - 3
    const wide = index === 2 ? 7 : 3
    c.rect(x - (index === 2 ? 4 : 0), 5, wide, 59, YARN.dark)
    c.vline(x + 1, 5, 59, YARN.deep)
    if (index === 2) c.vline(x - 3, 5, 59, YARN.deep)
    for (let y = 5; y < 64; y += 3) c.set(x + 2, y, YARN.main)
  }
  // Slips of paper that Pertti can write the letters on.
  for (let index = 0; index < 6; index++) {
    const x = PANEL.left + index * PANEL.step + (index >= 2 ? PANEL.gap : 0)
    c.rect(x + 3, 72, 18, 17, "#0a081080")
    c.rect(x + 2, 70, 18, 17, PAPER.base)
    c.hline(x + 2, 70, 18, "#fffdf4")
    c.vline(x + 19, 71, 16, "#c0ae86")
    c.hline(x + 2, 86, 18, "#b8a67e")
  }
  tint(c, "#0c0a18", (_, y) => (y > 90 ? 0.55 : 0))
})

/** A wooden sole seen from below, with its size painted on it. */
const sole = (
  c: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  size: string,
  inner: 1 | -1,
) => {
  const middle = x + w / 2 - 0.5
  const has = (px: number, py: number) => {
    const t = (py - y) / h
    if (t < 0 || t >= 1) return false
    const half =
      t < 0.24
        ? (w / 2) * Math.sqrt(1 - ((0.24 - t) / 0.26) ** 2)
        : t < 0.62
          ? (w / 2) * (1 - (t - 0.24) * 0.62)
          : t < 0.9
            ? (w / 2) * 0.78
            : (w / 2) * 0.78 * Math.sqrt(1 - ((t - 0.9) / 0.13) ** 2)
    const bend = t < 0.5 ? (0.5 - t) * 3 * inner : 0
    return Math.abs(px - middle - bend) <= half
  }
  const mask: Mask = { has }
  shadow(c, mask, 2, 2)
  const heel = y + Math.round(h * 0.64)
  const random = rng(x * 31 + w)
  const veins = Array.from({ length: 40 }, () => random())
  fill(c, mask, (px, py) => {
    if (!has(px - 1, py) || !has(px, py - 1)) return "#f0c68a"
    if (!has(px + 1, py) || !has(px, py + 1)) return "#6b4424"
    const vein = veins[(px * 3 + Math.round(Math.sin(py / 9))) % 40] ?? 0
    return vein > 0.72 ? "#a87742" : vein < 0.2 ? "#cf9e62" : "#bb884f"
  })
  // The waist between the ball and the heel is hollowed out.
  fill(
    c,
    { has: (px, py) => has(px, py) && py >= heel - 5 && py < heel },
    (px, py) =>
      py === heel - 5 ? "#4a2e1a" : grain(px, py) > 0.5 ? "#7d5430" : "#6b4424",
  )
  fill(c, { has: (px, py) => has(px, py) && py === heel }, "#f0c68a")
  for (const [dx, dy] of [
    [-3, 4],
    [3, 4],
    [-3, 9],
    [3, 9],
  ] as const) {
    c.set(Math.round(middle + dx), heel + dy, "#3a2a24")
    c.set(Math.round(middle + dx), heel + dy - 1, "#c8c2c4")
  }
  const { pixels, width } = typed(size)
  const left = Math.round(middle - width / 2 + 0.5)
  const top = y + Math.round(h * 0.27)
  for (const pixel of pixels) {
    const [px = 0, py = 0] = pixel.split(" ").map(Number)
    c.set(left + px, top + py, "#4a2412")
  }
  return mask
}

/** Ice that is stuck to a sole, in a lump with a lit upper edge. */
const lump = (
  c: Canvas,
  mask: Mask,
  x: number,
  y: number,
  rx: number,
  ry: number,
) => {
  const ice: Mask = {
    has: (px, py) =>
      mask.has(px, py) &&
      Math.hypot((px - x) / rx, (py - y) / ry) <=
        1 + Math.sin(px * 1.9 + py * 0.8) * 0.16,
  }
  fill(
    c,
    { has: (px, py) => ice.has(px - 1, py - 1) && !ice.has(px, py) },
    "#4a2e1ac0",
  )
  fill(c, ice, (px, py) => {
    if (!ice.has(px, py - 1)) return "#ffffff"
    if (!ice.has(px, py + 1)) return "#6fa0c0"
    const facet = Math.sin(px * 0.8 + py * 0.5) + Math.sin(py * 1.1 - px * 0.4)
    return facet > 0.7 ? "#f4fbff" : facet > -0.8 ? "#c4dfec" : "#9cc4da"
  })
}

const icicle = (c: Canvas, x: number, y: number, long: number) => {
  for (let at = 0; at < long; at++) {
    const w = at < long * 0.35 ? 3 : at < long * 0.7 ? 2 : 1
    c.hline(x, y + at, w, "#9cc4da")
    c.set(x, y + at, "#f4fbff")
  }
}

/** The rack in the changing room, where only the last pair is still icy. */
const clogs = picture(176, 116, (c) => {
  c.rect(0, 0, 176, 116, "#5a3a26")
  const random = rng(52)
  for (let x = 0; x < 176; x++)
    if (random() > 0.6)
      c.vline(x, 0, 116, random() > 0.5 ? "#643f29" : "#4f3221")
  const cells = [
    [6, 44],
    [56, 48],
    [110, 60],
  ] as const
  for (const [x, w] of cells) {
    c.rect(x, 8, w, 94, "#1d120f")
    c.gradient(x, 8, w, 94, ["#140c0c", "#2a1a14", "#3a2419"])
    c.vline(x - 1, 7, 96, "#2c1b12")
    c.hline(x - 1, 7, w + 2, "#2c1b12")
    c.vline(x + w, 7, 96, "#8a5c3a")
    c.rect(x - 2, 100, w + 4, 4, "#8a5c3a")
    c.hline(x - 2, 100, w + 4, "#c08a58")
    c.hline(x - 2, 104, w + 4, "#24150f")
  }
  sole(c, 10, 40, 17, 59, "38", -1)
  sole(c, 30, 40, 17, 59, "38", 1)
  sole(c, 60, 34, 19, 65, "41", -1)
  sole(c, 82, 34, 19, 65, "41", 1)
  const left = sole(c, 113, 16, 25, 83, "46", -1)
  const right = sole(c, 142, 16, 25, 83, "46", 1)
  lump(c, left, 120, 58, 9, 6)
  lump(c, left, 130, 66, 10, 5)
  lump(c, left, 122, 91, 8, 5)
  lump(c, left, 119, 23, 7, 4)
  lump(c, right, 158, 61, 11, 7)
  lump(c, right, 149, 70, 8, 4)
  lump(c, right, 159, 90, 8, 6)
  lump(c, right, 162, 24, 6, 5)
  // It has begun to melt, and drips down over the shelf.
  for (const [x, long] of [
    [115, 7],
    [123, 5],
    [131, 9],
    [146, 6],
    [155, 10],
    [163, 5],
  ] as const)
    icicle(c, x, 102, long)
  c.hline(112, 100, 56, "#c4dfec")
  c.hline(118, 101, 44, "#7fb0cc")
  tint(c, "#ffb45a", (x, y) => 0.26 - Math.hypot(x - 132, y - 48) / 330)
  tint(c, "#0a0a1a", (x, y) => Math.hypot(x - 128, (y - 52) * 1.3) / 240 - 0.18)
  for (const [x, y] of [
    [121, 55],
    [160, 57],
    [164, 22],
    [156, 106],
    [118, 89],
  ] as const)
    sparkle(c, x, y)
})

/** Tommy's glasses and what is behind them. */
const glasses = picture(132, 72, (c) => {
  const [skin, shade, deep] = ["#f6d6ba", "#e6b796", "#c78f70"]
  c.rect(0, 0, 132, 72, skin)
  // His nose and cheeks are red from the heat, and one side is in shadow.
  tint(c, shade, (x, y) => (x - 84) / 60 + Math.abs(y - 34) / 160 - 0.08)
  tint(c, "#ee8f78", (x, y) =>
    Math.max(
      0.62 - Math.hypot(x - 14, (y - 66) * 1.5) / 34,
      0.62 - Math.hypot(x - 118, (y - 66) * 1.5) / 34,
      0.6 - Math.hypot(x - 66, (y - 64) * 0.9) / 22,
    ),
  )
  // His fringe, combed to one side.
  for (let x = 0; x < 132; x++) {
    const low = Math.round(5 + Math.sin(x / 21 + 0.8) * 3 - (x > 40 ? 2 : 0))
    for (let y = 0; y < low; y++)
      c.set(
        x,
        y,
        (x + y * 3) % 7 < 2
          ? "#a3764c"
          : (x + y * 2) % 5 < 2
            ? "#53361f"
            : "#7a5434",
      )
    c.set(x, low, deep)
  }
  // The bridge of the nose, lit from the left.
  for (let y = 26; y < 72; y++) {
    const out = Math.round((y - 26) * 0.13)
    c.vline(72 + out, y, 1, deep)
    c.hline(73 + out, y, 2, grain(y, 1) > 0.5 ? shade : deep)
    if (y > 40) c.hline(63 - out, y, grain(y, 2) > 0.5 ? 3 : 2, "#ffe6cf")
  }
  c.ellipse(66, 71, 9, 4, "#f0a288")
  c.hline(61, 68, 5, "#ffe2cc")
  const eye = (cx: number) => {
    // Brows that are up in the middle, since he worries.
    const inwards = cx < 66 ? 1 : -1
    for (let x = -15; x <= 15; x++) {
      const y = Math.round(14 - x * inwards * 0.13 + (x * x) / 60)
      const tall = Math.abs(x) > 12 ? 1 : x * inwards > 4 ? 4 : 3
      c.vline(cx + x, y - 1, tall, x % 3 ? "#7a5434" : "#53361f")
      if (x % 4 === 0) c.set(cx + x, y - 2, "#a3764c")
    }
    const inside: Mask = {
      has: (x, y) => inEllipse(x, y, cx, 38, 20.5, 18.5),
    }
    fill(c, inside, (x, y) =>
      y < 27 ? shade : grain(x, y) > 0.8 ? "#fbe2ca" : "#f9dcc2",
    )
    // The eye itself: lid, white, iris, light.
    const open: Mask = {
      has: (x, y) =>
        Math.abs(y - 39) <=
        7 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 13) ** 2)) - 0.4,
    }
    fill(c, open, (_, y) => (y < 35 ? "#c9cfdc" : "#fdfaf4"))
    fill(
      c,
      { has: (x, y) => open.has(x, y) && inEllipse(x, y, cx - 1, 39, 5.6, 6) },
      (x, y) =>
        inEllipse(x, y, cx - 1, 39, 2.5, 2.8)
          ? "#14161c"
          : Math.hypot(x - cx + 1, y - 39) > 4.8
            ? "#2c4a68"
            : y > 40
              ? "#7fb0d0"
              : "#4a7a9e",
    )
    c.rect(cx - 4, 36, 2, 2, "#ffffff")
    c.set(cx + 1, 42, "#cfe6f4")
    for (let x = -13; x <= 13; x++) {
      const up = Math.round(39 - 7 * Math.sqrt(1 - (x / 13.3) ** 2))
      c.vline(cx + x, up - 1, 2, "#3a2418")
      if (x % 4 === 0 && Math.abs(x) > 4) c.set(cx + x, up - 2, "#53361f")
      c.set(cx + x, up - 5, deep)
      const low = Math.round(39 + 7 * Math.sqrt(1 - (x / 13.3) ** 2))
      c.set(cx + x, low, "#b87a5e")
      if (Math.abs(x) < 9) c.set(cx + x, low + 4, shade)
    }
    // Steam that he has not got off, and the lamp in the glass.
    fill(c, inside, (x, y) => {
      const edge = Math.hypot((x - cx) / 20.5, (y - 38) / 18.5)
      const mist = edge * 1.25 - 0.62 + (y - 38) / 90
      return mist > grain(x, y) ? "#eef4f8b0" : null
    })
    for (let y = 22; y < 54; y++)
      for (const [at, w] of [
        [38, 4],
        [45, 1],
      ] as const)
        for (let dx = 0; dx < w; dx++) {
          const x = cx - 22 + at + dx - Math.round((y - 22) * 0.62)
          if (inside.has(x, y)) c.set(x, y, "#ffffff58")
        }
    // A thin steel frame.
    for (let y = 16; y < 62; y++)
      for (let x = cx - 24; x <= cx + 24; x++) {
        const edge = inEllipse(x, y, cx, 38, 22.4, 20.4)
        if (inEllipse(x, y - 2, cx, 38, 22.4, 20.4) && !edge)
          c.set(x, y, "#8a5a4660")
        if (!edge || inside.has(x, y)) continue
        const lit = x - cx + (y - 38) < -14
        c.set(x, y, lit ? "#8f8a9c" : "#2a2430")
      }
    for (const [x, y] of [
      [cx + 9, 50],
      [cx - 12, 48],
    ] as const) {
      c.rect(x, y, 2, 3, "#bfe0f0")
      c.set(x, y, "#ffffff")
      c.set(x + 1, y + 3, "#7fa9c4")
    }
  }
  eye(34)
  eye(98)
  for (let x = 55; x <= 77; x++) {
    const y = Math.round(34 - 3 * Math.sin(((x - 55) / 22) * Math.PI))
    c.vline(x, y, 3, "#2a2430")
    c.set(x, y, "#8f8a9c")
    c.set(x, y + 3, "#b87a5e")
  }
  for (const [x, w] of [
    [0, 12],
    [120, 12],
  ] as const) {
    c.rect(x, 34, w, 3, "#2a2430")
    c.hline(x, 34, w, "#8f8a9c")
    c.hline(x, 37, w, "#b87a5e")
  }
  // He is sweating like everyone else.
  for (const [x, y] of [
    [26, 9],
    [88, 8],
    [124, 48],
    [7, 46],
  ] as const) {
    c.rect(x, y, 2, 3, "#cfeaf8")
    c.set(x, y, "#ffffff")
    c.hline(x, y + 3, 2, "#d08a70")
  }
})

/** The window of the sauna from the inside, around what is seen in it. */
const pane = (c: Canvas, seed: number) => {
  const random = rng(seed)
  const panes = [
    [11, 82],
    [94, 165],
  ] as const
  // Frost grows in from the corners of the glass.
  for (const [left, right] of panes)
    for (let y = 10; y < 100; y++)
      for (let x = left; x < right; x++) {
        const corner = Math.min(
          ...[left, right].flatMap((cx) =>
            [10, 100].map((cy) =>
              Math.hypot(x - cx, (y - cy) * (cy > 50 ? 0.85 : 1.35)),
            ),
          ),
        )
        const fern = Math.sin(x * 0.9 + y * 0.35) + Math.sin(y * 1.1 - x * 0.5)
        const thick = 0.95 - (corner - fern * 2.2) / 21
        if (thick > grain(x, y))
          c.set(x, y, thick > 0.9 ? "#eef6fbe0" : "#cfe2eea8")
      }
  for (let i = 0; i < 9; i++) {
    const [left] = panes[i % 2] ?? [11]
    const x = left + 8 + Math.floor(random() * 56)
    const y = 60 + Math.floor(random() * 22)
    c.rect(x, y, 1, 4 + random() * 8, "#dfeef855")
    c.rect(x, y + 10, 2, 2, "#eef8ffb0")
  }
  const beam = (x: number, y: number, w: number, h: number) => {
    const tall = h > w
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++) {
        const [along, across, wide] = tall ? [dy, dx, w] : [dx, dy, h]
        const vein =
          Math.sin(across * 2.7 + x) + Math.sin(along / 23 + across * 1.3)
        c.set(
          x + dx,
          y + dy,
          across === 0
            ? "#c98f58"
            : across === wide - 1
              ? "#3c2216"
              : vein > 0.9
                ? "#915a35"
                : vein < -1.1
                  ? "#643c24"
                  : "#7b4b2d",
        )
      }
  }
  beam(0, 0, 176, 10)
  beam(0, 10, 11, 90)
  beam(165, 10, 11, 90)
  beam(82, 10, 12, 90)
  beam(0, 100, 176, 12)
  c.rect(0, 100, 176, 3, "#d8a068")
  c.hline(0, 100, 176, "#f0c48c")
  for (const [left, right] of panes) {
    c.hline(left, 10, right - left, "#140c10")
    c.vline(left, 10, 90, "#140c10")
    c.vline(right - 1, 10, 90, "#5b3823")
    // Snow that has blown up against the glass.
    for (let x = left + 1; x < right - 1; x++) {
      const deep = Math.round(
        3 + Math.sin(x / 9 + seed) * 1.6 + Math.sin(x / 4),
      )
      c.vline(x, 100 - deep, deep, "#dfeaf4")
      c.set(x, 100 - deep, "#ffffff")
      c.set(x, 99, "#a3bfd4")
    }
  }
  for (const [x, y] of [
    [5, 5],
    [170, 5],
    [87, 5],
    [5, 106],
    [170, 106],
  ] as const) {
    c.set(x, y, "#2c2a30")
    c.set(x, y - 1, "#d8a068")
  }
  // The heat in here, on the wood.
  tint(c, "#ffb45a", (x, y) =>
    y < 10 || y >= 100 || x < 11 || x >= 165 || (x >= 82 && x < 94)
      ? 0.3 - Math.abs(x - 88) / 420
      : 0,
  )
}

const night = (c: Canvas, h: number, seed: number) => {
  c.gradient(0, 0, 176, h, [...SKIES.night])
  const random = rng(seed)
  for (let i = 0; i < 60; i++)
    c.set(
      random() * 176,
      random() * h * 0.8,
      random() > 0.7 ? "#f0f3ff" : "#7f8cb8",
    )
}

/** The other shore: roofs, a spire and a few who are still up. */
const shore = (c: Canvas, base: number, seed: number) => {
  const random = rng(seed)
  for (let x = 0; x < 176;) {
    const w = 9 + Math.floor(random() * 13)
    const h = 6 + Math.floor(random() * 12)
    const color = random() > 0.5 ? "#1b2342" : "#151c37"
    c.rect(x, base - h, w, h, color)
    // Snow on the roof.
    c.hline(x, base - h, w, "#7f92b8")
    if (random() > 0.5) c.rect(x + 2, base - h - 3, 2, 3, color)
    for (let y = base - h + 3; y < base - 2; y += 3)
      for (let wx = x + 2; wx < x + w - 1; wx += 3)
        if (random() > 0.82) {
          c.set(wx, y, P.amber)
          c.set(wx, base + 2 + random() * 3, "#8a6a4a")
        }
    x += w
  }
  c.rect(139, base - 26, 5, 26, "#151c37")
  for (let y = 0; y < 12; y++)
    c.hline(141 - (y >> 2), base - 38 + y, 1 + (y >> 2) * 2, "#1b2342")
}

/** The bay at midnight, with an open channel where someone has rowed. */
const channel = picture(176, 112, (c) => {
  const SHORE = 45
  night(c, SHORE, 14)
  c.ellipse(46, 23, 6, 6, "#f4efd8")
  c.ellipse(44, 21, 2, 1, "#d8d0b4")
  c.ellipse(48, 26, 1, 1, "#d8d0b4")
  shore(c, SHORE, 6)
  c.gradient(0, SHORE, 176, 112 - SHORE, ["#5c7fa4", "#86aac8", "#b4d0e2"])
  const random = rng(61)
  for (let i = 0; i < 150; i++) {
    const near = random()
    const y = SHORE + 2 + Math.floor(near ** 1.3 * 62)
    c.hline(
      random() * 176,
      y,
      3 + near * 16,
      random() > 0.4 ? "#d8eaf4" : "#7a9dbd",
    )
  }
  // The moon on the ice.
  for (let y = SHORE + 1; y < 100; y += 2)
    c.hline(46 - random() * 6, y, 4 + random() * 9, "#fbf6dcb0")
  const middle = (y: number) => {
    const t = (y - SHORE) / 60
    return 124 - t * 62 + Math.sin(t * 5.2) * 13
  }
  const half = (y: number) => 1 + ((y - SHORE) / 60) ** 1.4 * 15
  const rough = Array.from({ length: 120 }, () => random() * 2 - 1)
  const water: Mask = {
    has: (x, y) => {
      if (y < SHORE + 1) return false
      const jag = (rough[y >> 1] ?? 0) * (0.4 + (y - SHORE) / 26)
      const from = middle(y) - half(y) + jag
      const to = middle(y) + half(y) + (rough[(y >> 1) + 50] ?? 0) * 2
      return x >= from && x <= to
    },
  }
  // The ice has an edge, white on top and blue where it is broken.
  fill(c, { has: (x, y) => water.has(x, y + 2) && !water.has(x, y) }, "#ffffff")
  fill(c, water, (x, y) => {
    if (!water.has(x, y - 2) || !water.has(x - 2, y)) return "#4f7ca2"
    if (!water.has(x + 1, y)) return "#e4f2fa"
    const wave = Math.sin(x / 3 + y * 1.7) + Math.sin(y * 0.9)
    return wave > 1.45 ? "#2c4674" : grain(x, y) > 0.85 ? "#16224a" : "#0b1230"
  })
  for (const [x, y, w] of [
    [112, 65, 4],
    [98, 74, 6],
    [80, 85, 8],
    [69, 91, 5],
    [118, 58, 3],
  ] as const) {
    c.rect(x, y, w, 2, "#cfe5f0")
    c.hline(x, y, w - 1, "#ffffff")
    c.hline(x, y + 2, w, "#4f7ca2")
  }
  // Someone is still out there, with a light.
  c.rect(121, SHORE + 3, 7, 2, "#0a0d1c")
  c.set(120, SHORE + 2, "#0a0d1c")
  c.set(128, SHORE + 2, "#0a0d1c")
  pane(c, 3)
})

/** The deck by the ladder, where something white is lying. */
const deckWindow = picture(176, 112, (c) => {
  const [SHORE, DECK_Y] = [42, 66]
  night(c, SHORE, 33)
  shore(c, SHORE, 17)
  c.gradient(0, SHORE, 176, DECK_Y - SHORE, ["#1a2748", "#101938", "#0c122a"])
  const random = rng(8)
  for (let i = 0; i < 46; i++)
    c.hline(
      random() * 176,
      SHORE + 2 + random() * 20,
      3 + random() * 8,
      "#2c406c",
    )
  for (const [x, y, w] of [
    [16, 52, 22],
    [56, 60, 20],
    [100, 50, 18],
    [146, 58, 24],
  ] as const) {
    c.rect(x, y, w, 2, "#7fa3c0")
    c.hline(x + 1, y, w - 3, "#d8eaf4")
  }
  // Boards that run away from the window.
  for (let y = DECK_Y; y < 112; y++)
    for (let x = 0; x < 176; x++) {
      const t = (y - DECK_Y) / 46
      const across = (x - 88) / (0.62 + t * 0.75) + 400
      const board = Math.floor(across / 15)
      const edge = across % 15 < 1.1
      const tone = [DECK.base, DECK.dark, "#754e34"][board % 3] ?? DECK.base
      c.set(
        x,
        y,
        edge
          ? DECK.gap
          : (board * 13 + x + (y >> 2) * 5) % 11 === 0
            ? DECK.light
            : tone,
      )
    }
  c.hline(0, DECK_Y, 176, "#dfeaf4")
  c.hline(0, DECK_Y + 1, 176, "#8fa9c4")
  for (let i = 0; i < 170; i++)
    c.hline(
      random() * 176,
      DECK_Y + 2 + random() * 34,
      1 + random() * 4,
      "#dcebf566",
    )
  tint(c, "#0a0f26", (x, y) =>
    y >= DECK_Y ? 0.12 + Math.hypot(x - 58, (y - 84) * 1.6) / 150 : 0,
  )
  // The lamp, and the light under it.
  c.rect(39, 24, 3, 46, "#1b1c26")
  c.vline(39, 24, 46, "#4a4e60")
  c.rect(39, 24, 17, 2, "#1b1c26")
  c.hline(40, 24, 15, "#4a4e60")
  c.rect(51, 26, 9, 3, "#26272f")
  c.hline(50, 29, 11, "#3a3c48")
  c.hline(39, 23, 18, "#e8f1f8")
  tint(
    c,
    "#ffc868",
    (x, y) =>
      Math.max(
        0.85 - Math.hypot(x - 55, y - 32) / 13,
        y > 31 && Math.abs(x - 56) < (y - 26) * 0.62
          ? 0.2 - Math.abs(x - 56) / 260
          : 0,
        y >= DECK_Y ? 0.42 - Math.hypot(x - 58, (y - 80) * 2.4) / 92 : 0,
      ),
    6,
  )
  c.rect(53, 30, 5, 3, "#fff3c8")
  // The ladder.
  for (const x of [128, 146]) {
    c.rect(x, 36, 3, 42, "#8d97a6")
    c.vline(x, 36, 42, "#e4ecf2")
    c.vline(x + 2, 37, 41, "#4a5262")
    c.rect(x - 1, 77, 5, 2, "#39404f")
  }
  c.rect(128, 35, 21, 3, "#8d97a6")
  c.hline(129, 34, 19, "#ffffff")
  c.hline(128, 37, 21, "#4a5262")
  for (const y of [47, 58, 69]) {
    c.rect(131, y, 15, 2, "#8d97a6")
    c.hline(131, y, 15, "#f2f7fa")
  }
  // The towel, folded with its edge of gold out, just as he always does it.
  c.rect(100, 85, 49, 9, "#0a0810a0")
  for (let y = 75; y < 92; y++) {
    // The top is seen at an angle, and the front straight on.
    const top = y < 84
    const from = top ? 104 - Math.floor((y - 75) * 0.6) : 98
    const to = top ? 139 + Math.floor((y - 75) * 0.6) : 145
    for (let x = from; x < to; x++) {
      const wrinkle = Math.sin(x / 6 + y / 2) + Math.sin(x / 11 - y / 3)
      const cloth = top
        ? wrinkle > 1.1
          ? "#d3d3d6"
          : "#fbf8f0"
        : y === 87
          ? "#8d8a90"
          : y === 84 || y === 88
            ? "#f4f1e8"
            : "#cfcac0"
      const gold = top
        ? x - from >= 5 && x - from < 9
        : x - from >= 4 && x - from < 9
      c.set(x, y, gold ? (top ? "#f2c65c" : "#c08f30") : cloth)
    }
  }
  sparkle(c, 128, 77)
  pane(c, 5)
})

export const closeups = {
  bun,
  channel,
  clogs,
  deck: deckWindow,
  glasses,
  hands,
  ledger,
  map,
  poem,
  prints,
  scarf,
  smallPrints,
}
