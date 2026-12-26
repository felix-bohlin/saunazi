import {
  FACE,
  faceAt,
  FACED,
  type Faced,
  type Feeling,
  FEELINGS,
  type Shape,
  SHAPES,
} from "../../src/feelings.ts"
import { Canvas } from "./canvas.ts"
import { mix, P } from "./palette.ts"
import { LOOKS, type Look, withOutline } from "./people.ts"

/**
 * The faces beside the lines. They are the people of the scene, seen from so
 * close that every part of a face has room for a shape of its own: brows, an
 * eye with a lid, a nose, and a mouth with teeth in it. They are flat, with a
 * dark edge, and nothing in them is a single pixel, which only looks like dirt.
 */

const INK = P.outline
const WHITE = "#f6f1e6"
const LENS = "#d3ecfb"
const DROP = "#6cc4f5"
const RIM = "#4a5068"
const MOUTH = "#7a231f"
const TONGUE = "#d8685e"
const FLUSH = "#e8402a"

/** Where the frame is on what is drawn, with room around it for the edge. */
const ROOM = 6
/** The top left of a face: under the hat, with an ear to the left of it. */
const HEAD = { x: 5, y: 8 }
const WIDTH = 17

type Point = readonly [x: number, y: number]
type Pen = {
  dots: (color: string, ...at: Point[]) => void
  rect: (x: number, y: number, w: number, h: number, color: string) => void
}

const penAt = (c: Canvas, x: number, y: number): Pen => ({
  dots: (color, ...at) => {
    for (const [dx, dy] of at) c.set(ROOM + x + dx, ROOM + y + dy, color)
  },
  rect: (dx, dy, w, h, color) =>
    c.rect(ROOM + x + dx, ROOM + y + dy, w, h, color),
})

type Kit = {
  /** The first row that a hat leaves free. */
  brim: number
  brow: string
  /** Rows of a brow. */
  bushy: number
  glasses: boolean
  /** Rows from the eyes to the chin. */
  jaw: number
  /** Shut eyes, and the lines around a mouth. */
  line: string
  lid: string
  lips: string | null
  look: Look
  /** How much narrower a chin is, on each side. */
  narrow: number
  /** The row that a mouth is on. */
  mouth: number
  old: boolean
  skin: readonly [light: string, shade: string]
  walrus: boolean
}

const kitOf = (name: Faced): Kit => {
  const look = LOOKS[name]!
  const has = (extra: Look["extras"][number]) => look.extras.includes(extra)
  const walrus = has("walrus")
  return {
    brim:
      { beanie: 0, parted: 0, slick: -1, tufts: -9 }[look.hat as string] ?? 1,
    brow: mix(look.hair ?? "#3a2630", INK, name === "pertti" ? 0.4 : 0.5),
    bushy: has("brows") && name !== "agda" ? 2 : 1,
    glasses: has("roundGlasses"),
    jaw: walrus ? 16 : 14,
    lid: mix(look.skin[1], INK, 0.12),
    line: mix(look.skin[1], INK, 0.78),
    lips: has("lipstick") ? "#cf2f4e" : null,
    look,
    mouth: walrus ? 13 : 11,
    narrow: ["elseMarie", "tommy", "vivi"].includes(name)
      ? 2
      : name === "kullberg" || walrus
        ? 0
        : 1,
    old: name === "agda" || name === "pertti",
    skin: look.skin,
    walrus,
  }
}

// Eyes. The near one is at 4 and the far one at 11, and each is 4 across.

const NEAR = 4
const FAR = 11
type Gaze = readonly [right: number, down: number]

/** Painted lashes stick out at the side. */
const lash = ({ dots }: Pen, { lips }: Kit, x: number, row: number) => {
  if (lips) dots(INK, [x === NEAR ? x - 1 : x + 4, row])
}

