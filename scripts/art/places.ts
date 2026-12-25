import { Canvas, type Frame } from "./canvas.ts"
import { mix, P, SKIES } from "./palette.ts"

/**
 * The places that are only seen in the scenes before the end card. The floor
 * is at `FLOOR`, and what is told has to be within 50 pixels of it, since a
 * phone on its side shows no more.
 */
const W = 200
const H = 156
const FLOOR = 110

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

const place = (draw: (c: Canvas) => void, w = W, h = H) => {
  const c = new Canvas(w, h)
  draw(c)
  return c
}

const FONT: Record<string, string[]> = {
  C: [".aa", "a..", "a..", "a..", ".aa"],
  H: ["a.a", "a.a", "aaa", "a.a", "a.a"],
  K: ["a.a", "a.a", "aa.", "a.a", "a.a"],
  L: ["a..", "a..", "a..", "a..", "aaa"],
  M: ["a.a", "aaa", "aaa", "a.a", "a.a"],
  O: ["aaa", "a.a", "a.a", "a.a", "aaa"],
  S: [".aa", "a..", ".a.", "..a", "aa."],
  T: ["aaa", ".a.", ".a.", ".a.", ".a."],
}

const text = (c: Canvas, x: number, y: number, value: string, color: string) =>
  [...value].forEach((char, index) =>
    c.map(x + index * 4, y, FONT[char] ?? [], { a: color }),
  )

const nightSky = (c: Canvas, h: number, seed: number) => {
  c.gradient(0, 0, W, h, [...SKIES.night])
  const random = rng(seed)
  for (let star = 0; star < 34; star++)
    c.set(
      random() * W,
      random() * h * 0.7,
      random() > 0.7 ? "#e8ecff" : "#7f8cb8",
    )
}

/** Houses against the sky, with someone still up here and there. */
const houses = (c: Canvas, base: number, low: number, seed: number) => {
  const random = rng(seed)
  for (let x = -4; x < W;) {
    const w = 12 + Math.floor(random() * 16)
    const h = low + Math.floor(random() * low)
    const color = random() > 0.5 ? P.skyline : P.skylineDark
    c.rect(x, base - h, w, h, color)
    c.hline(x, base - h, w, P.skylineLight)
    for (let y = base - h + 3; y < base - 3; y += 4)
      for (let wx = x + 2; wx < x + w - 2; wx += 4)
        if (random() > 0.75)
          c.set(wx, y, random() > 0.4 ? "#e8b865" : "#f6dca0")
    x += w
  }
}

const snowy = (c: Canvas, x: number, y: number, w: number) => {
  c.hline(x, y, w, "#f4f6f8")
  for (let dx = 0; dx < w; dx += 3) c.set(x + dx, y + 1, "#c9dde7")
}

/** Light that falls from a lamp, wider the further down it gets. */
const beam = (
  c: Canvas,
  x: number,
  top: number,
  bottom: number,
  spread: number,
  color: string,
) => {
  for (let y = top; y < bottom; y++) {
    const half = 3 + Math.round(((y - top) / (bottom - top)) * spread)
    c.hline(x - half, y, half * 2 + 1, color)
  }
}

const station = place((c) => {
  nightSky(c, 80, 21)
  houses(c, 92, 12, 5)
  c.rect(0, 88, W, H - 88, "#10162a")
  c.hline(0, 100, W, "#4a5270")
  c.hline(0, 104, W, "#4a5270")
})

const PILLARS = [22, 176]

