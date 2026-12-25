import { Canvas } from "./canvas.ts"
import { mix, P } from "./palette.ts"
import { bust, headAt, LOOKS, type Look, withOutline } from "./people.ts"

/**
 * Close portraits that act. They are twice as fine as the people in the scene,
 * so that a face has room for the big eyes, the sweat and the steam of manga.
 * Hats, whiskers and glasses are the same as ever: they say who it is.
 */
export const EXPRESSIONS = [
  "calm",
  "rage",
  "shock",
  "tears",
  "joy",
  "smug",
  "nervous",
  "dizzy",
  "deadpan",
  "asleep",
  "scheming",
  "smitten",
  "eureka",
  "spent",
] as const

export type Expression = (typeof EXPRESSIONS)[number]

/** Each one comes on once, and then goes around. Twelve pictures a second. */
export const INTRO = 8
export const LOOP = 24
export const FRAMES = INTRO + LOOP

export const SIZE = 48
/** The frame around it. Hair, sweat and steam may go outside, but no body. */
export const WINDOW = { h: 32, w: 32, x: 8, y: 12 }
/** Top left of a face of 16x14. */
const HEAD = { x: 16, y: 23 }

const INK = P.outline
const WATER = "#9adcff"
const WATER_DEEP = "#4aa3e0"
const BLOOD = "#e0342c"
const GUMS = "#8f1f24"
const TONGUE = "#f07a78"
const PINK = "#ff6f9c"
const GOLD = "#ffd84a"

/** Twice as large, with the corners rounded (Scale2x). */
const doubled = (c: Canvas) => {
  const out = new Canvas(c.width * 2, c.height * 2)
  const at = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(c.width - 1, x))
    const cy = Math.max(0, Math.min(c.height - 1, y))
    const i = (cy * c.width + cx) * 4
    return [...c.data.subarray(i, i + 4)]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("")
  }
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const e = at(x, y)
      const up = at(x, y - 1)
      const left = at(x - 1, y)
      const right = at(x + 1, y)
      const down = at(x, y + 1)
      const round = up !== down && left !== right
      const pick = [
        round && left === up ? left : e,
        round && up === right ? right : e,
        round && left === down ? left : e,
        round && down === right ? right : e,
      ]
      pick.forEach((color, i) => {
        if (color.endsWith("00")) return
        out.set(x * 2 + (i % 2), y * 2 + (i >> 1), `#${color}`)
      })
    }
  return out
}

/** Pulled out or pressed together from the bottom up. */
const stretched = (c: Canvas, foot: number, by: number) => {
  if (!by) return c
  const out = new Canvas(c.width, c.height)
  for (let y = 0; y < c.height; y++) {
    const from = y > foot ? y : Math.round(foot - (foot - y) / by)
    if (from < 0 || from >= c.height) continue
    out.blit(c.crop(0, from, c.width, 1), 0, y)
  }
  return out
}

type At = { x: number; y: number }

/** Runs 0 to 1 over some pictures, and stays there. */
const ease = (t: number, from: number, to: number) => {
  const at = Math.max(0, Math.min(1, (t - from) / (to - from)))
  return 1 - (1 - at) ** 2
}

const wave = (t: number, period: number, size: number, shift = 0) =>
  Math.round(Math.sin(((t + shift) / period) * Math.PI * 2) * size)

const cycle = (t: number, period: number) =>
  (((t % period) + period) % period) / period

// Marks

const stamp = (
  c: Canvas,
  { x, y }: At,
  rows: string[],
  colors: Record<string, string>,
) =>
  c.map(Math.round(x), Math.round(y), rows, { i: INK, w: P.white, ...colors })

const VEIN = [
  [".i.i.", "ir.ri", ".....", "ir.ri", ".i.i."],
  ["..i.i..", ".ir.ri.", "irr.rri", ".......", "irr.rri", ".ir.ri.", "..i.i.."],
  [
    "..ri.ir..",
    "..ri.ir..",
    "rrri.irrr",
    "iiii.iiii",
    ".........",
    "iiii.iiii",
    "rrri.irrr",
    "..ri.ir..",
    "..ri.ir..",
  ],
]

const vein = (c: Canvas, { x, y }: At, size: 0 | 1 | 2) =>
  stamp(c, { x: x - size, y: y - size }, VEIN[size] ?? [], { r: BLOOD })

const DROPS = [
  ["..i..", ".ibi.", "ibwbi", "ibbbi", ".iii."],
  [
    "...i...",
    "..ibi..",
    "..ibi..",
    ".ibbbi.",
    "ibwbbbi",
    "ibwbbdi",
    "ibbbddi",
    ".ibddi.",
    "..iii..",
  ],
]

const drop = (c: Canvas, at: At, size: 0 | 1 = 0) =>
  stamp(c, at, DROPS[size] ?? [], { b: WATER, d: WATER_DEEP })

const puff = (
  c: Canvas,
  { x, y }: At,
  size: number,
  color: string = P.white,
) => {
  if (size <= 0) return
  c.ellipse(Math.round(x), Math.round(y), size + 1, size + 1, INK)
  c.ellipse(Math.round(x), Math.round(y), size, size, color)
  if (size > 1) c.set(x - 1, y + 1, P.whiteShade)
}

/** A gleam with four points. */
const gleam = (
  c: Canvas,
  { x, y }: At,
  size: number,
  color: string = P.white,
) => {
  if (size <= 0) return
  for (let i = -size; i <= size; i++) {
    c.set(x + i, y, color)
    c.set(x, y + i, color)
  }
  if (size > 2) c.rect(x - 1, y - 1, 3, 3, color)
}

const HEARTS = [
  [".r.r.", "rrrrr", "rrrrr", ".rrr.", "..r.."],
  [".ii.ii.", "irrirri", "irwrrri", "irrrrri", ".irrri.", "..iri..", "...i..."],
  [
    ".iii.iii.",
    "irrrirrri",
    "irwwrrrri",
    "irwrrrrri",
    "irrrrrrri",
    ".irrrrri.",
    "..irrri..",
    "...iri...",
    "....i....",
  ],
]

const heart = (c: Canvas, { x, y }: At, size: 0 | 1 | 2) => {
  const rows = HEARTS[size] ?? []
  const half = Math.floor((rows[0]?.length ?? 0) / 2)
  stamp(c, { x: x - half, y: y - half }, rows, { r: "#f0345c" })
}