/** Rows of white, under a dark lash, with a pupil of two by two in it. */
const eye = (
  pen: Pen,
  kit: Kit,
  x: number,
  [right, down]: Gaze,
  { h = 3, lid = 0 }: { h?: number; lid?: number } = {},
) => {
  const { rect } = pen
  const top = 7 - h
  if (kit.glasses) {
    // The rims are drawn around it.
    rect(x, 4, 4, 4, LENS)
    if (lid) rect(x, 4, 4, lid, kit.lid)
    rect(x + right, 4 + Math.max(lid, Math.min(2, down)), 2, 2, INK)
    return
  }
  rect(x, top, 4, h, WHITE)
  if (lid) rect(x, top, 4, lid, kit.lid)
  rect(x, top - 1 + lid, 4, 1, INK)
  lash(pen, kit, x, top - 1 + lid)
  const y = Math.min(5, top + lid + down)
  rect(x + right, y, 2, 2, INK)
}

const both = (
  pen: Pen,
  kit: Kit,
  gaze: Gaze,
  more?: { h?: number; lid?: number },
) => {
  eye(pen, kit, NEAR, gaze, more)
  eye(pen, kit, FAR, gaze, more)
}

const shutEye = (pen: Pen, kit: Kit, x: number) => {
  const { rect } = pen
  if (kit.glasses) rect(x, 4, 4, 4, mix(LENS, kit.skin[0], 0.5))
  rect(x, 6, 4, 1, kit.glasses ? INK : kit.line)
  lash(pen, kit, x, 6)
}

/** Shut from below, by a smile. */
const smilingEye = ({ dots, rect }: Pen, kit: Kit, x: number) => {
  if (kit.glasses) {
    rect(x, 4, 4, 4, LENS)
    rect(x, 5, 4, 1, INK)
    dots(INK, [x, 6], [x + 3, 6])
    return
  }
  rect(x, 4, 4, 1, INK)
  dots(INK, [x - 1, 5], [x + 4, 5], [x - 1, 6], [x + 4, 6])
}

const rims = ({ dots, rect }: Pen) => {
  for (const x of [NEAR, FAR]) {
    rect(x, 3, 4, 1, RIM)
    rect(x, 8, 4, 1, RIM)
    rect(x - 1, 4, 1, 4, RIM)
    rect(x + 4, 4, 1, 4, RIM)
  }
  rect(NEAR + 5, 5, 1, 1, RIM)
  dots(RIM, [0, 5], [1, 5], [2, 5])
}

/** A line of five from one row to another. */
const slope = (
  { rect }: Pen,
  x: number,
  from: number,
  to: number,
  h: number,
  color: string,
  w = 5,
) => {
  for (let i = 0; i < w; i++)
    rect(x + i, Math.round(from + ((to - from) * i) / (w - 1)), 1, h, color)
}

type Mien = {
  /** Rows of the brows: the near one from its outer end, then the far one. */
  brows: readonly [number, number, number, number]
  cheeks?: (pen: Pen, kit: Kit) => void
  dx?: number
  dy?: number
  eyes: (pen: Pen, kit: Kit) => void
  mouth: (pen: Pen, kit: Kit) => void
  over?: (pen: Pen, kit: Kit) => void
  /** How far the chin drops. */
  chin?: number
  /** How far a hat, or hair, goes up with the brows. */
  hop?: number
  /** Whether they barely open their mouth. */
  mumbles?: boolean
  skin?: (row: number, color: string) => string
  /** Whether teeth show when they talk. */
  teeth?: boolean
  /** How far across a mouth is when it talks. */
  wide?: number
}

// Mouths. The middle is at 9, below the nose.

const lipsOf = (kit: Kit) => kit.lips ?? kit.line

/** A closed mouth, one row for each column from 5 on. A dot is no mouth. */
const line = ({ rect }: Pen, kit: Kit, rows: string, x = 5) => {
  ;[...rows].forEach((row, i) => {
    if (row === ".") return
    const y = kit.mouth + Number.parseInt(row, 10) - 1
    rect(x + i, y, 1, kit.lips ? 2 : 1, lipsOf(kit))
  })
}