const platform = place((c) => {
  // The roof over the platform, with snow on it and icicles along the edge.
  c.rect(0, 18, W, 7, "#2c2a38")
  c.hline(0, 24, W, "#14121c")
  snowy(c, 0, 16, W)
  c.hline(0, 17, W, "#dfeaf2")
  for (let x = 5; x < W; x += 9) c.vline(x, 25, 1 + (x % 4), "#c9e4f2")
  for (const x of PILLARS) {
    c.rect(x, 25, 4, FLOOR - 21, "#2e4a40")
    c.vline(x, 25, FLOOR - 21, "#4c7565")
    c.rect(x - 2, FLOOR, 8, 4, "#22382f")
    c.line(x - 6, 25, x, 33, "#2e4a40")
    c.line(x + 9, 25, x + 3, 33, "#2e4a40")
  }
  // The sign and the clock hang from the roof.
  c.vline(76, 25, 4, "#14121c")
  c.vline(124, 25, 4, "#14121c")
  c.rect(72, 29, 57, 11, "#f4f1e8")
  c.rect(73, 30, 55, 9, P.navy)
  text(c, 79, 32, "STOCKHOLM C", "#f4f1e8")
  c.vline(46, 25, 3, "#14121c")
  c.ellipse(46, 34, 6, 6, "#14121c")
  c.ellipse(46, 34, 5, 5, "#fff3cf")
  c.vline(46, 31, 4, P.outline)
  c.hline(46, 34, 3, P.outline)
  for (const x of [32, 152]) {
    c.vline(x, 25, 3, "#14121c")
    c.rect(x - 3, 28, 7, 2, "#3a3c48")
    c.hline(x - 2, 30, 5, "#fff0b8")
    beam(c, x, 31, FLOOR + 6, 20, "#ffd98a12")
  }
  // The platform itself.
  c.rect(0, FLOOR - 2, W, H - FLOOR + 2, "#5a5c6a")
  c.hline(0, FLOOR - 2, W, "#a9adb8")
  c.hline(0, FLOOR + 2, W, "#d9c27a")
  for (let y = FLOOR + 10; y < H; y += 11) c.hline(0, y, W, "#454755")
  for (let y = FLOOR + 3, row = 0; y < H; y += 11, row++)
    for (let x = row % 2 ? 8 : 20; x < W; x += 26) c.vline(x, y, 7, "#454755")
  const random = rng(9)
  for (let drift = 0; drift < 16; drift++) {
    const x = random() * W
    const y = FLOOR + 5 + random() * (H - FLOOR - 7)
    const w = 6 + Math.floor(random() * 16)
    c.hline(x, y, w, "#dfeaf2")
    c.hline(x + 2, y - 1, w - 4, "#f4f6f8")
  }
  // A trunk that nobody has come for.
  c.rect(134, FLOOR + 2, 16, 10, "#7a4a2c")
  c.hline(134, FLOOR + 2, 16, "#a06c3e")
  c.vline(138, FLOOR + 2, 10, P.brass)
  c.vline(145, FLOOR + 2, 10, P.brass)
  c.hline(140, FLOOR + 1, 4, "#4a2c18")
})

const CAR = { h: 58, w: 236 }
const WINDOWS = Array.from({ length: 8 }, (_, index) => 18 + index * 26)

/** The inside of the carriage, as seen through the windows. */
const carriageInside = place(
  (c) => {
    c.rect(6, 12, CAR.w - 12, 30, "#d89a50")
    c.rect(6, 12, CAR.w - 12, 4, "#ffdf9a")
    c.dither(6, 16, CAR.w - 12, 5, "#ffdf9a", "#d89a50", 0.6)
    for (const x of WINDOWS) c.rect(x - 4, 22, 6, 20, "#7d3a34")
  },
  CAR.w,
  CAR.h,
)

const carriage = place(
  (c) => {
    c.rect(2, 6, CAR.w - 4, 42, "#6e3c26")
    c.rect(0, 2, CAR.w, 5, "#3a3c48")
    c.hline(4, 1, CAR.w - 8, "#4c4e5c")
    snowy(c, 5, 0, CAR.w - 10)
    c.hline(2, 9, CAR.w - 4, "#8d5234")
    c.hline(2, 34, CAR.w - 4, P.brass)
    c.hline(2, 46, CAR.w - 4, "#43231a")
    for (let x = 5; x < CAR.w - 4; x += 6) c.vline(x, 35, 11, "#5c301e")
    for (const x of WINDOWS) {
      c.rect(x - 1, 12, 20, 20, "#43231a")
      c.hline(x - 1, 32, 20, "#a06c3e")
      for (let y = 13; y < 31; y++)
        for (let dx = 0; dx < 18; dx++) c.erase(x + dx, y)
      c.line(x + 12, 14, x + 9, 17, "#fff6e055")
      c.line(x + 15, 14, x + 9, 20, "#fff6e055")
    }
    c.rect(4, 48, CAR.w - 8, 3, "#1a1c24")
    for (const x of [16, 34, 196, 214]) {
      c.ellipse(x, 52, 5, 5, "#14161c")
      c.ellipse(x, 52, 3, 3, "#4a4c58")
      c.set(x, 52, P.steelLight)
    }
  },
  CAR.w,
  CAR.h,
)