const FLOWER = [".p.p.", "ppppp", ".pyp.", "ppppp", ".p.p."]

const LADLE = [
  ".......ii",
  "......ibi",
  "iiiiiibi.",
  "issssii..",
  ".isssi...",
  "..iii....",
]

const GUNDE = [
  [
    "..ii.........",
    ".iwwi........",
    "oowwi...ii...",
    ".iiwi..iwwi..",
    "..iwiiiwwwwi.",
    "..iwwwwwwwwwi",
    "...iwwwwwwii.",
    "....iiiiii...",
  ],
  [
    "..ii.........",
    ".iwwi........",
    "oowwi........",
    ".iiwi........",
    "..iwiiiiiiii.",
    "..iwwwwwwwwwi",
    "...iwwwwwwii.",
    "....iwwwwi...",
    ".....iwwi....",
    "......ii.....",
  ],
]

const SPIRAL = [
  "..iiiii..",
  ".iwwwwwi.",
  "iwwiiiwwi",
  "iwiwwwiwi",
  "iwiwiiwiw",
  "iwiwwwwiw",
  "iwwiiiiww",
  ".iwwwwww.",
  "..iiiii..",
]

const spun = (rows: string[], times: number): string[] => {
  let out = rows
  for (let n = 0; n < times % 4; n++)
    out = out.map((_, y) =>
      out
        .map((row) => row[y] ?? ".")
        .toReversed()
        .join(""),
    )
  return out
}

// The face

type Part = {
  /** Goes on top of everything, outside the frame too. */
  after?: (fx: Canvas, head: At) => void
  /** How far the chin drops. */
  chin?: number
  /** On the face, once it has its outline. */
  draw: (c: Canvas, head: At) => void
  dx?: number
  dy?: number
  /** How far a hat jumps, or how much hair stands on end. */
  fright?: number
  /** What the skin turns to, for each row from the top of the face. */
  skin?: (row: number, color: string) => string
  stretch?: number
  /** How far the whole of them shifts. */
  shift?: number
  /** Whiskers that bristle or hang. */
  whiskers?: number
}

type Kit = {
  brow: string
  glasses: boolean
  lips: string
  look: Look
  /** Where a mouth begins. Below any whiskers. */
  mouth: number
  walrus: boolean
  white: string
}

const kitOf = (look: Look): Kit => {
  const has = (extra: Look["extras"][number]) => look.extras.includes(extra)
  const walrus = has("walrus")
  return {
    brow: mix(look.hair ?? P.outline, P.outline, 0.5),
    glasses: has("roundGlasses"),
    lips: has("lipstick") ? "#d23c56" : INK,
    look,
    mouth: walrus ? 13 : 10,
    walrus,
    white: "#ffffff",
  }
}

const EYES = { left: 4, right: 11, y: 4 }

/** The same eye twice, the way it is seen from the side of the nose. */
const eyes = (
  c: Canvas,
  { x, y }: At,
  rows: string[],
  colors: Record<string, string> = {},
  { mirror = false, dy = 0, gap = 0 } = {},
) => {
  const flipped = rows.map((row) => [...row].toReversed().join(""))
  const wide = rows[0]?.length ?? 5
  const off = Math.floor((wide - 5) / 2)
  stamp(c, { x: x + EYES.left - off - gap, y: y + EYES.y + dy }, rows, colors)
  stamp(
    c,
    { x: x + EYES.right - off + gap, y: y + EYES.y + dy },
    mirror ? flipped : rows,
    colors,
  )
}

/** Slants down towards the nose above 0, and up below it. */
const brows = (
  c: Canvas,
  { x, y }: At,
  { brow, look }: Kit,
  slant: number,
  dy = 0,
  thick = 2,
) => {
  // A dark visor would hide them, so there they sit just under it.
  const low = look.hat === "cap" ? 1 : 0
  for (let i = 0; i < 5; i++) {
    const fall = Math.round((slant * i) / 4)
    const top = y + 2 + dy + low
    c.vline(x + EYES.left + i, top + fall, thick, brow)
    c.vline(x + EYES.right + 4 - i, top + fall, thick, brow)
  }
}

const blush = (c: Canvas, { x, y }: At, lines = false) => {
  for (const left of [x + 3, x + 12]) {
    if (!lines) c.rect(left, y + 9, 3, 2, "#f27a6c")
    else
      for (const i of [0, 2]) {
        c.set(left + i + 1, y + 9, "#e0503f")
        c.set(left + i, y + 10, "#e0503f")
      }
  }
}

/** Any mouth that is a box with something in it. */
const gape = (
  c: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  { lips = INK as string, teeth = true, tongue = true } = {},
) => {
  if (h < 2) {
    c.hline(x, y, w, lips)
    return
  }
  c.rect(x + 1, y, w - 2, h, lips)
  c.rect(x, y + 1, w, h - 2, lips)
  c.rect(x + 1, y + 1, w - 2, h - 2, GUMS)
  if (tongue && h > 4) c.rect(x + 2, y + h - 3, w - 4, 2, TONGUE)
  if (teeth) c.hline(x + 1, y + 1, w - 2, "#ffffff")
}

const wobble = (
  c: Canvas,
  x: number,
  y: number,
  w: number,
  t: number,
  color: string,
) => {
  for (let i = 0; i < w; i++) {
    const up = [0, 1, 1, 0, -1, -1][(i + t) % 6] ?? 0
    c.set(x + i, y + (up > 0 ? 1 : 0), color)
    if (up < 0) c.set(x + i, y, color)
  }
}

const CALM_EYE = [".iii.", ".iwi.", ".iii.", ".iii.", "....."]
const SHUT_EYE = [".....", ".....", ".....", "iiiii", "....."]

type Act = (t: number, kit: Kit) => Part