const speak = (
  { rect }: Pen,
  kit: Kit,
  shape: "half" | "open",
  { mumbles = false, teeth = false, wide = 6 }: Mien,
) => {
  const w = kit.walrus ? 5 : mumbles ? 4 : wide
  const x = 9 - Math.floor(w / 2)
  const y = kit.mouth - (kit.walrus ? 1 : 0)
  const edge = lipsOf(kit)
  const small = shape === "half"
  if (mumbles) {
    rect(x, y, w, small ? 1 : 2, edge)
    if (!small) rect(x + 1, y + 1, w - 2, 1, MOUTH)
    return
  }
  const h = small ? 2 : 4
  rect(x, y, w, h, edge)
  rect(
    x + 1,
    y + (small ? 0 : 1),
    w - 2,
    small ? 1 : 2,
    small && teeth ? WHITE : MOUTH,
  )
  if (small)
    rect(x + 1, y + (small ? 1 : 0), w - 2, 1, small && !teeth ? MOUTH : edge)
  if (small && !teeth) rect(x + 1, y, w - 2, 1, edge)
  if (small) return
  if (teeth) rect(x + 1, y + 1, w - 2, 1, WHITE)
  else rect(x + 2, y + 2, w - 3, 1, TONGUE)
}

const flush = (amount: number) => (pen: Pen, kit: Kit) => {
  const red = mix(kit.skin[0], FLUSH, amount)
  pen.rect(3, 8, 3, 2, red)
  pen.rect(13, 8, 3, 2, red)
}

const drop = ({ rect, dots }: Pen, x: number, y: number) => {
  dots(DROP, [x, y])
  rect(x - 1, y + 1, 2, 2, DROP)
  dots("#d8f2ff", [x - 1, y + 1])
}