const office = place((c) => {
  c.rect(0, 0, W, 72, "#7d8a6c")
  c.rect(0, 0, W, 26, "#69765a")
  c.dither(0, 26, W, 8, "#69765a", "#7d8a6c", 0.5)
  c.rect(0, 72, W, FLOOR - 72, "#5c4632")
  c.hline(0, 72, W, "#8a6a4a")
  for (let x = 6; x < W; x += 14) c.vline(x, 74, FLOOR - 74, "#4c3928")
  c.rect(0, FLOOR, W, H - FLOOR, "#6e4a2e")
  c.hline(0, FLOOR, W, "#3a2818")
  for (let y = FLOOR + 6; y < H; y += 8) c.hline(0, y, W, "#573923")
  // Snow outside.
  c.rect(42, 34, 32, 34, "#e4dcc4")
  c.rect(44, 36, 28, 30, "#1a2544")
  for (const [x, y] of [
    [48, 40],
    [57, 45],
    [66, 39],
    [51, 53],
    [62, 57],
    [69, 50],
  ] as const)
    c.set(x, y, "#f4f6f8")
  c.vline(58, 36, 30, "#e4dcc4")
  c.hline(44, 50, 28, "#e4dcc4")
  snowy(c, 44, 64, 28)
  // A notice board.
  c.rect(128, 38, 34, 24, "#8a5f38")
  c.rect(130, 40, 30, 20, "#b98a58")
  for (const [x, y, w, h] of [
    [132, 42, 8, 9],
    [143, 43, 7, 6],
    [152, 42, 6, 11],
    [141, 52, 9, 6],
  ] as const) {
    c.rect(x, y, w, h, P.white)
    c.hline(x + 1, y + 2, w - 2, "#9a95a0")
    c.hline(x + 1, y + 4, w - 3, "#9a95a0")
    c.set(x + w / 2, y, P.red)
  }
  // The clock, and the cabinet where everything ends up.
  c.ellipse(100, 44, 7, 7, "#3a2818")
  c.ellipse(100, 44, 6, 6, "#f4f1e8")
  c.vline(100, 40, 5, P.outline)
  c.hline(100, 44, 4, P.outline)
  c.rect(148, 70, 24, FLOOR - 70, "#4f5a66")
  c.vline(148, 70, FLOOR - 70, "#6a7684")
  for (const y of [72, 85, 98]) {
    c.rect(150, y, 20, 11, "#5d6976")
    c.hline(150, y, 20, "#7d8a98")
    c.hline(157, y + 5, 6, P.brass)
  }
  c.vline(34, 66, FLOOR - 66, "#3a2818")
  c.hline(30, 67, 9, "#3a2818")
  c.rect(31, 69, 6, 22, "#1e2c4c")
})

const DESK_Y = 92

const desk = place((c) => {
  c.rect(62, DESK_Y, 76, 4, "#a06c3e")
  c.hline(62, DESK_Y, 76, "#c99458")
  c.rect(65, DESK_Y + 4, 70, FLOOR + 4 - DESK_Y, "#7a4a2c")
  c.hline(65, DESK_Y + 4, 70, "#4c2c1a")
  for (const x of [68, 112]) {
    c.rect(x, DESK_Y + 7, 20, 12, "#8d5a38")
    c.hline(x + 7, DESK_Y + 12, 6, P.brass)
  }
  // The papers, the ink, and a lamp with a green shade.
  c.rect(100, DESK_Y - 1, 14, 2, P.white)
  c.rect(98, DESK_Y - 2, 12, 1, P.whiteShade)
  c.rect(118, DESK_Y - 4, 4, 4, "#1c2a50")
  c.vline(121, DESK_Y - 9, 6, "#e8e1d0")
  c.vline(76, DESK_Y - 13, 13, P.brass)
  c.hline(73, DESK_Y - 1, 7, P.brass)
  c.rect(70, DESK_Y - 18, 14, 5, "#2f7a55")
  c.hline(71, DESK_Y - 18, 11, "#59b083")
  c.hline(71, DESK_Y - 13, 12, "#fff0b8")
  beam(c, 77, DESK_Y - 12, DESK_Y, 12, "#ffe9a030")
})