/** `t` runs over `FRAMES`. What goes around has to fit in `LOOP`. */
const ACTS: Record<Expression, Act> = {
  calm: (t, kit) => {
    const blink = t === INTRO + 10 || t === INTRO + 11
    return {
      draw: (c, at) => {
        eyes(c, at, blink ? SHUT_EYE : CALM_EYE)
        if (kit.look.extras.includes("brows")) brows(c, at, kit, 1, -1)
        if (!kit.walrus) c.hline(at.x + 9, at.y + 11, 4, kit.lips)
      },
      dy: cycle(t, 24) < 0.5 ? 0 : 1,
    }
  },

  rage: (t, kit) => {
    const heat = ease(t, 0, 7)
    const roars = t >= 4
    const chomp = roars && t % 6 < 2
    const open = roars ? (chomp ? 4 : 7) : 2
    const throb = t < 3 ? 0 : t % 6 < 3 ? 2 : 1
    const eye = roars
      ? ["ii....", "iwii..", "iwwwii", "iwwiwi", ".iiii."]
      : ["......", "iii...", "iwwii.", ".iiii.", "......"]
    return {
      after: (fx, at) => {
        if (t >= 2) vein(fx, { x: at.x - 1, y: at.y - 6 }, throb as 0 | 1 | 2)
        if (t < 5) return
        for (const [way, late] of [
          [-1, 0],
          [1, 0],
          [-1, 6],
          [1, 6],
        ] as const) {
          const far = cycle(t - 5 + late, 12)
          if (t - 5 + late < 6 && late) continue
          puff(
            fx,
            {
              x: at.x + (way < 0 ? -2 : 18) + way * far * 11,
              y: at.y + 3 - far * 8,
            },
            far < 0.15 ? 1 : far < 0.75 ? 3 : 4 - far * 3,
          )
        }
      },
      chin: roars ? open - 3 : 0,
      draw: (c, at) => {
        eyes(c, at, eye, { w: "#ffffff" }, { mirror: true })
        brows(c, at, kit, 4, roars ? 0 : -1, 3)
        const y = at.y + kit.mouth - (kit.walrus ? 0 : 1)
        if (!roars) c.hline(at.x + 8, y + 1, 6, INK)
        else {
          c.rect(at.x + 6, y, 10, open + 1, INK)
          c.rect(at.x + 7, y + 1, 8, open - 1, "#ffffff")
          if (chomp) {
            c.hline(at.x + 7, y + 2, 8, INK)
            for (const i of [1, 3, 5]) c.vline(at.x + 7 + i, y + 1, 3, INK)
          } else
            for (let i = 0; i < 8; i++) {
              const tooth = i % 2 ? 1 : 2
              c.vline(at.x + 7 + i, y + 1 + tooth, open - 2 * tooth, GUMS)
            }
        }
      },
      dx: roars ? [0, 1, 0, -1][t % 4] : 0,
      skin: (row, color) =>
        mix(color, "#f0281c", row > 14 - heat * 20 ? 0.3 + heat * 0.3 : 0),
      stretch: t < 3 ? 0.86 : roars && !chomp ? 1.1 : 1,
      whiskers: roars ? 1 : 0,
    }
  },

  shock: (t, kit) => {
    const pop = t < 2 ? 0 : t < 4 ? 1.25 : 1
    const long = t < 2 ? 0 : t < 4 ? 9 : 7
    const eye = [
      "..iiiii..",
      ".iwwwwwi.",
      "iwwwwwwwi",
      "iwwwwwwwi",
      "iwwwiiwwi",
      "iwwwiiwwi",
      "iwwwwwwwi",
      ".iwwwwwi.",
      "..iiiii..",
    ].map((row) => row.slice(0, 3) + row.slice(4))
    return {
      after: (fx, at) => {
        if (t < 2) return
        const far = ease(t, 2, 7)
        if (t < INTRO)
          for (const [vx, vy] of [
            [-12, -7],
            [-13, 1],
            [13, -8],
            [14, 0],
          ] as const)
            drop(fx, {
              x: at.x + 6 + (vx + Math.sign(vx) * 3) * far,
              y: at.y - 2 + vy * far + far * 3,
            })
      },
      chin: long - (kit.walrus ? 1 : 2),
      draw: (c, at) => {
        if (!pop) {
          eyes(c, at, SHUT_EYE)
          c.hline(at.x + 9, at.y + kit.mouth, 4, INK)
          return
        }
        // The colour goes from the top, in lines.
        for (const i of [1, 3, 5, 7, 9, 11, 13])
          c.vline(at.x + i, at.y + 1, 3 + ((i * 3) % 4), "#6b7fb0")
        eyes(
          c,
          { x: at.x, y: at.y },
          eye,
          { w: "#ffffff" },
          {
            dy: pop > 1 ? -4 : -3,
            gap: 1,
          },
        )
        gape(c, at.x + 8, at.y + kit.mouth, 7, long, {
          lips: kit.lips === INK ? INK : kit.lips,
        })
      },
      dx: t < 2 ? 0 : [1, 0, -1, 0][t % 4],
      dy: t < 2 ? 2 : t < 4 ? -3 : 0,
      fright: t < 2 ? 0 : ([2, 5, 7, 7, 6, 4][t - 2] ?? 3),
      skin: (row, color) =>
        t < 2 ? color : mix(color, "#9fb6e0", Math.max(0.12, 0.6 - row * 0.05)),
      stretch: t < 2 ? 0.84 : t < 4 ? 1.16 : 1,
    }
  },

  tears: (t, kit) => {
    const on = t >= 4
    const sob = t % 6 < 3 ? 0 : 1
    return {
      after: (fx, at) => {
        if (!on) return
        const deep = Math.min(20, (t - 3) * 6)
        for (const [left, lean] of [
          [EYES.left, -1],
          [EYES.right + 1, 1],
        ] as const) {
          for (let i = 0; i < deep; i++) {
            const y = at.y + 9 + i
            const x = at.x + left + (i > 7 ? lean : 0)
            fx.hline(x - 1, y, 6, INK)
            fx.hline(x, y, 4, WATER)
            if ((i - t * 2 + 96) % 8 < 3) fx.set(x + 1, y, "#ffffff")
            if ((i - t * 2 + 100) % 8 < 4) fx.set(x + 3, y, WATER_DEEP)
          }
        }
        for (const [way, late] of [
          [-1, 0],
          [1, 4],
          [-1, 8],
          [1, 12],
        ] as const) {
          const far = cycle(t + late, 12)
          drop(fx, {
            x: at.x + (way < 0 ? 0 : 12) + way * far * 13,
            y: at.y + 2 - Math.sin(far * Math.PI) * 9 + far * 9,
          })
        }
      },
      chin: on ? 3 + sob : 0,
      draw: (c, at) => {
        const eye = on
          ? ["......", "iii...", "...ii.", "iiiiii", ".wwww."]
          : ["......", ".iiii.", "iwwiii", "iwiiii", "ibbbbi"]
        eyes(c, at, eye, { b: WATER, w: WATER }, { mirror: true })
        brows(c, at, kit, -3, on ? 0 : -1)
        if (!on) wobble(c, at.x + 8, at.y + kit.mouth + 1, 6, t, INK)
        else {
          const y = at.y + kit.mouth
          c.hline(at.x + 9, y, 4, INK)
          c.rect(at.x + 8, y + 1, 6, 4 + sob, INK)
          c.rect(at.x + 9, y + 1, 4, 3 + sob, GUMS)
          c.rect(at.x + 9, y + 3 + sob, 4, 1, TONGUE)
        }
      },
      dy: on ? sob : 0,
      skin: (row, color) =>
        mix(color, "#f0604c", row > 6 && row < 12 ? 0.22 : 0),
      whiskers: -1,
    }
  },

  joy: (t, kit) => {
    const hop =
      t < 3 ? 2 : -Math.round(Math.abs(Math.sin((t / 12) * Math.PI)) * 3)
    const on = t >= 3
    return {
      after: (fx, at) => {
        if (!on) return
        for (const [x, y, late] of [
          [-7, -4, 0],
          [20, -9, 4],
          [22, 5, 8],
          [-8, 8, 6],
        ] as const) {
          const far = cycle(t - 3 + late, 12)
          const size = far < 0.2 ? 1 : far < 0.5 ? 3 : far < 0.75 ? 2 : 0
          if (late % 8 === 0)
            gleam(fx, { x: at.x + x, y: at.y + y - hop }, size, "#fff3b0")
          else if (size)
            stamp(fx, { x: at.x + x - 2, y: at.y + y - 2 - hop }, FLOWER, {
              p: "#ffffff",
              y: GOLD,
            })
        }
      },
      chin: on ? 1 : 0,
      draw: (c, at) => {
        if (!on) {
          eyes(c, at, SHUT_EYE)
          return
        }
        eyes(
          c,
          at,
          ["..i..", ".iii.", "ii.ii", "i...i"].map((r) => r),
          {},
          { dy: 1 },
        )
        brows(c, at, kit, -1, -2)
        blush(c, at, true)
        const y = at.y + kit.mouth - (kit.walrus ? 0 : 0)
        c.hline(at.x + 7, y, 9, kit.lips)
        c.rect(at.x + 8, y + 1, 7, 2, kit.lips)
        c.rect(at.x + 9, y + 3, 5, 1, kit.lips)
        c.rect(at.x + 10, y + 4, 3, 1, kit.lips)
        c.hline(at.x + 8, y + 1, 7, "#ffffff")
        c.hline(at.x + 9, y + 2, 5, GUMS)
        c.hline(at.x + 10, y + 3, 3, TONGUE)
      },
      shift: on ? hop : 0,
      stretch: on ? (hop > -1 ? 0.92 : 1.06) : 0.86,
      whiskers: on ? 1 : 0,
    }
  },

  smug: (t, kit) => {
    const on = t >= 3
    const wiggle = on && [6, 7, 10, 11].includes(t % 24) ? -1 : 0
    const ting = t < 4 ? 0 : ([1, 2, 4, 5, 3, 1][(t - 4) % 24] ?? 0)
    return {
      after: (fx, at) => {
        gleam(fx, { x: at.x + 15, y: at.y + kit.mouth }, ting)
        const far = cycle(t, 12)
        if (on && far < 0.7)
          puff(
            fx,
            { x: at.x + 21 + far * 5, y: at.y + 9 - far * 2 },
            far < 0.3 ? 1 : 2,
          )
      },
      draw: (c, at) => {
        eyes(
          c,
          at,
          on
            ? ["......", "iiiiii", "ssssss", "iwwiii", ".wwii."]
            : [".iii..", ".iwi..", ".iii..", ".iii..", "......"],
          { s: mix(kit.look.skin[1], INK, 0.12), w: "#ffffff" },
        )
        const { x, y } = at
        const top = y + (kit.look.hat === "cap" ? 3 : 1)
        c.hline(x + EYES.left, top + 1, 5, kit.brow)
        c.hline(x + EYES.left, top + 2, 5, kit.brow)
        // One brow has a life of its own.
        for (let i = 0; i < 5; i++)
          c.vline(
            x + 11 + i,
            top + wiggle - (on ? [0, 1, 2, 2, 1][i]! : 0),
            2,
            kit.brow,
          )
        if (!on) return
        blush(c, at)
        if (kit.walrus) {
          c.hline(x + 9, y + 13, 5, INK)
          return
        }
        // A cat that has had the cream.
        for (const [i, d] of [0, 1, 1, 0, 1, 1, 0, -1].entries())
          c.set(x + 7 + i, y + 11 + d, kit.lips)
        c.set(x + 6, y + 10, kit.lips)
        c.rect(x + 12, y + 12, 1, 2, "#ffffff")
      },
      dx: on ? -1 : 0,
      dy: on ? (cycle(t, 12) < 0.5 ? -1 : 0) : 0,
      whiskers: on ? 1 : 0,
    }
  },

  nervous: (t, kit) => {
    const look =
      [0, 0, 2, 2, 2, 0, 0, 2, 0, 2, 2, 0][Math.floor((t % 24) / 2)] ?? 0
    const eye = [
      ".iiii.",
      "iwwwwi",
      "iwwwwi",
      "iwwwwi",
      "iwwwwi",
      ".iiii.",
    ].map((row, i) =>
      i === 2 || i === 3
        ? row.slice(0, 1 + look) + "ii" + row.slice(3 + look)
        : row,
    )
    return {
      after: (fx, at) => {
        const big = Math.min(1, t / 6)
        drop(
          fx,
          { x: at.x - 5, y: at.y - 5 + big * 4 + Math.floor(cycle(t, 24) * 6) },
          1,
        )
        for (const [x, late] of [
          [17, 0],
          [2, 5],
          [13, 9],
          [19, 7],
        ] as const) {
          const far = cycle(t + late, 12)
          if (t + late < 6) continue
          if (x > 15)
            drop(fx, { x: at.x + x + far * 6, y: at.y - 6 + far * far * 14 })
          else fx.rect(at.x + x, at.y + 1 + far * 14, 1, 3, WATER)
        }
      },
      draw: (c, at) => {
        for (const i of [10, 12, 14])
          c.vline(at.x + i, at.y + 1, 2 + (i % 4), "#7f8fc0")
        eyes(c, at, eye, { w: "#ffffff" }, { dy: -1 })
        brows(c, at, kit, -2, -3)
        wobble(
          c,
          at.x + 6,
          at.y + kit.mouth + (kit.walrus ? 0 : 1),
          9,
          t >> 1,
          kit.lips,
        )
      },
      dx: t % 2 ? 1 : 0,
      skin: (row, color) =>
        mix(color, "#a9b9e4", Math.max(0, 0.4 - row * 0.05)),
      whiskers: -1,
    }
  },

  dizzy: (t, kit) => {
    const red = ease(t, 0, 8)
    const sway = wave(t, 24, 2)
    return {
      after: (fx, at) => {
        // Tre skopor, inte fler.
        const seen = Math.min(3, Math.floor(t / 2))
        for (let n = 0; n < seen; n++) {
          const turn = (t / 24 + n / 3) * Math.PI * 2
          const x = at.x + 4 + Math.cos(turn) * 15
          const y = at.y - 6 + Math.sin(turn) * 5
          stamp(fx, { x, y }, LADLE, { b: "#d79a55", s: "#b87436" })
        }
        const far = cycle(t, 12)
        puff(
          fx,
          { x: at.x + 20 + wave(t, 12, 1), y: at.y + 6 - far * 10 },
          far < 0.8 ? 2 : 1,
        )
      },
      chin: 1,
      draw: (c, at) => {
        const eye = spun(SPIRAL, Math.floor(t / 2) % 4)
        stamp(c, { x: at.x + 1, y: at.y + 1 }, eye, { w: "#ffffff" })
        stamp(c, { x: at.x + 9, y: at.y + 1 }, eye, { w: "#ffffff" })
        wobble(c, at.x + 7, at.y + kit.mouth, 8, t >> 2, INK)
        const y = at.y + kit.mouth + 1
        c.rect(at.x + 10, y, 4, 3, TONGUE)
        c.hline(at.x + 11, y + 3, 2, TONGUE)
        c.vline(at.x + 12, y, 2, "#c94f54")
      },
      dx: sway,
      dy: Math.abs(sway) > 1 ? 1 : 0,
      skin: (_, color) => mix(color, "#ff3b20", red * 0.45),
      whiskers: -1,
    }
  },

  deadpan: (t, kit) => ({
    after: (fx, at) => {
      if (t >= 4)
        drop(fx, { x: at.x - 6, y: at.y - 2 + Math.floor((t - 4) / 5) }, 1)
    },
    draw: (c, at) => {
      if (t < 3) {
        eyes(c, at, CALM_EYE)
        return
      }
      const blink = t === INTRO + 12 || t === INTRO + 13
      for (const x of [EYES.left + 1, EYES.right + 1])
        c.rect(at.x + x, at.y + 6, 2, blink ? 1 : 2, INK)
      brows(c, at, kit, 0, -1, 1)
      c.hline(at.x + 7, at.y + kit.mouth + (kit.walrus ? 0 : 1), 8, INK)
    },
  }),

  asleep: (t, kit) => {
    const at24 = (t + 16) % 24
    // It pops, and they are none the wiser.
    const size =
      at24 < 17 ? 2 + Math.round(Math.sin((at24 / 17) * Math.PI * 0.5) * 6) : 0
    const popped = at24 >= 17 && at24 < 20
    const nod = popped ? -1 : at24 < 9 ? 1 : 2
    return {
      after: (fx, at) => {
        const x = at.x + 17
        const y = at.y + 9
        if (size) {
          fx.ellipse(x + size - 1, y, size, size, INK)
          fx.ellipse(x + size - 1, y, size - 1, size - 1, "#bfe6fb")
          if (size > 3) {
            fx.rect(x + size - 3, y - size + 3, 2, 1, "#ffffff")
            fx.set(x + size - 4, y - size + 4, "#ffffff")
          }
        } else if (popped)
          for (const [dx, dy] of [
            [2, -6],
            [8, -5],
            [11, 0],
            [8, 5],
            [2, 6],
          ] as const) {
            const k = 1 + (at24 - 17) * 0.25
            fx.line(
              x + dx * k,
              y + dy * k,
              x + dx * k * 1.3,
              y + dy * k * 1.3,
              WATER,
            )
          }
        for (const late of [0, 12]) {
          const far = cycle(t + late, 24)
          const zx = at.x + 1 - far * 9 + wave(t + late, 12, 1)
          const zy = at.y - 7 - far * 11
          const w = far < 0.35 ? 3 : 5
          fx.rect(zx - 1, zy - 1, w + 2, w + 2, INK)
          fx.hline(zx, zy, w, "#ffffff")
          fx.hline(zx, zy + w - 1, w, "#ffffff")
          fx.line(zx + w - 1, zy, zx, zy + w - 1, "#ffffff")
        }
      },
      draw: (c, at) => {
        if (popped) {
          eyes(c, at, CALM_EYE)
          c.rect(at.x + 10, at.y + kit.mouth, 2, 2, INK)
          return
        }
        eyes(c, at, ["i...i", "ii.ii", ".iii."], {}, { dy: 2 })
        const open = at24 < 17 ? 2 : 3
        gape(c, at.x + 9, at.y + kit.mouth, 5, open + 1, { teeth: false })
        c.vline(at.x + 9, at.y + kit.mouth + 2, 3 + (t % 12 > 5 ? 1 : 0), WATER)
      },
      dy: nod,
    }
  },

  scheming: (t, kit) => {
    const dark = ease(t, 0, 5)
    const l = (t - 5 + 24) % 24
    const flash = t < 5 ? 0 : ([2, 4, 6, 7, 5, 3, 2][l] ?? 1)
    return {
      after: (fx, at) => {
        // Brighter than what is around it, so it gets no line.
        if (flash > 1) gleam(fx, { x: at.x + 13, y: at.y + 6 }, flash)
      },
      draw: (c, at) => {
        const rows = Math.round(dark * 8)
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < 16; x++) {
            if ((y === 0 || y === 13) && (x < 2 || x > 13)) continue
            // The edge of the shadow is a screentone.
            if (y === rows - 1 && (x + y) % 2) continue
            c.set(at.x + x, at.y + y, "#1c1830")
          }
        if (kit.glasses) {
          for (const left of [3, 10]) {
            c.rect(at.x + left, at.y + 4, 6, 5, "#ffffff")
            const at2 = Math.floor(cycle(t, 24) * 12) - 2
            for (let y = 0; y < 5; y++)
              if (at2 - y + 2 >= 0 && at2 - y + 2 < 6)
                c.set(at.x + left + at2 - y + 2, at.y + 4 + y, WATER)
          }
        } else if (t >= 4)
          for (const left of [EYES.left, EYES.right]) {
            c.hline(at.x + left + 1, at.y + 6, 4, "#ff5a48")
            c.hline(at.x + left + 2, at.y + 7, 2, "#ffd0c0")
          }
        const grin = Math.round(ease(t, 2, 8) * 5)
        const y = at.y + kit.mouth + (kit.walrus ? 0 : 1)
        const teeth = kit.walrus ? 1 : 2
        c.rect(at.x + 11 - grin, y - 1, grin * 2, teeth + 2, INK)
        c.rect(at.x + 12 - grin, y, Math.max(0, grin * 2 - 2), teeth, "#ffffff")
        c.set(at.x + 11 + grin - 1, y - 2, INK)
        c.set(at.x + 11 - grin, y - 2, INK)
        for (let i = 2; i < grin * 2 - 2; i += 2)
          c.vline(at.x + 11 - grin + i, y, teeth, "#b9b4c4")
      },
      dy: 1 + (t >= 8 && t % 4 < 2 ? 1 : 0),
    }
  },

  smitten: (t, kit) => {
    const beat = t < 2 ? 0 : t % 12 < 3 || (t % 12 > 4 && t % 12 < 7) ? 2 : 1
    return {
      after: (fx, at) => {
        for (const [x, late] of [
          [-5, 0],
          [22, 8],
          [-8, 16],
          [19, 20],
        ] as const) {
          const far = cycle(t + late, 24)
          if (t + late < INTRO) continue
          heart(
            fx,
            { x: at.x + x + wave(t + late, 12, 1), y: at.y + 10 - far * 26 },
            far < 0.25 ? 0 : far > 0.9 ? 0 : 1,
          )
        }
      },
      chin: 1,
      draw: (c, at) => {
        if (beat) {
          heart(c, { x: at.x + 5, y: at.y + 6 }, beat as 1 | 2)
          heart(c, { x: at.x + 14, y: at.y + 6 }, beat as 1 | 2)
        } else eyes(c, at, CALM_EYE)
        blush(c, { x: at.x, y: at.y + 1 }, true)
        const y = at.y + kit.mouth + (kit.walrus ? 0 : 1)
        c.hline(at.x + 7, y, 8, kit.lips)
        c.rect(at.x + 8, y + 1, 6, 1, kit.lips)
        c.rect(at.x + 9, y + 2, 4, 1, kit.lips)
        c.hline(at.x + 9, y + 1, 4, TONGUE)
      },
      dx: wave(t, 24, 1),
      dy: beat === 2 ? -1 : 0,
      skin: (row, color) => mix(color, PINK, row > 6 ? 0.3 : 0.12),
      whiskers: 1,
    }
  },

  eureka: (t, kit) => {
    const on = t >= 4
    const up = t < 4 ? 0 : t < 6 ? 12 : t < 8 ? 9 : 10
    return {
      after: (fx, at) => {
        if (!on) return
        const x = at.x + 20
        const y = at.y - 2 - up + 3
        // A lamp of the time, with a cage of rays.
        fx.ellipse(x, y, 5, 5, INK)
        fx.ellipse(x, y, 4, 4, t % 12 < 9 ? "#ffe98a" : "#ffc93c")
        fx.rect(x - 2, y + 5, 5, 4, INK)
        fx.rect(x - 1, y + 5, 3, 1, P.steelLight)
        fx.rect(x - 1, y + 7, 3, 1, P.steelLight)
        fx.set(x - 1, y - 2, "#ffffff")
        fx.set(x - 2, y - 1, "#ffffff")
        fx.line(x - 1, y + 3, x, y, "#d9861a")
        fx.line(x + 1, y + 3, x, y, "#d9861a")
        const long = t % 6 < 3 ? 2 : 1
        for (const [dx, dy] of [
          [-1, 0],
          [-0.7, -0.7],
          [0, -1],
          [0.7, -0.7],
          [-0.7, 0.7],
        ] as const)
          fx.line(
            x + dx * 7,
            y + dy * 7,
            x + dx * (7 + long),
            y + dy * (7 + long),
            GOLD,
          )
      },
      chin: on ? 1 : 0,
      draw: (c, at) => {
        if (!on) {
          eyes(c, at, ["......", "......", "iiiiii", "iwwii.", "......"], {
            w: "#ffffff",
          })
          brows(c, at, kit, 2, 0)
          c.hline(at.x + 9, at.y + kit.mouth + 1, 4, INK)
          return
        }
        const eye =
          t % 12 < 6
            ? [
                ".iiiii.",
                "iwwgwwi",
                "iwwgwwi",
                "igggggi",
                "iwgggwi",
                "iwgwgwi",
                ".iiiii.",
              ]
            : [
                ".iiiii.",
                "iwwwwwi",
                "iwwgwwi",
                "iwgggwi",
                "iwwgwwi",
                "iwwwwwi",
                ".iiiii.",
              ]
        eyes(c, at, eye, { g: "#f08a1c", w: "#ffffff" }, { dy: -1 })
        brows(c, at, kit, -1, -4)
        gape(c, at.x + 9, at.y + kit.mouth, 5, 4, {
          teeth: false,
          lips: kit.lips,
        })
      },
      dy: on ? (t < 6 ? -3 : 0) : 1,
      fright: on && t < 8 ? 2 : 0,
      stretch: on ? (t < 6 ? 1.12 : 1) : 0.92,
    }
  },

  spent: (t, kit) => {
    const out = ease(t, 2, INTRO)
    const bob = wave(t, 24, 2)
    return {
      after: (fx, at) => {
        if (t < 2) return
        // What is left of them leaves by the mouth.
        const gx = at.x + 13 + out * 9
        const gy = at.y + kit.mouth - out * 16 + bob
        const steps = 14
        for (const [grow, color] of [
          [1, INK],
          [0, "#eef4ff"],
        ] as const)
          for (let i = 0; i <= steps; i++) {
            const k = i / steps
            const x =
              at.x +
              13 +
              (gx - at.x - 13) * k ** 0.7 +
              Math.sin(k * 6 + t / 4) * 1.3 * out
            const y = at.y + kit.mouth + 1 + (gy - at.y - kit.mouth) * k
            const r = Math.round(1 + k * 4 * out) + grow - (i ? 0 : 1)
            fx.ellipse(Math.round(x), Math.round(y), r, r, color)
          }
        if (out < 0.7) return
        const ex = Math.round(gx + Math.sin(6 + t / 4) * 1.3)
        const ey = Math.round(gy)
        fx.rect(ex - 2, ey - 1, 1, 2, INK)
        fx.rect(ex + 2, ey - 1, 1, 2, INK)
        fx.set(ex, ey + 2, INK)
      },
      draw: (c, at) => {
        eyes(c, at, [".iiii.", "iwwwwi", "iwwwwi", "iwwwwi", ".iiii."], {
          w: "#ffffff",
        })
        for (const i of [2, 4, 6, 8, 10, 12, 14])
          c.vline(at.x + i, at.y + 1, 2 + (i % 3), "#8a93ad")
        gape(c, at.x + 9, at.y + kit.mouth, 5, 4, {
          teeth: false,
          tongue: false,
        })
      },
      dy: 2 + (t % 24 > 11 ? 1 : 0),
      skin: (_, color) => mix(color, "#cfd4e2", ease(t, 0, 8) * 0.62),
      whiskers: -1,
    }
  },
}