const MIENS: Record<Feeling, Mien> = {
  angry: {
    brows: [0, 3, 3, 0],
    cheeks: flush(0.45),
    dx: 1,
    eyes: (pen, kit) => {
      eye(pen, kit, NEAR, [2, 0], { h: 3, lid: 1 })
      eye(pen, kit, FAR, [0, 0], { h: 3, lid: 1 })
    },
    mouth: (pen, kit) => line(pen, kit, "32111123"),
    skin: (row, color) => mix(color, FLUSH, row > 6 ? 0.16 : 0.08),
    teeth: true,
    wide: 8,
  },
  calm: {
    brows: [1, 1, 1, 1],
    eyes: (pen, kit) => both(pen, kit, [1, 1]),
    mouth: (pen, kit) => line(pen, kit, ".111111."),
  },
  cold: {
    brows: [2, 3, 3, 2],
    dy: 1,
    eyes: (pen, kit) => both(pen, kit, [1, 0], { h: 3, lid: 1 }),
    mouth: (pen, kit) => line(pen, kit, ".111112."),
    mumbles: true,
    skin: (_, color) => mix(color, "#4a4a78", 0.1),
  },
  doubtful: {
    brows: [2, 3, 0, -1],
    dx: -1,
    eyes: (pen, kit) => {
      eye(pen, kit, NEAR, [2, 0], { h: 3, lid: 1 })
      eye(pen, kit, FAR, [2, 1], { h: 4 })
    },
    hop: 1,
    mouth: (pen, kit) => line(pen, kit, ".2211100"),
  },
  happy: {
    chin: 1,
    brows: [1, 0, 0, 1],
    cheeks: flush(0.35),
    dy: -1,
    eyes: (pen, kit) => {
      smilingEye(pen, kit, NEAR)
      smilingEye(pen, kit, FAR)
    },
    hop: 1,
    mouth: (pen, kit) => {
      const y = kit.mouth
      if (kit.walrus) {
        pen.rect(6, y, 7, 3, MOUTH)
        pen.rect(7, y, 5, 1, WHITE)
        return
      }
      pen.rect(4, y, 11, 1, lipsOf(kit))
      pen.rect(5, y + 1, 9, 1, lipsOf(kit))
      pen.rect(6, y + 2, 7, 1, lipsOf(kit))
      pen.rect(6, y + 1, 7, 1, WHITE)
    },
    teeth: true,
    wide: 9,
  },
  sad: {
    brows: [3, 0, 0, 3],
    cheeks: (pen) => drop(pen, 5, 8),
    dy: 1,
    eyes: (pen, kit) => both(pen, kit, [1, 1]),
    mouth: (pen, kit) => line(pen, kit, "..2112.."),
    mumbles: true,
  },
  scared: {
    chin: 1,
    brows: [1, -1, -1, 1],
    dx: -1,
    dy: 1,
    eyes: (pen, kit) => both(pen, kit, [1, 2], { h: 5 }),
    hop: 2,
    mouth: ({ rect }, kit) => {
      // Teeth that chatter.
      const y = kit.mouth - (kit.walrus ? 1 : 0)
      rect(5, y, 8, 3, lipsOf(kit))
      rect(6, y + 1, 6, 1, WHITE)
    },
    over: (pen) => {
      drop(pen, 0, -1)
      drop(pen, 17, 1)
    },
    skin: (_, color) => mix(color, "#b4c0d8", 0.22),
    wide: 7,
  },
  shy: {
    brows: [1, 0, 0, 1],
    cheeks: flush(0.55),
    dx: -1,
    dy: 1,
    eyes: (pen, kit) => both(pen, kit, [0, 1], { h: 3, lid: 1 }),
    mouth: (pen, kit) => line(pen, kit, "..1221.."),
    mumbles: true,
  },
  sly: {
    brows: [0, -1, 2, 2],
    cheeks: flush(0.25),
    eyes: (pen, kit) => {
      eye(pen, kit, NEAR, [2, 1])
      smilingEye(pen, kit, FAR)
    },
    hop: 1,
    mouth: (pen, kit) => line(pen, kit, ".1222110"),
  },
  smug: {
    brows: [1, 1, 0, -1],
    dx: -1,
    dy: -1,
    eyes: (pen, kit) => both(pen, kit, [2, 0], { h: 3, lid: 1 }),
    hop: 1,
    mouth: (pen, kit) => line(pen, kit, ".1222210"),
  },
  stern: {
    brows: [1, 2, 2, 1],
    eyes: (pen, kit) => both(pen, kit, [1, 1]),
    mouth: (pen, kit) => line(pen, kit, "21111112"),
    over: (pen, kit) => {
      if (!kit.glasses) pen.rect(9, 2, 1, 3, kit.skin[1])
    },
  },
  surprised: {
    chin: 1,
    brows: [-1, -2, -2, -1],
    eyes: (pen, kit) => both(pen, kit, [1, 2], { h: 5 }),
    hop: 3,
    mouth: ({ rect }, kit) => {
      const y = kit.mouth - (kit.walrus ? 1 : 0)
      rect(7, y, 4, 4, lipsOf(kit))
      rect(8, y + 1, 2, 2, MOUTH)
    },
    wide: 5,
  },
  thoughtful: {
    brows: [2, 2, 0, 0],
    eyes: (pen, kit) => both(pen, kit, [2, 0], { h: 4 }),
    mouth: (pen, kit) => line(pen, kit, "...1112."),
    mumbles: true,
  },
  tired: {
    brows: [2, 1, 1, 2],
    cheeks: (pen, kit) => {
      const bag = mix(kit.skin[1], "#5a4a78", 0.35)
      pen.rect(4, kit.glasses ? 9 : 8, 4, 1, bag)
      pen.rect(11, kit.glasses ? 9 : 8, 4, 1, bag)
    },
    dy: 1,
    eyes: (pen, kit) => both(pen, kit, [1, 0], { h: 3, lid: 2 }),
    mouth: (pen, kit) => line(pen, kit, "..11112."),
    mumbles: true,
    skin: (_, color) => mix(color, "#a9aab2", 0.18),
  },
  uneasy: {
    brows: [2, 0, 0, 2],
    dx: -1,
    eyes: (pen, kit) => both(pen, kit, [0, 1]),
    mouth: (pen, kit) => line(pen, kit, ".211221."),
    over: (pen) => drop(pen, 17, 1),
  },
  warm: {
    brows: [1, 0, 0, 1],
    cheeks: flush(0.3),
    eyes: (pen, kit) => both(pen, kit, [1, 1]),
    mouth: (pen, kit) => line(pen, kit, "01222210"),
    teeth: true,
  },
}

