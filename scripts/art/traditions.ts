import { Canvas, type Frame } from "./canvas.ts"
import { P } from "./palette.ts"
import { withOutline } from "./people.ts"

const LEAF = "#4f8a3c"
const LEAF_DARK = "#3a6b2c"
const LEAF_LIGHT = "#7cb35a"
const FLOWERS = ["#f2d34a", "#4f7fd8", "#f4f1ea", "#e87aa8"] as const

const make = (
  w: number,
  h: number,
  draw: (c: Canvas) => void,
  outlined = true,
) => {
  const c = new Canvas(w, h)
  draw(c)
  return outlined ? withOutline(c) : c
}

const leafy = (c: Canvas, x: number, y: number) => {
  c.set(x, y, (x * 3 + y * 5) % 4 === 0 ? LEAF_LIGHT : LEAF)
  if ((x + y * 2) % 5 === 0) c.set(x, y, LEAF_DARK)
}

const wreath = (c: Canvas, cx: number, cy: number, r: number) => {
  c.vline(cx, cy - r - 3, 3, "#c9b98a")
  for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 2
    for (const radius of [r, r - 1])
      leafy(
        c,
        Math.round(cx + Math.cos(t) * radius),
        Math.round(cy + Math.sin(t) * radius),
      )
  }
  FLOWERS.forEach((color, index) => {
    const t = (index / FLOWERS.length) * Math.PI * 2 + 0.4
    c.set(
      Math.round(cx + Math.cos(t) * r),
      Math.round(cy + Math.sin(t) * r),
      color,
    )
  })
}

const maypole = make(27, 64, (c) => {
  for (let y = 3; y < 64; y++) {
    leafy(c, 13, y)
    leafy(c, 14, y)
    if (y % 6 === 0) c.set(12, y, LEAF)
    if (y % 6 === 3) c.set(15, y, LEAF)
  }
  for (let x = 3; x <= 23; x++) {
    leafy(c, x, 13)
    leafy(c, x, 14)
  }
  wreath(c, 4, 22, 5)
  wreath(c, 22, 22, 5)
  for (let y = 0; y < 4; y++) for (let x = 12; x <= 15; x++) leafy(c, x, y)
  c.set(13, 0, FLOWERS[0])
  for (let y = 15; y < 26; y++) {
    c.set(12 - ((y >> 1) % 2), y, "#4f7fd8")
    c.set(15 + ((y >> 1) % 2), y, "#f2d34a")
  }
  for (let x = 9; x <= 18; x++) leafy(c, x, 63)
  for (let x = 10; x <= 17; x++) leafy(c, x, 62)
  c.set(11, 60, FLOWERS[3])
  c.set(16, 61, FLOWERS[2])
})

const crown = make(
  9,
  3,
  (c) => {
    c.hline(0, 1, 9, LEAF)
    c.hline(1, 2, 7, LEAF_DARK)
    FLOWERS.forEach((color, index) => c.set(1 + index * 2, 0, color))
    c.set(8, 1, FLOWERS[0])
  },
  false,
)

const lantern = make(7, 8, (c) => {
  c.set(3, 0, "#3a2a1a")
  c.ellipse(3, 4, 3, 3, "#f4b23c")
  c.vline(0, 3, 3, "#d9862a")
  c.set(2, 3, "#8a4a1a")
  c.set(4, 3, "#8a4a1a")
  c.hline(2, 6, 3, "#8a4a1a")
  c.set(1, 5, "#8a4a1a")
  c.set(5, 5, "#8a4a1a")
})

const crayfish = make(9, 5, (c) => {
  c.rect(2, 2, 5, 2, "#d8433a")
  c.hline(3, 1, 3, "#e8665a")
  c.rect(7, 2, 2, 1, "#b8332a")
  c.set(0, 1, "#d8433a")
  c.set(1, 2, "#d8433a")
  c.set(0, 3, "#d8433a")
  c.set(1, 3, "#b8332a")
  c.set(3, 4, "#b8332a")
  c.set(5, 4, "#b8332a")
})