/**
 * Gunde, on his way past with nothing to say, as crows do in Japan. He goes
 * from the right to the left over whatever a deadpan face is shown on.
 */
export const passer = (wings: 0 | 1) => {
  const c = new Canvas(32, 11)
  stamp(c, { x: 0, y: wings }, GUNDE[wings] ?? [], { o: "#f0903a" })
  for (const x of [16, 21, 26]) {
    c.rect(x, 5, 4, 4, INK)
    c.rect(x + 1, 6, 2, 2, "#ffffff")
  }
  return c
}

// Putting it together

type Layers = { body: Canvas; hat: Canvas; head: At }

const LAYERS = new Map<string, Layers>()

const layersOf = (name: string, look: Look): Layers => {
  const known = LAYERS.get(name)
  if (known) return known
  const { body, hat } = bust(look)
  const at = headAt(look, "stand")
  const made = {
    body: doubled(body),
    hat: doubled(hat),
    head: { x: at.x * 2, y: at.y * 2 },
  }
  LAYERS.set(name, made)
  return made
}

const skull = (c: Canvas, { x, y }: At, look: Look, part: Part) => {
  const chin = part.chin ?? 0
  const [skin, shade] = look.skin
  const tone = (row: number, color: string) => part.skin?.(row, color) ?? color
  const long = 14 + chin
  for (let row = 0; row < long; row++) {
    const inset =
      row === 0 || row === long - 1 ? 2 : row === 1 || row === long - 2 ? 1 : 0
    c.hline(
      x + inset,
      y + row,
      16 - inset * 2,
      tone(row, row >= long - 2 ? shade : skin),
    )
    c.hline(x + inset, y + row, 2, tone(row, shade))
  }
  // An ear, and a nose that points at whoever they are talking to.
  c.rect(x + 1, y + 6, 2, 4, tone(7, mix(shade, INK, 0.25)))
  c.rect(x + 1, y + 7, 1, 2, tone(7, skin))
  c.rect(x + 16, y + 7, 1, 3, tone(8, skin))
  c.set(x + 17, y + 8, tone(8, skin))
  c.set(x + 17, y + 9, tone(8, shade))
  c.set(x + 16, y + 10, tone(8, shade))
}