/** What someone wears, or does not, below the chin. It is cut off there. */
const chest = (pen: Pen, name: Faced, { look, skin }: Kit) => {
  const { rect } = pen
  const [a, b] = look.topColors ?? skin
  const bare = look.top === "none"
  const w = ["kling", "kullberg", "pertti"].includes(name) ? 28 : 24
  const x = 14 - w / 2
  rect(9, 20, 9, 5, skin[1])
  rect(x + 2, 24, w - 4, 1, bare || look.top === "swimsuit" ? skin[0] : a)
  rect(x, 25, w, 9, bare || look.top === "swimsuit" ? skin[0] : a)
  rect(x, 25, 3, 9, bare || look.top === "swimsuit" ? skin[1] : b)
  if (bare) {
    rect(9, 24, 9, 1, skin[1])
    return
  }
  if (look.top === "swimsuit") {
    rect(9, 24, 9, 1, skin[1])
    rect(6, 24, 3, 9, a)
    rect(18, 24, 3, 9, a)
    rect(6, 27, 15, 6, a)
  }
  if (look.top === "coat") {
    const trim = look.trim ?? b
    rect(8, 23, 4, 3, b)
    rect(15, 23, 4, 3, b)
    rect(12, 24, 3, 9, ["elseMarie", "keeper"].includes(name) ? trim : skin[1])
    if (name === "kling") {
      rect(12, 24, 3, 9, a)
      rect(13, 25, 1, 1, trim)
      rect(13, 27, 1, 1, trim)
      rect(8, 23, 3, 2, trim)
      rect(16, 23, 3, 2, trim)
    }
  }
  if (look.apron) {
    rect(6, 24, 2, 9, look.apron[0])
    rect(19, 24, 2, 9, look.apron[0])
  }
  if (name === "agda") {
    const red = look.trim ?? P.red
    rect(7, 22, 13, 3, red)
    rect(7, 24, 13, 1, mix(red, INK, 0.3))
    rect(8, 25, 4, 3, red)
    rect(8, 27, 4, 1, WHITE)
  }
}

const light = (color: string) => mix(color, "#fff6e0", 0.35)

const skull = (pen: Pen, name: Faced, kit: Kit, mien: Mien, chin: number) => {
  const { dots, rect } = pen
  const [skin, shade] = kit.skin
  const tone = (row: number, color: string) => mien.skin?.(row, color) ?? color
  const bald = kit.look.hat === "tufts"
  const end = kit.jaw + chin
  for (let row = -4; row <= end; row++) {
    const low = end - row
    const cut =
      row < -2
        ? row === -4
          ? 4
          : 2
        : row === -2
          ? 1
          : low < 3
            ? [kit.narrow + 2, kit.narrow + 1, kit.narrow][low]!
            : 0
    rect(cut, row, WIDTH - cut * 2, 1, tone(row, low === 0 ? shade : skin))
    if (low > 0) rect(cut, row, 2, 1, tone(row, shade))
  }
  // An ear, in front of the hair.
  const ear = tone(6, skin)
  rect(-2, 4, 3, 5, ear)
  dots(tone(6, mix(shade, INK, 0.25)), [-1, 5], [-1, 6], [-1, 7])
  if (bald) rect(9, -3, 4, 1, light(skin))
  if (name === "kullberg") rect(4, end, 9, 1, mix(shade, INK, 0.1))
}