const julgran = make(15, 24, (c) => {
  const tiers: [number, number, number][] = [
    [3, 8, 4],
    [8, 14, 6],
    [13, 20, 7],
  ]
  for (const [top, bottom, half] of tiers)
    for (let y = top; y < bottom; y++) {
      const w = Math.round(((y - top + 1) / (bottom - top)) * half)
      for (let x = 7 - w; x <= 7 + w; x++)
        c.set(x, y, (x + y) % 5 === 0 ? "#4f9a52" : "#2f6b3a")
    }
  c.map(6, 0, [".y.", "yyy", ".y."], { y: "#ffd84a" })
  const balls: [number, number, string][] = [
    [6, 6, "#d8433a"],
    [9, 10, "#ffd84a"],
    [4, 12, "#4f7fd8"],
    [10, 16, "#d8433a"],
    [3, 18, "#ffd84a"],
    [7, 15, "#f4f1ea"],
  ]
  for (const [x, y, color] of balls) c.set(x, y, color)
  c.rect(6, 20, 3, 1, "#6b4426")
  c.rect(4, 21, 7, 3, "#b8332a")
  c.hline(4, 21, 7, "#d8433a")
})

const adventStar = make(
  9,
  9,
  (c) => {
    c.map(
      0,
      0,
      [
        "....a....",
        "...aba...",
        ".aabbbaa.",
        "..abbba..",
        "aabbcbbaa",
        "..abbba..",
        ".aabbbaa.",
        "...aba...",
        "....a....",
      ],
      { a: "#f2c060", b: "#ffe8a8", c: "#fff8e0" },
    )
  },
  false,
)

const bonfire = (frame: number) =>
  make(
    20,
    14,
    (c) => {
      c.map(
        0,
        10,
        [
          "....aaaaaaaa......",
          "..aabbbbbbbbaaa...",
          "aabbbbbcbbbbbbbaaa",
          "bbbbbbbbbbbbbbbbbbbb",
        ],
        { a: "#5a5e66", b: "#3e424a", c: "#6e737c" },
      )
      c.rect(5, 9, 10, 2, "#4a2e1a")
      c.line(5, 10, 14, 7, "#6b4426")
      c.line(5, 7, 14, 10, "#6b4426")
      const heights = [
        [3, 6, 8, 5, 7, 4],
        [4, 8, 6, 7, 5, 3],
        [2, 7, 7, 8, 4, 5],
      ][frame] ?? [3, 6, 8, 5, 7, 4]
      heights.forEach((h, index) => {
        const x = 7 + index
        for (let y = 0; y < h; y++) {
          const color = y < 2 ? P.fireHot : y < h - 2 ? "#ff9a3a" : "#ffd76a"
          c.set(x, 8 - y, color)
        }
      })
      c.set(9 + (frame % 3), 0, "#ffd76a")
    },
    false,
  )

const procession = (frame: number) =>
  make(
    24,
    6,
    (c) => {
      for (let index = 0; index < 5; index++) {
        const x = index * 5
        const bob = (index + frame) % 2
        c.rect(x, 2 + bob, 2, 4 - bob, "#f4f1ea")
        c.set(x, 1 + bob, "#ffd76a")
        if (index === 0) c.set(x + 1, 1 + bob, "#ffd76a")
      }
    },
    false,
  )

export const traditionFrames = (): Frame[] => [
  { canvas: adventStar, name: "advent_star" },
  { canvas: bonfire(0), name: "bonfire_0" },
  { canvas: bonfire(1), name: "bonfire_1" },
  { canvas: bonfire(2), name: "bonfire_2" },
  { canvas: crayfish, name: "crayfish" },
  { canvas: crown, name: "crown" },
  { canvas: julgran, name: "julgran" },
  { canvas: lantern, name: "lantern" },
  { canvas: maypole, name: "maypole" },
  { canvas: procession(0), name: "procession_0" },
  { canvas: procession(1), name: "procession_1" },
]