const whiskers = (c: Canvas, { x, y }: At, hair: string, up: number) => {
  const deep = mix(hair, INK, 0.35)
  const pale = mix(hair, "#fff6e0", 0.35)
  c.rect(x + 7, y + 9, 10, 3, hair)
  c.hline(x + 8, y + 8, 8, hair)
  c.hline(x + 9, y + 8, 5, pale)
  c.hline(x + 7, y + 11, 10, deep)
  // The ends tell how things are.
  if (up > 0) {
    c.rect(x + 5, y + 8, 2, 3, hair)
    c.rect(x + 4, y + 6, 2, 3, hair)
    c.rect(x + 17, y + 8, 2, 3, hair)
    c.rect(x + 18, y + 6, 2, 3, hair)
  } else if (up < 0) {
    c.rect(x + 5, y + 10, 3, 5, hair)
    c.vline(x + 5, y + 11, 4, deep)
    c.rect(x + 16, y + 10, 2, 5, hair)
  } else {
    c.rect(x + 5, y + 10, 2, 3, hair)
    c.rect(x + 16, y + 10, 2, 3, hair)
    c.vline(x + 5, y + 11, 2, deep)
  }
}

/** One picture of someone. It is `SIZE` square, and see-through around them. */
export const portrait = (name: string, expression: Expression, t: number) => {
  const look = LOOKS[name]
  if (!look) throw new Error(`No one is called ${name}`)
  const kit = kitOf(look)
  const part = ACTS[expression](t, kit)
  const layers = layersOf(name, look)
  const shift = part.shift ?? 0
  const at = { x: HEAD.x + (part.dx ?? 0), y: HEAD.y + (part.dy ?? 0) + shift }
  const has = (extra: Look["extras"][number]) => look.extras.includes(extra)

  let c = new Canvas(SIZE, SIZE + 16)
  c.blit(layers.body, HEAD.x - layers.head.x, HEAD.y - layers.head.y + shift)
  skull(c, at, look, part)
  const fright = part.fright ?? 0
  const loose =
    look.hat === "slick" || look.hat === "parted" || look.hat === "tufts"
  const hair = look.hair ?? look.hatColors[0]
  if (fright && !loose) {
    // What a hat has pressed flat all night.
    c.rect(at.x + 1, at.y - 1, 14, 2, hair)
    for (let i = 1; i < 15; i += 3)
      c.vline(at.x + i, at.y - Math.min(4, fright), Math.min(4, fright), hair)
  }
  c.blit(
    layers.hat,
    at.x - layers.head.x,
    at.y - layers.head.y - (loose ? 0 : fright),
  )
  if (fright && loose) {
    const bald = look.hat === "tufts"
    for (let i = 0; i < 16; i += 3) {
      if (bald && i > 3) continue
      const tall = Math.min(7, fright + 1 + (i % 2))
      const x = at.x + i - (bald ? 2 : 0)
      const y = at.y - (bald ? -4 : 2)
      c.rect(x, y - tall + 2, 2, tall, look.hatColors[0])
      c.set(x, y - tall + 1, look.hatColors[0])
    }
  }
  if (kit.walrus) whiskers(c, at, hair, part.whiskers ?? 0)
  c = stretched(c, at.y + 13, part.stretch ?? 1)
  withOutline(c)

  if (has("scar")) {
    c.line(at.x + 2, at.y + 7, at.x + 6, at.y + 12, "#fff6ee")
    c.set(at.x + 3, at.y + 10, "#fff6ee")
    c.set(at.x + 5, at.y + 9, "#fff6ee")
  }
  if (has("redNose")) {
    c.ellipse(at.x + 16, at.y + 7, 2, 2, "#e0443a")
    c.set(at.x + 15, at.y + 6, "#ff9a8a")
  }
  if (kit.glasses && expression !== "scheming")
    for (const left of [3, 10]) c.rect(at.x + left, at.y + 3, 6, 6, "#cfeaff")
  part.draw(c, at)
  if (kit.glasses && !["dizzy", "shock", "smitten"].includes(expression)) {
    for (const left of [2, 9]) {
      c.hline(at.x + left + 1, at.y + 2, 6, INK)
      c.hline(at.x + left + 1, at.y + 9, 6, INK)
      c.vline(at.x + left, at.y + 3, 6, INK)
      c.vline(at.x + left + 7, at.y + 3, 6, INK)
    }
    c.hline(at.x, at.y + 4, 2, INK)
  }

  const out = new Canvas(SIZE, SIZE)
  out.blit(c.crop(0, 0, SIZE, WINDOW.y + WINDOW.h), 0, 0)
  const fx = new Canvas(SIZE, SIZE)
  part.after?.(fx, at)
  out.blit(fx.crop(0, 0, SIZE, WINDOW.y + WINDOW.h), 0, 0)
  return out
}