const nose = ({ rect }: Pen, name: Faced, kit: Kit, mien: Mien) => {
  const tone = (color: string) => mien.skin?.(8, color) ?? color
  if (kit.look.extras.includes("redNose")) {
    rect(8, 6, 2, 1, "#e0443a")
    rect(7, 7, 4, 2, "#e0443a")
    rect(7, 9, 4, 1, "#a82a28")
    rect(8, 7, 1, 1, "#ffb0a0")
    return
  }
  const base = tone(kit.skin[1])
  const under = tone(mix(kit.skin[1], INK, 0.38))
  const [x, w] = name === "pertti" || name === "kullberg" ? [7, 4] : [8, 3]
  rect(9, 5, 1, 2, base)
  rect(x, 7, w, 2, base)
  rect(x, 9, w, 1, under)
  rect(x + 1, 7, 1, 1, light(kit.skin[0]))
}

const walrus = ({ rect }: Pen, kit: Kit) => {
  const hair = kit.look.hair ?? INK
  const dark = mix(hair, INK, 0.3)
  rect(5, 10, 9, 1, hair)
  rect(4, 11, 11, 1, hair)
  rect(3, 12, 4, 1, hair)
  rect(12, 12, 4, 1, hair)
  rect(3, 13, 2, 1, dark)
  rect(14, 13, 2, 1, dark)
  rect(9, 10, 1, 2, dark)
}

const hat = (pen: Pen, name: Faced, { look }: Kit) => {
  const { dots, rect } = pen
  const [a, b] = look.hatColors
  const hair = look.hair ?? a
  switch (look.hat) {
    case "fur":
      rect(0, 0, 2, 9, hair)
      rect(15, 0, 2, 3, hair)
      rect(-1, -8, 19, 1, a)
      rect(-2, -7, 21, 6, a)
      rect(-2, -1, 21, 2, b)
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 5; x++)
          rect(x * 4 + (y % 2) * 2 - 1, y * 2 - 7, 2, 1, light(a))
      return
    case "cap": {
      rect(0, 0, 2, 5, hair)
      rect(1, -7, 15, 1, a)
      rect(-1, -6, 19, 4, a)
      rect(3, -6, 6, 1, light(a))
      rect(-1, -2, 19, 1, b)
      // The peak, over the eyes.
      rect(6, -1, 14, 1, mix(b, INK, 0.45))
      rect(8, 0, 12, 1, mix(b, INK, 0.45))
      const trim = look.trim ?? a
      if (name === "kling") {
        rect(10, -5, 3, 3, trim)
        rect(-1, -2, 19, 1, trim)
      } else rect(-1, -2, 19, 1, trim)
      return
    }
    case "beanie":
      rect(0, 0, 2, 7, hair)
      rect(15, 0, 2, 4, hair)
      rect(6, -8, 5, 2, light(light(a)))
      rect(2, -6, 13, 1, a)
      rect(0, -5, 17, 2, a)
      rect(3, -5, 5, 1, light(a))
      rect(-1, -3, 19, 3, b)
      for (let x = -1; x < 18; x += 3) rect(x, -3, 2, 3, a)
      return
    case "turban":
      rect(3, -8, 10, 1, a)
      rect(0, -7, 17, 2, a)
      rect(-2, -5, 21, 4, a)
      rect(-2, -1, 21, 2, b)
      for (let i = 0; i < 5; i++) rect(1 + i * 2, -2 - i, 3, 1, light(a))
      rect(12, -5, 3, 3, P.brass)
      dots("#ffe9a8", [12, -5])
      return
    case "parted":
      rect(3, -6, 11, 1, a)
      rect(1, -5, 15, 1, a)
      rect(0, -4, 17, 3, a)
      rect(0, -1, 2, 6, b)
      rect(2, -1, 4, 1, a)
      rect(12, -1, 5, 1, a)
      rect(15, 0, 2, 2, a)
      rect(7, -6, 1, 4, b)
      rect(9, -5, 5, 1, light(a))
      return
    case "slick":
      rect(2, -5, 12, 1, a)
      rect(0, -4, 16, 2, a)
      rect(-1, -2, 17, 1, a)
      rect(-2, -3, 3, 3, b)
      rect(-2, -1, 4, 5, b)
      rect(15, -2, 2, 2, a)
      rect(5, -4, 6, 1, mix(a, "#c8d0e8", 0.4))
      return
    case "tufts":
      rect(-2, 0, 3, 4, a)
      rect(-3, 2, 2, 6, a)
      rect(-3, 5, 1, 3, b)
      rect(16, 1, 1, 3, a)
      return
  }
}