/** The bay at night. It is `open` where the boats go across. */
const bay = (open: boolean) =>
  place((c) => {
    nightSky(c, 74, 33)
    c.ellipse(158, 22, 6, 6, "#f2ecd8")
    c.ellipse(161, 20, 5, 5, "#101833")
    houses(c, 74, 5, 17)
    c.rect(0, 72, W, 4, "#121830")
    // Trees on the far side.
    const random = rng(4)
    for (let x = 0; x < W; x += 3)
      c.vline(x, 70 - Math.floor(random() * 5), 7, "#141b34")
    const [far, near] = open ? ["#1b2949", "#131b33"] : ["#6f8fae", "#a9c4d6"]
    c.gradient(0, 76, W, H - 76, [far, near, near])
    for (let streak = 0; streak < 90; streak++) {
      const y = 78 + Math.floor(random() * (H - 80))
      const w = 3 + Math.floor((random() * (y - 60)) / 5)
      const tone = open
        ? random() > 0.7
          ? "#4f6a9c"
          : "#24365f"
        : random() > 0.5
          ? "#dcebf2"
          : "#8fb0c8"
      c.hline(random() * W, y, w, tone)
    }
    if (open) {
      // The edges of the ice, on the way out and on the far side.
      c.rect(0, 76, W, 3, "#8fb0c8")
      c.hline(0, 79, W, "#37547a")
      for (let x = 0; x < W; x++) {
        const y = 134 + Math.round(Math.sin(x * 0.09) * 3 + Math.sin(x * 0.3))
        c.vline(x, y, H - y, "#a9c4d6")
        c.vline(x, y, 2, "#e6f2f6")
        c.set(x, y - 1, "#37547a")
      }
      for (const [x, y, w] of [
        [18, 122, 14],
        [92, 127, 10],
        [160, 120, 17],
        [128, 90, 9],
      ] as const) {
        c.hline(x + 1, y, w - 2, "#e6f2f6")
        c.rect(x, y + 1, w, 2, "#94b5cb")
        c.hline(x + 1, y + 3, w - 2, "#37547a")
      }
    }
  })

const boat = place(
  (c) => {
    for (let row = 0; row < 11; row++) {
      const inset = Math.round((row / 10) ** 2 * 8)
      const color =
        row === 0 ? "#c99458" : row % 4 === 3 ? "#5c3820" : "#7d4f2e"
      c.hline(inset, row + 1, 60 - inset * 2, color)
    }
    c.hline(0, 1, 60, P.outline)
    c.hline(1, 2, 58, "#d8a870")
    c.hline(8, 12, 44, P.outline)
    c.hline(4, 13, 52, "#4f6a9c")
    c.hline(12, 14, 30, "#8fb0d8")
  },
  60,
  16,
)

/** The oar, back, down in the water, and on its way again. */
const oar = (frame: number) =>
  place(
    (c) => {
      const [x, y] = (
        [
          [4, 14],
          [16, 19],
          [26, 13],
        ] as const
      )[frame] ?? [4, 14]
      c.line(15, 3, x, y, P.outline)
      c.line(15, 2, x, y - 1, "#d8a870")
      c.rect(x - 1, y - 1, 4, 3, "#c99458")
      if (frame === 1) c.hline(x - 4, y + 2, 10, "#cfe2ee")
    },
    32,
    24,
  )

/** A man in a hat and a long coat, with the light on the side at `lit`. */
const stranger = (c: Canvas, x: number, lit: -1 | 1) => {
  const coat = "#17151f"
  const top = FLOOR - 24
  c.rect(x + 1, top, 10, 21, coat)
  c.rect(x, top + 1, 12, 14, coat)
  c.rect(x + 2, FLOOR - 3, 3, 4, "#0d0b12")
  c.rect(x + 7, FLOOR - 3, 3, 4, "#0d0b12")
  c.rect(x + 3, top - 6, 6, 6, "#8a6450")
  c.rect(lit > 0 ? x + 3 : x + 6, top - 6, 3, 6, "#4e3834")
  c.hline(x, top - 7, 12, coat)
  c.rect(x + 2, top - 11, 8, 4, coat)
  c.hline(x + 2, top - 8, 8, "#6e3a34")
  c.vline(lit > 0 ? x + 11 : x, top + 2, 12, "#5a4a56")
}