// Behind them

const rays = (
  c: Canvas,
  back: string,
  line: string,
  t: number,
  count: number,
  hole: number,
) => {
  const mid = SIZE / 2
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const dx = x - mid + 0.5
      const dy = y - mid - 3.5
      const turn = (Math.atan2(dy, dx) / (Math.PI * 2) + 1) * count
      const n = Math.floor(turn)
      const jag = ((n * 7 + t * 5) % 11) / 11
      const far = Math.hypot(dx, dy)
      const wide = Math.min(0.75, (far - hole - jag * 5) / 14)
      c.set(x, y, Math.abs((turn % 1) - 0.5) * 2 < wide ? line : back)
    }
}

const tone = (c: Canvas, back: string, dot: string, t: number, slope = 1) => {
  c.rect(0, 0, SIZE, SIZE, back)
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const px = (x + Math.floor(t / 2)) % 4
      const py = y % 4
      const size = (y * slope) / SIZE
      if ((px === 0 && py === 0) || (px === 2 && py === 2)) c.set(x, y, dot)
      if (size > 0.55 && ((px === 1 && py === 0) || (px === 3 && py === 2)))
        c.set(x, y, dot)
    }
}

/** What is behind a face in its frame. The same for everyone. */
export const backdrop = (expression: Expression, t: number) => {
  const c = new Canvas(SIZE, SIZE)
  const two = Math.floor(t / 2)
  switch (expression) {
    case "calm":
      c.rect(0, 0, SIZE, SIZE, "#c9d2e0")
      break
    case "rage":
      rays(c, "#ffc24a", "#e8402a", two, 26, 10)
      break
    case "shock":
      rays(c, "#f6f3ff", "#2a2550", t < 2 ? 0 : two, 30, 9)
      break
    case "tears":
      c.gradient(0, 0, SIZE, SIZE, ["#3f5fa8", "#7fa3dc", "#b9d3f2"])
      for (let x = 1; x < SIZE; x += 3)
        c.vline(x, 0, 14 + ((x * 7) % 13), "#2c4686")
      break
    case "joy":
      tone(c, "#ffe9a8", "#ffd166", t)
      for (const [x, y, r] of [
        [12, 18, 4],
        [36, 14, 5],
        [38, 34, 3],
        [10, 36, 5],
      ] as const)
        c.ellipse(x, y + wave(t, 24, 1, x), r, r, "#fff6d8")
      break
    case "smug":
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++)
          c.set(x, y, (x + y + two) % 12 < 6 ? "#8f7fc9" : "#a797dc")
      break
    case "nervous":
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          const bend = x + Math.round(Math.sin((y + t) / 3.82) * 2)
          c.set(x, y, (bend + 96) % 8 < 4 ? "#8f9fca" : "#a9b7da")
        }
      break
    case "dizzy":
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          const dx = x - 23.5
          const dy = y - 27.5
          const arm =
            Math.hypot(dx, dy) / 9 - Math.atan2(dy, dx) / (Math.PI * 2)
          c.set(
            x,
            y,
            (((arm - t / 24) % 1) + 1) % 1 < 0.5 ? "#ffb066" : "#ffcf8f",
          )
        }
      break
    case "deadpan":
      c.rect(0, 0, SIZE, SIZE, "#d6d2c8")
      for (let y = 34; y < SIZE; y += 3) c.hline(0, y, SIZE, "#bdb8ac")
      break
    case "asleep":
      c.gradient(0, 0, SIZE, SIZE, ["#1b2450", "#33427f", "#5b69a8"])
      for (const [x, y] of [
        [12, 16],
        [34, 14],
        [37, 24],
        [10, 27],
      ] as const)
        c.set(x, y, (t + x) % 12 < 8 ? "#ffffff" : "#8c98cf")
      break
    case "scheming":
      c.rect(0, 0, SIZE, SIZE, "#3a1430")
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          const flame =
            26 +
            Math.sin(x / 2.6 + t * 0.785) * 3 +
            Math.sin(x / 1.4 - t * 0.524) * 2
          if (y > flame + 8) c.set(x, y, "#b03050")
          else if (y > flame) c.set(x, y, "#6e1f45")
        }
      break
    case "smitten":
      tone(c, "#ffc4d6", "#ff9dbb", t)
      break
    case "eureka":
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          const turn = Math.atan2(y - 27.5, x - 23.5) / (Math.PI * 2) + 1
          const on = (turn * 12 + t / 12) % 1 < 0.5
          c.set(x, y, t < 4 ? "#7f8aa6" : on ? "#ffe98a" : "#ffc93c")
        }
      break
    case "spent":
      c.gradient(0, 0, SIZE, SIZE, ["#6f7488", "#9a9fb0", "#bfc3cf"])
      break
  }
  return c
}