const extras = ({ rect }: Pen, name: Faced, kit: Kit) => {
  const [, shade] = kit.skin
  if (name === "kallfors") {
    // The scar, down one cheek.
    rect(3, 8, 1, 2, "#fff6ee")
    rect(4, 10, 1, 2, "#fff6ee")
    rect(4, 8, 1, 2, shade)
    rect(5, 10, 1, 2, shade)
  }
  if (name === "agda") {
    const wrinkle = mix(shade, INK, 0.1)
    rect(5, 10, 1, 2, wrinkle)
    rect(13, 10, 1, 2, wrinkle)
  }
}

/** Someone's head and hat in a square, as it is beside a line. */
export const drawFace = (name: Faced, feeling: Feeling, shape: Shape) => {
  const kit = kitOf(name)
  const mien = MIENS[feeling]
  const c = new Canvas(FACE + ROOM * 2, FACE + ROOM * 2)
  chest(penAt(c, 0, 0), name, kit)
  const at = {
    x: HEAD.x + (mien.dx ?? 0),
    y: HEAD.y + (mien.dy ?? 0) - (kit.walrus ? 1 : 0),
  }
  const pen = penAt(c, at.x, at.y)
  skull(
    pen,
    name,
    kit,
    mien,
    (mien.chin ?? 0) + (shape === "open" && !mien.mumbles ? 1 : 0),
  )
  const hop = kit.look.hat === "tufts" ? 0 : (mien.hop ?? 0)
  hat(penAt(c, at.x, at.y - hop), name, kit)
  withOutline(c)

  extras(pen, name, kit)
  nose(pen, name, kit, mien)
  if (shape === "blink" && feeling !== "happy") {
    shutEye(pen, kit, NEAR)
    shutEye(pen, kit, FAR)
  } else mien.eyes(pen, kit)
  mien.cheeks?.(pen, kit)
  if (kit.glasses) rims(pen)
  const up = kit.bushy > 1 ? 1 : 0
  const most = kit.glasses ? 2 : 3
  const [a, b, d, e] = mien.brows
  const least = kit.brim - hop
  const row = (brow: number) => Math.min(most, Math.max(least, brow - up))
  slope(pen, 3, row(a), row(b), kit.bushy, kit.brow)
  slope(pen, 11, row(d), row(e), kit.bushy, kit.brow)
  if (kit.walrus) walrus(pen, kit)
  if (shape === "half" || shape === "open") speak(pen, kit, shape, mien)
  else mien.mouth(pen, kit)
  mien.over?.(pen, kit)
  return c.crop(ROOM, ROOM, FACE, FACE)
}

/** Everyone, one to a row, with every feeling and what the mouth does then. */
export const faceSheet = () => {
  const sheet = new Canvas(
    FEELINGS.length * SHAPES.length * FACE,
    FACED.length * FACE,
  )
  for (const who of FACED)
    for (const feeling of FEELINGS)
      for (const shape of SHAPES) {
        const { x, y } = faceAt(who, feeling, shape)
        sheet.blit(drawFace(who, feeling, shape), x, y)
      }
  return sheet
}