const salon = place((c) => {
  c.rect(0, 0, W, FLOOR, "#3a2430")
  for (let x = 0; x < W; x += 10) {
    c.vline(x, 0, FLOOR, "#452c39")
    for (let y = (x / 10) % 2 ? 6 : 12; y < 78; y += 12)
      c.map(x + 4, y, [".a.", "aba", ".a."], { a: "#523544", b: "#7a5444" })
  }
  c.rect(0, 80, W, FLOOR - 80, "#2c1a20")
  c.hline(0, 80, W, "#5a3a34")
  c.rect(0, FLOOR, W, H - FLOOR, "#241820")
  c.rect(30, FLOOR + 8, 140, 30, "#5a2430")
  c.rect(33, FLOOR + 11, 134, 24, "#6e2e3a")
  // The curtains are drawn, all but a crack.
  c.rect(22, 30, 32, 54, "#4c1f2c")
  for (let x = 24; x < 54; x += 4) c.vline(x, 32, 52, "#662c3a")
  c.vline(38, 34, 48, "#8fa3d0")
  c.hline(19, 29, 38, P.brass)
  // Someone in a gilded frame, looking on.
  c.rect(142, 34, 26, 30, P.brassDark)
  c.rect(144, 36, 22, 26, "#1f2a26")
  c.rect(151, 42, 8, 9, "#a87a5c")
  c.rect(148, 51, 14, 11, "#2b3d66")
  c.hline(152, 47, 6, "#d9d3c6")
  stranger(c, 50, 1)
  stranger(c, 138, -1)
  beam(c, 100, 42, FLOOR, 34, "#ffdf9a1c")
  // The chair that Kallfors sits on, with its back to the left.
  c.rect(90, 83, 2, FLOOR + 1 - 83, "#5c3420")
  c.vline(90, 83, FLOOR + 1 - 83, "#8a5434")
  c.rect(90, 101, 18, 3, "#8a5434")
  c.hline(90, 101, 18, "#d39a62")
  c.rect(105, 104, 2, FLOOR + 1 - 104, "#5c3420")
})

const table = place((c) => {
  c.vline(100, 0, 34, "#14121c")
  c.rect(92, 34, 17, 5, "#1f4a3c")
  c.hline(94, 33, 13, "#3f8a6c")
  c.hline(93, 39, 15, "#fff3c4")
  c.rect(70, 94, 62, 3, "#8a5434")
  c.hline(70, 94, 62, "#d39a62")
  c.rect(76, 97, 4, FLOOR + 5 - 97, "#5c3420")
  c.rect(122, 97, 4, FLOOR + 5 - 97, "#5c3420")
  // A glass of tea in a silver holder, and a stack of blank paper.
  c.rect(82, 88, 5, 6, "#c9ced8")
  c.rect(83, 87, 3, 2, "#c8743a")
  c.set(87, 90, "#c9ced8")
  c.rect(110, 92, 12, 2, P.white)
  c.hline(110, 93, 12, mix(P.white, P.outline, 0.25))
})

export const placeFrames = (): Frame[] => [
  { canvas: station, name: "place_station" },
  { canvas: platform, name: "place_station_front" },
  { canvas: carriageInside, name: "carriage_inside" },
  { canvas: carriage, name: "carriage" },
  { canvas: office, name: "place_office" },
  { canvas: desk, name: "place_office_front" },
  { canvas: bay(false), name: "place_ice" },
  { canvas: bay(true), name: "place_bay" },
  { canvas: boat, name: "rowboat" },
  ...[0, 1, 2].map((frame) => ({ canvas: oar(frame), name: `oar_${frame}` })),
  { canvas: salon, name: "place_salon" },
  { canvas: table, name: "place_salon_front" },
]
