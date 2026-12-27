import { Canvas, type Frame } from "./canvas.ts"
import { P } from "./palette.ts"
import { withOutline } from "./people.ts"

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

const log = (c: Canvas, x: number, y: number) => {
  c.rect(x, y, 6, 3, P.deckDark)
  c.hline(x, y, 6, P.deck)
  c.rect(x + 5, y, 2, 3, P.deckLight)
  c.set(x + 6, y + 1, P.deckDark)
}

const logs = make(12, 7, (c) => {
  log(c, 0, 4)
  log(c, 5, 4)
  log(c, 2, 1)
})

const softGlow = (w: number, h: number, color: string, power = 1.6) => {
  const c = new Canvas(w, h)
  const cx = (w - 1) / 2
  const cy = (h - 1) / 2
  const [r, g, b] = [1, 3, 5].map((i) =>
    Number.parseInt(color.slice(i, i + 2), 16),
  )
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = Math.hypot((x - cx) / (w / 2), (y - cy) / (h / 2))
      if (d >= 1) continue
      const a = Math.round((1 - d) ** power * 255)
      const i = (y * w + x) * 4
      c.data[i] = r ?? 0
      c.data[i + 1] = g ?? 0
      c.data[i + 2] = b ?? 0
      c.data[i + 3] = a
    }
  return c
}

const cloud = (w: number, h: number, seed: number) =>
  make(
    w,
    h,
    (c) => {
      const blobs = [
        [0.3, 0.6, 0.3],
        [0.55, 0.45, 0.35],
        [0.75, 0.62, 0.25],
        [0.45, 0.7, 0.28],
      ]
      for (const [bx, by, br] of blobs) {
        const r = (br ?? 0.3) * w * (0.9 + (seed % 3) * 0.05)
        c.ellipse(
          Math.round((bx ?? 0) * w),
          Math.round((by ?? 0) * h),
          Math.round(r),
          Math.round(r * 0.75),
          "#f4f1e8",
        )
      }
      for (let x = 0; x < w; x++)
        for (let y = Math.floor(h * 0.65); y < h; y++)
          if (c.get(x, y) > 0) c.set(x, y, "#d8d4cc")
    },
    false,
  )

const fireFrame = (frame: number) =>
  make(
    10,
    6,
    (c) => {
      c.rect(0, 0, 10, 6, "#3a1a10")
      const tips =
        [
          [1, 3, 5, 7, 8],
          [2, 4, 5, 6, 8],
          [1, 2, 4, 6, 8],
        ][frame] ?? []
      for (const x of tips) {
        c.vline(x, 1, 5, P.fireRed)
        c.vline(x, 2, 4, P.fire)
        c.vline(x, 4, 2, P.fireHot)
      }
      c.hline(0, 5, 10, P.fire)
    },
    false,
  )

const tell = (frame: number) =>
  make(7, 13, (c) => {
    const body = frame === 0 ? "#ff4a3a" : "#ffd23a"
    c.rect(2, 0, 3, 8, body)
    c.rect(1, 1, 5, 5, body)
    c.rect(2, 10, 3, 3, body)
    c.vline(2, 1, 5, "#ffffff")
  })

const star = make(9, 9, (c) => {
  c.vline(4, 0, 9, "#ffd23a")
  c.hline(0, 4, 9, "#ffd23a")
  c.rect(2, 2, 5, 5, "#ffd23a")
  c.set(4, 4, "#ffffff")
  c.set(3, 3, "#fff3b0")
})

const heart = make(7, 6, (c) => {
  c.map(
    0,
    0,
    [".aa.aa.", "abbaaaa", "aaaaaaa", ".aaaaa.", "..aaa..", "...a..."],
    {
      a: "#ff6f91",
      b: "#ffd0dc",
    },
  )
})

const note = make(5, 7, (c) => {
  c.map(0, 0, ["..aaa", "..a.a", "..a.a", "..a..", "aaa..", "aaa..", ".a..."], {
    a: P.amberGlow,
  })
})

const drop = make(5, 7, (c) => {
  c.map(0, 0, ["..a..", ".aab.", ".aab.", "aaaab", "acaab", "aaaab", ".bbb."], {
    a: "#8fd0ff",
    b: "#4f97d8",
    c: "#ffffff",
  })
})

const ladle = make(11, 5, (c) => {
  c.hline(0, 1, 7, P.interiorDeep)
  c.rect(7, 0, 4, 4, P.steelLight)
  c.hline(7, 3, 4, P.steel)
})

const splash = (frame: number) =>
  make(
    20,
    14,
    (c) => {
      const water = "#bfe4ff"
      const foam = "#ffffff"
      const spreads =
        [
          [
            [9, 10],
            [10, 8],
            [8, 9],
            [11, 11],
          ],
          [
            [6, 6],
            [9, 3],
            [12, 5],
            [14, 8],
            [4, 9],
            [10, 9],
          ],
          [
            [3, 4],
            [8, 1],
            [13, 2],
            [16, 6],
            [1, 8],
            [18, 10],
          ],
          [
            [1, 9],
            [5, 7],
            [14, 7],
            [18, 11],
          ],
        ][frame] ?? []
      for (const [x, y] of spreads) {
        c.rect(x ?? 0, y ?? 0, 2, 2, water)
        c.set(x ?? 0, y ?? 0, foam)
      }
      c.hline(4 - frame, 12, 12 + frame * 2, foam)
      c.hline(5 - frame, 13, 10 + frame * 2, water)
    },
    false,
  )

const ripple = (frame: number) =>
  make(
    16,
    3,
    (c) => {
      const w = 10 + frame * 4
      const x = Math.floor((16 - w) / 2)
      c.hline(x, 1, w, "#9fc8f0")
      c.hline(x + 2, 0, w - 4, "#6f9ad0")
      c.set(x, 2, "#6f9ad0")
      c.set(x + w - 1, 2, "#6f9ad0")
    },
    false,
  )

const gramophone = (frame: number) =>
  make(13, 15, (c) => {
    c.rect(1, 10, 9, 4, P.interiorDark)
    c.hline(1, 10, 9, P.interiorLight)
    c.rect(2, 9, 7, 1, P.outline)
    c.vline(6, 4, 5, P.brassDark)
    const top = frame === 0 ? 0 : 1
    c.map(
      5,
      top,
      ["....aaa", "..abbba", ".abbbba", "abbbcba", ".abbba.", "..aaa.."],
      {
        a: P.brassDark,
        b: P.brass,
        c: P.outline,
      },
    )
    c.rect(9, 12, 2, 1, P.brass)
  })

const sausage = make(10, 5, (c) => {
  c.rect(1, 1, 8, 3, "#b8562e")
  c.hline(1, 1, 8, "#d8774a")
  c.set(0, 2, "#8a3a1e")
  c.set(9, 2, "#8a3a1e")
  c.set(3, 2, "#5a2210")
  c.set(6, 2, "#5a2210")
})

const stink = (frame: number) =>
  make(
    12,
    10,
    (c) => {
      const color = "#9bbf5a99"
      const offset = frame
      c.ellipse(4, 6 - offset, 3, 2, color)
      c.ellipse(7, 4 - offset, 3, 2, color)
      c.set(3, 5 - offset, "#c8e08a99")
    },
    false,
  )

const bottle = make(3, 8, (c) => {
  c.rect(0, 3, 3, 5, P.beerGlass)
  c.rect(1, 0, 1, 3, P.beerBrown)
  c.set(0, 4, "#e0a050")
  c.hline(0, 5, 3, "#e8d8a0")
})

/** The sawn end of a log, so that a stack of them can't pass for bricks. */
const logEnd = (c: Canvas, x: number, y: number, birch: boolean) => {
  c.map(x, y, [".bbb.", "bwwwd", "bwowd", "bwwrd", ".ddd."], {
    b: birch ? "#e4ddcc" : "#7a5030",
    d: birch ? "#8f897c" : "#432a1a",
    o: "#a06a38",
    r: "#cf9c5c",
    w: "#ecc78a",
  })
}

const woodpile = (count: number) =>
  make(24, 20, (c) => {
    c.rect(0, 2, 24, 2, P.mintDark)
    c.hline(0, 1, 24, P.mint)
    c.rect(2, 4, 20, 16, "#23160f")
    c.vline(1, 4, 16, P.deckDeep)
    c.vline(22, 4, 16, P.deckDeep)
    // Every other row lies in the gaps of the one below.
    const slots = [
      [2, 15],
      [7, 15],
      [12, 15],
      [17, 15],
      [4, 11],
      [9, 11],
      [14, 11],
      [2, 7],
      [7, 7],
      [12, 7],
      [17, 7],
    ]
    const shown = Math.ceil((count / 4) * slots.length)
    slots
      .slice(0, shown)
      .forEach(([x, y], index) => logEnd(c, x ?? 0, y ?? 0, index % 3 === 1))
  })

const basket = (count: number) =>
  make(14, 9, (c) => {
    const shown = Math.min(8, count)
    const slots = [
      [1, 2],
      [6, 2],
      [3, 0],
      [8, 0],
      [1, -1],
      [5, -2],
      [8, -2],
      [3, -3],
    ]
    slots
      .slice(0, shown)
      .forEach(([x, y]) => log(c, (x ?? 0) + 1, (y ?? 0) + 3))
    c.rect(0, 4, 14, 5, "#8a6a3a")
    for (let x = 0; x < 14; x += 2) c.vline(x, 4, 5, "#6a4e28")
    c.hline(0, 4, 14, "#a8844a")
  })

const crate = (count: number) =>
  make(16, 12, (c) => {
    for (let i = 0; i < Math.min(6, count); i++) {
      const x = 1 + (i % 3) * 5
      c.rect(x, 0, 3, 5, P.beerGlass)
      c.set(x + 1, 0, P.beerBrown)
      c.set(x, 1, "#e0a050")
    }
    c.rect(0, 4, 16, 8, "#c8a030")
    c.hline(0, 4, 16, "#e8c050")
    c.rect(2, 7, 12, 2, "#a07a20")
    c.rect(6, 6, 4, 1, "#3a6fb0")
  })

const bucket = (full: boolean) =>
  make(10, 9, (c) => {
    c.rect(1, 2, 8, 7, P.interiorDeep)
    c.vline(1, 2, 7, "#4e2e18")
    c.hline(1, 4, 8, P.steelLight)
    c.hline(1, 7, 8, P.steelLight)
    if (full) c.hline(2, 2, 6, "#6fb0e0")
    c.hline(1, 2, 8, full ? "#8fd0ff" : P.interiorDeep)
    c.rect(6, 0, 4, 1, P.interiorDark)
    c.vline(9, 0, 3, P.interiorDark)
  })

const ice = (frame: number) =>
  make(
    28,
    5,
    (c) => {
      c.rect(0, 0, 28, 4, P.ice)
      c.hline(0, 3, 28, P.iceShade)
      c.hline(0, 4, 28, "#6f97ad")
      if (frame === 0) {
        c.line(6, 0, 10, 3, P.iceShade)
        c.line(18, 0, 15, 3, P.iceShade)
      }
      c.hline(3, 1, 4, "#ffffff")
      c.hline(17, 1, 5, "#ffffff")
    },
    false,
  )

const door = (open: boolean) =>
  make(
    10,
    34,
    (c) => {
      if (open) {
        c.rect(0, 0, 3, 34, P.interiorDark)
        c.vline(0, 0, 34, P.interiorDeep)
        c.rect(1, 16, 1, 3, P.brass)
        return
      }
      c.rect(0, 0, 10, 34, P.interior)
      c.vline(0, 0, 34, P.interiorDark)
      c.rect(2, 3, 6, 10, P.interiorLight)
      c.rect(2, 17, 6, 13, P.interiorLight)
      c.rect(3, 5, 4, 6, "#ffe0a0")
      c.rect(1, 15, 2, 2, P.brass)
    },
    false,
  )

const benchFront = make(
  96,
  14,
  (c) => {
    c.rect(0, 0, 96, 3, P.interiorLight)
    c.hline(0, 2, 96, P.interior)
    c.rect(0, 3, 96, 11, P.interiorDark)
    for (let x = 0; x < 96; x += 6) c.vline(x, 3, 11, P.interiorDeep)
    c.hline(0, 3, 96, P.interiorDeep)
  },
  false,
)

/** An enamel shade on a bracket, with the bulb showing below it. */
const deckLamp = make(9, 7, (c) => {
  c.vline(4, 0, 2, P.steelDark)
  c.hline(3, 1, 3, P.steel)
  c.hline(2, 2, 5, P.steel)
  c.hline(1, 3, 7, P.steelDark)
  c.hline(3, 4, 3, "#ffe9a8")
  c.set(4, 5, "#ffd36b")
})

const stoneGlow = softGlow(48, 36, "#ff8a3a", 1.4)
const lampGlow = softGlow(32, 32, "#ffcf7a", 1.8)
/** The lamp itself is a few pixels, bright enough to be found in the dark. */
const blueGlow = (() => {
  const c = softGlow(23, 23, "#3f74ff", 1.3)
  c.rect(10, 9, 3, 5, "#8fb4ff")
  c.rect(9, 10, 5, 3, "#8fb4ff")
  c.rect(10, 10, 3, 3, "#f2f7ff")
  return c
})()
const smallGlow = softGlow(9, 9, "#ffcf7a", 1.3)
const redGlow = softGlow(7, 7, "#ff4b4b", 1.2)
const pixel = make(1, 1, (c) => c.set(0, 0, "#ffffff"), false)

const dinghy = make(34, 10, (c) => {
  c.rect(2, 3, 28, 5, "#5a5f66")
  c.rect(0, 4, 2, 3, "#5a5f66")
  c.hline(2, 3, 28, "#7a8088")
  c.rect(4, 4, 24, 2, "#2e3136")
  c.rect(30, 1, 3, 7, "#2a2a2e")
  c.vline(32, 8, 2, "#2a2a2e")
  c.hline(2, 7, 28, "#43474e")
})

const uboat = make(80, 26, (c) => {
  c.rect(4, 16, 72, 8, P.steel)
  c.hline(4, 16, 72, P.steelLight)
  c.rect(0, 18, 4, 5, P.steel)
  c.rect(76, 18, 4, 4, P.steel)
  c.rect(28, 6, 18, 10, P.steel)
  c.hline(28, 6, 18, P.steelLight)
  c.rect(30, 2, 3, 4, P.steelDark)
  c.vline(38, 0, 6, P.steelDark)
  c.hline(36, 0, 3, P.steelDark)
  c.rect(31, 9, 2, 2, "#ffd36b")
  for (let x = 8; x < 72; x += 8) c.set(x, 19, P.steelDark)
  c.hline(4, 23, 72, P.steelDark)
  c.rect(50, 13, 5, 3, P.steelDark)
  c.hline(46, 14, 16, P.steelDark)
})

const parachute = make(
  30,
  22,
  (c) => {
    for (let x = 0; x < 30; x++) {
      const d = Math.abs(x - 14.5) / 15
      const top = Math.round(d * d * 7)
      for (let y = top; y < 8; y++)
        c.set(x, y, Math.floor(x / 5) % 2 === 0 ? P.olive : "#e8e0c8")
    }
    c.hline(0, 7, 30, P.oliveDark)
    for (const x of [1, 8, 15, 22, 28]) c.line(x, 8, 15, 21, "#c9c3b5")
  },
  true,
)

const zeppelin = make(110, 36, (c) => {
  c.ellipse(52, 13, 50, 12, "#9da3ad")
  for (let x = 4; x < 102; x++)
    for (let y = 1; y < 26; y++) {
      if (c.get(x, y) === 0) continue
      if (y > 16) c.set(x, y, "#7c828c")
      if (y < 7) c.set(x, y, "#b9bec6")
    }
  for (let x = 12; x < 96; x += 10) c.vline(x, 3, 20, "#8a909a")
  c.map(
    0,
    4,
    [
      "aa......",
      "aaaa....",
      "aaaaaa..",
      "aaaaaaaa",
      "aaaaaa..",
      "aaaa....",
      "aa......",
    ],
    {
      a: "#6c727c",
    },
  )
  c.map(0, 16, ["aa......", "aaaa....", "aaaaaa.."], { a: "#6c727c" })
  c.rect(44, 25, 18, 6, "#4a4e58")
  c.rect(46, 26, 3, 2, "#ffd36b")
  c.rect(51, 26, 3, 2, "#ffd36b")
  c.rect(56, 26, 3, 2, "#ffd36b")
  c.hline(44, 31, 18, "#2a2e36")
})

const moose = (frame: number) =>
  make(40, 34, (c) => {
    const body = P.moose
    c.ellipse(18, 18, 12, 7, body)
    c.rect(8, 16, 22, 6, body)
    c.hline(9, 12, 18, P.mooseLight)
    c.rect(10, 22, 3, 10, P.mooseDark)
    c.rect(15, 22, 3, 10, body)
    c.rect(22, 22, 3, 10, P.mooseDark)
    c.rect(27, 22, 3, 10, body)
    for (const x of [10, 15, 22, 27]) c.hline(x, 31, 3, "#2a1a10")
    const lift = frame === 0 ? 0 : 1
    c.rect(28, 10 - lift, 4, 8, body)
    c.rect(30, 8 - lift, 8, 6, body)
    c.rect(35, 10 - lift, 4, 5, P.mooseLight)
    c.set(32, 10 - lift, P.outline)
    c.set(38, 12 - lift, P.outline)
    c.rect(31, 14 - lift, 3, 3, P.mooseDark)
    c.map(
      24,
      0 - lift,
      ["a.a..a.a", "aaa..aaa", ".aaaaaa.", "..aaaa..", "...aa..."],
      {
        a: "#d8c49a",
      },
    )
    c.rect(6, 15, 3, 4, P.mooseDark)
  })

const swan = (frame: number) =>
  make(18, 16, (c) => {
    c.ellipse(7, 11, 6, 3, P.swan)
    c.hline(2, 13, 10, P.swanShade)
    if (frame === 1) {
      c.map(1, 3, ["aaa.....", ".aaaa...", "..aaaaa.", "...aaaa."], {
        a: P.swan,
      })
    }
    c.vline(12, 4, 6, P.swan)
    c.vline(13, 3, 3, P.swan)
    c.rect(13, 2, 3, 2, P.swan)
    c.set(13, 3, P.outline)
    c.rect(16, 3, 2, 1, "#f08a2a")
    c.set(15, 2, P.outline)
  })

/** Where the feathers of a beating wing end, seen from its root. */
const WING_TIPS = [
  [
    [-9, -13],
    [-7, -15],
    [-4, -16],
    [-2, -14],
  ],
  [
    [-13, -5],
    [-13, -8],
    [-10, -10],
    [-6, -9],
  ],
  [
    [-12, 3],
    [-11, 0],
    [-9, -2],
    [-5, -3],
  ],
] as const

/** A wing, from its root to the tips of its feathers. */
const swanWing = (
  c: Canvas,
  tips: readonly (readonly [number, number])[],
  x: number,
  y: number,
  way: 1 | -1,
  color: string,
) => {
  for (const [index, [dx, dy]] of tips.entries()) {
    const [nx, ny] = tips[index + 1] ?? [dx, dy]
    // Filled from the root out, so that no gaps show between feathers.
    for (let t = 0; t <= 8; t++) {
      const long = t < 6 ? 1 : 0.85
      const tx = Math.round((dx + ((nx - dx) * t) / 8) * long) * way
      const ty = Math.round((dy + ((ny - dy) * t) / 8) * long)
      for (const root of [0, 1, 2, 3])
        c.line(x + root * way, y, x + tx, y + ty, color)
    }
  }
  for (const [dx, dy] of tips) c.set(x + dx * way, y + dy, "#aeb4c6")
}

/** An angry swan: wings up, out and down, the neck stretched, the beak open. */
const swanFlap = (frame: number) =>
  make(36, 28, (c) => {
    const tips = WING_TIPS[frame] ?? []
    swanWing(c, tips, 20, 21, -1, P.swanShade)
    c.ellipse(16, 23, 6, 3, P.swan)
    c.hline(11, 25, 10, P.swanShade)
    c.vline(21, 12, 10, P.swan)
    c.vline(22, 11, 4, P.swan)
    c.rect(22, 10, 3, 2, P.swan)
    // The neck needs an edge of its own where the far wing is behind it.
    for (let y = 13; y < 21; y++)
      for (const x of [20, 23]) if (c.get(x, y) > 0) c.set(x, y, P.outline)
    c.vline(22, 15, 7, P.swan)
    c.set(24, 10, P.outline)
    c.set(22, 11, P.outline)
    c.hline(25, 10, 3, "#f08a2a")
    c.hline(25, 12, 2, "#d8701c")
    swanWing(c, tips, 16, 22, 1, P.swan)
  })

/** Wings arched over the back, as swans do before it gets serious. */
const ARCHED = [
  [
    [-11, -5],
    [-11, -8],
    [-8, -10],
    [-4, -9],
  ],
  [
    [-12, -6],
    [-12, -9],
    [-9, -11],
    [-5, -10],
  ],
] as const

type Attack = {
  beak: "bites" | "open"
  /** Whether he stands on his feet, and not in the water. */
  feet?: "down" | "trailing"
  /** The bends of the neck, from the middle of the body. The head goes last. */
  neck: readonly (readonly [number, number])[]
  wings: readonly (readonly [number, number])[]
}

/**
 * Gunde when he means it. The body is in the same place in each, so that the
 * neck and the wings are what moves.
 */
const swanAttack = ({ beak, feet, neck, wings }: Attack) =>
  make(48, 40, (c) => {
    const x = 22
    const y = feet ? 32 : 35
    swanWing(c, wings, x + 3, y - 2, feet ? -1 : 1, P.swanShade)
    if (feet === "down")
      for (const [leg, color] of [
        [x - 1, "#2b2a33"],
        [x + 3, "#4a4854"],
      ] as const) {
        c.vline(leg, y + 3, 3, color)
        c.hline(leg, y + 6, 3, color)
      }
    if (feet === "trailing") {
      c.line(x - 4, y + 3, x - 8, y + 5, "#4a4854")
      c.hline(x - 10, y + 5, 3, "#2b2a33")
    }
    c.ellipse(x, y, 6, 3, P.swan)
    c.hline(x - 5, y + 2, 10, P.swanShade)
    c.set(x - 7, y - 1, P.swan)
    const bends = [[4, -1] as const, ...neck]
    // An edge of its own first, to tell it from the wing behind it.
    for (const [wide, color] of [
      [1, P.outline],
      [0, P.swan],
    ] as const)
      for (const [index, [ax, ay]] of bends.entries()) {
        const [bx, by] = bends[index + 1] ?? [ax, ay]
        for (let dx = -wide; dx <= 1 + wide; dx++)
          for (let dy = -wide; dy <= 1 + wide; dy++) {
            // Not where it grows out of the body.
            if (wide && index === 0 && dy > 0) continue
            const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1)
            for (let step = 0; step <= steps; step++) {
              const px = Math.round(x + ax + dx + ((bx - ax) * step) / steps)
              const py = Math.round(y + ay + dy + ((by - ay) * step) / steps)
              if (!wide || c.get(px, py) > 0) c.set(px, py, color)
            }
          }
      }
    const [hx, hy] = bends.at(-1)!
    const [left, top] = [x + hx, y + hy - 1]
    c.rect(left, top, 4, 3, P.swan)
    c.set(left + 2, top + 1, P.outline)
    c.set(left + 3, top, P.outline)
    if (beak === "open") {
      c.hline(left + 4, top, 4, "#f08a2a")
      c.set(left + 4, top + 1, "#b8302a")
      c.hline(left + 4, top + 2, 3, "#d8701c")
    } else {
      c.hline(left + 4, top + 1, 4, "#f08a2a")
      c.hline(left + 4, top + 2, 3, "#d8701c")
    }
    swanWing(c, wings, x - 1, y - 1, 1, P.swan)
  })

const attacks = (name: string, all: Attack[]) =>
  all.map((attack, frame) => ({
    canvas: swanAttack(attack),
    name: `swan_${name}_${frame}`,
  }))

const attackFrames = (): Frame[] => {
  const wings = (attack: Omit<Attack, "wings">) =>
    WING_TIPS.map((tips) => ({ ...attack, wings: tips }))
  return [
    // The neck in an S, with a beak at the end of it.
    ...attacks(
      "threat",
      ARCHED.map((arched, frame) => ({
        beak: "open",
        neck: [
          [7, -4],
          [5, -8],
          [7 + frame, -13],
        ],
        wings: arched,
      })),
    ),
    ...attacks("coil", [
      {
        beak: "open",
        neck: [
          [6, -4],
          [1, -6],
          [5, -8],
        ],
        wings: WING_TIPS[1],
      },
    ]),
    ...attacks(
      "fly",
      wings({
        beak: "open",
        feet: "trailing",
        neck: [
          [8, -3],
          [13, -2],
        ],
      }),
    ),
    ...attacks(
      "bite",
      wings({
        beak: "bites",
        feet: "down",
        neck: [
          [8, -3],
          [13, -1],
        ],
      }),
    ),
    ...attacks(
      "won",
      wings({
        beak: "open",
        feet: "down",
        neck: [
          [6, -6],
          [6, -14],
        ],
      }),
    ),
  ]
}

/** Agda's hat, for when she is not under it. */
const furHat = make(12, 6, (c) => {
  const [a, b] = ["#9a8672", "#6a5a4a"]
  c.rect(1, 2, 10, 3, a)
  c.hline(2, 1, 8, a)
  c.hline(1, 4, 10, b)
  for (let x = 2; x < 11; x += 2) {
    c.set(x, 2, "#c1b09a")
    c.set(x - 1, 3, b)
  }
})

/** A coin that turns: from the front, at an angle and from the side. */
const coin = (frame: number) =>
  make(5, 5, (c) => {
    const w = [3, 2, 1][frame] ?? 1
    c.rect(1 + (frame ? 1 : 0), 1, w, 3, "#d8dce6")
    if (w > 1) c.set(1 + (frame ? 1 : 0), 1, "#ffffff")
    if (w > 2) c.set(3, 3, "#8a90a4")
  })

/** The ship's bell under the eaves, hanging still or swung to one side. */
const bell = (way: -1 | 0 | 1) =>
  make(11, 15, (c) => {
    c.vline(5, 0, 2, P.steelDark)
    const x = 3 + way
    c.hline(x + 1, 2, 3, P.brass)
    c.rect(x, 3, 5, 4, P.brass)
    c.vline(x + 1, 3, 3, "#ffe08a")
    c.hline(x - 1, 7, 7, P.brassDark)
    c.set(x + 2 - way, 8, P.outline)
    c.vline(x + 2 - way, 9, 5, "#e8dcc0")
  })

const droplet = make(2, 2, (c) => c.rect(0, 0, 2, 2, "#9fc8f0"), false)

const DRAKE = {
  b: "#f0b83a",
  c: "#5d4636",
  d: "#6a6f7e",
  g: "#2f8a5e",
  h: "#4fb884",
  k: "#15131c",
  l: "#b9bdc8",
  o: "#f08a2a",
  w: "#f4f1e8",
}

/** A mallard that faces right. The feet are on the last row. */
const DUCK: Record<string, string[]> = {
  fly_0: [
    "....ll........",
    "....dll.......",
    ".....dll......",
    ".....ddl.hgg..",
    "k....ddllggkbb",
    "kwllllllwgg...",
    "..wllllccc....",
    "....llcc......",
  ],
  fly_1: [
    "..............",
    "..............",
    ".........hgg..",
    "k..lllllwggkbb",
    "kwdddddllgg...",
    "..wllllccc....",
    "....llcc......",
    "..............",
  ],
  fly_2: [
    "..............",
    "..............",
    ".........hgg..",
    "k..llllllggkbb",
    "kwllddllwgg...",
    "..wldddccc....",
    "...ddd........",
    "..dd..........",
  ],
  peck: [
    "............",
    "............",
    "k...........",
    "kwllll......",
    ".wlddllc....",
    ".wldddlcwgg.",
    "..wllllcggkb",
    "...o.o...bb.",
  ],
  preen: [
    "............",
    "............",
    "...gghw.....",
    "k.kbgggw....",
    "kwllbllccc..",
    ".wlddddccc..",
    "..wllllcc...",
    "....o.o.....",
  ],
  stand: [
    ".......hgg..",
    ".......ggkbb",
    ".......ggg..",
    "k......www..",
    "kwllllllccc.",
    ".wldddddccc.",
    "..wllllccc..",
    "....o.o.....",
  ],
  walk: [
    "........hgg.",
    "........ggkb",
    ".......ggg..",
    "k......www..",
    "kwllllllccc.",
    ".wldddddccc.",
    "..wllllccc..",
    "...o...o....",
  ],
}

const FOX = {
  b: "#2a2024",
  e: "#15131c",
  o: "#d8743a",
  s: "#a8502a",
  w: "#f4ead8",
}

/** A fox that faces right, on its way over the ice. */
const FOXES: Record<string, string[]> = {
  look: [
    "...............b.b..",
    "...............ooo..",
    "...............oeoo.",
    "...............ooowe",
    "ww.........ooooow...",
    "woooo..oooooooow....",
    "..sooooooooooow.....",
    "....ssooosooow......",
    "......bb...bb.......",
    "......b.....b.......",
    "......b.....b.......",
  ],
  run_0: [
    "....................",
    "...............b.b..",
    "...............ooo..",
    "...............oeoo.",
    "ww.....ooooooooooowe",
    "wooooooooooooooow...",
    "..ssoooooooooow.....",
    ".....soos..soow.....",
    ".....b..b...b.b.....",
    "....b....b.b...b....",
    "...b......b.....b...",
  ],
  run_1: [
    "....................",
    "...............b.b..",
    "...............ooo..",
    ".ww............oeoo.",
    "wooo...ooooooooooowe",
    "..ooooooooooooooow..",
    "....ssoooooooow.....",
    "......soo...oow.....",
    ".......bb...bb......",
    ".......bb...bb......",
    ".......b.....b......",
  ],
  sniff: [
    "....................",
    "....................",
    "....................",
    "....................",
    "ww.....ooooooo......",
    "woooooooooooooo.b.b.",
    "..ssoooooooooooooo..",
    ".....soos..soowooeo.",
    "......bb....bb..ooow",
    "......b.....b.....we",
    "......b.....b.......",
  ],
}

const GOSHAWK = {
  b: "#6e5a48",
  d: "#46382e",
  e: "#ffd23a",
  k: "#15131c",
  w: "#efe4cc",
  s: "#a88a68",
  y: "#e8a83c",
}

/** A hawk that faces right, with a barred breast and an eye for a bargain. */
const HAWKS: Record<string, string[]> = {
  fly_0: [
    ".....dd...........",
    ".....dbd..........",
    "......bbd.........",
    "......bbbd........",
    "......dbbb..bbb...",
    "dd....bbbbbbbbeb..",
    "sdsbbbbbbbbbwwwyk.",
    "ddsdbbbwswsww...k.",
    "......wwswww......",
    ".......y.y........",
  ],
  fly_1: [
    "..................",
    "..................",
    "..................",
    "............bbb...",
    "dddbbbbbbbbbbbeb..",
    "sdsdddbbbbbbwwwyk.",
    "ddsdbbdddwsww...k.",
    "......wwswww......",
    ".......y.y........",
    "..................",
  ],
  fly_2: [
    "..................",
    "..................",
    "..................",
    "............bbb...",
    "dd....bbbbbbbbeb..",
    "sdsbbbbbbbbbwwwyk.",
    "ddsdbbbbbwsww...k.",
    "......bbbdww......",
    ".....dbbd.........",
    ".....dd...........",
  ],
  peck: [
    "..................",
    "..................",
    "....bbbb..........",
    "...bbbbbbbb.......",
    "..bbbbbbbbbbbb....",
    ".sdbbdbwswbbbeb...",
    "dds.dd.wwswwwwwy..",
    "ds......y.y....k..",
    "........y.y.......",
  ],
  sit: [
    ".......bbbb.......",
    ".......bbbeb......",
    ".......bwwwyk.....",
    "......bbbww.k.....",
    ".....bbbbwsw......",
    ".....bbbdsws......",
    "....dbbdwsw.......",
    "...sddbwww........",
    "..dds...y.y.......",
    ".dds....y.y.......",
  ],
}

const CAT = { e: "#e8c84a", f: "#3a3f52", k: "#4c5268", w: "#d8dce6" }

/** A grey cat that faces left, as it goes along the roof. */
const CATS: Record<string, string[]> = {
  leap: [
    "..............",
    ".k.k..........",
    ".kkk..........",
    "ekekkkkkkk..kk",
    ".kwkkkkkkkkkk.",
    "..kkkkkffkk...",
    "kk.k......kk..",
    "k...........k.",
  ],
  lick: [
    "......k.k.....",
    "......kkk.....",
    ".....kkkk.....",
    "....wkkkkk....",
    "....kwkkkkk...",
    ".....wkkkkk..k",
    ".....kkkfkk..k",
    ".....kk.kkkkk.",
  ],
  sit: [
    "...k.k........",
    "...kkk........",
    "...ekekk......",
    "...kwkkkk.....",
    "....wkkkkk....",
    "....wkkkkk...k",
    "....kkkfkk...k",
    "....kk.kkkkkk.",
  ],
  sit_1: [
    "...k.k........",
    "...kkk........",
    "...ekekk......",
    "...kwkkkk.....",
    "....wkkkkk..k.",
    "....wkkkkk..k.",
    "....kkkfkk..k.",
    "....kk.kkkkk..",
  ],
  walk_0: [
    ".............k",
    ".k.k........k.",
    ".kkk........k.",
    ".ekekkkkkkkk..",
    ".kwkkkkkkkkk..",
    "...kkkkkffkk..",
    "...k.k...k.k..",
    "..k...k.k...k.",
  ],
  walk_1: [
    "............k.",
    ".k.k........k.",
    ".kkk........k.",
    ".ekekkkkkkkk..",
    ".kwkkkkkkkkk..",
    "...kkkkkffkk..",
    "....kk...kk...",
    "....k.....k...",
  ],
}

/** Something small that comes by, out of its rows of letters. */
const small = (rows: string[], colors: Record<string, string>) =>
  make((rows[0]?.length ?? 0) + 2, rows.length + 2, (c) =>
    c.map(1, 1, rows, colors),
  )

const visitors = (
  name: string,
  poses: Record<string, string[]>,
  colors: Record<string, string>,
): Frame[] =>
  Object.entries(poses).map(([pose, rows]) => ({
    canvas: small(rows, colors),
    name: `${name}_${pose}`,
  }))

/** Wild geese, far up: the wings up, out and down. */
const goose = (rows: string[]) =>
  make(5, 3, (c) => c.map(0, 0, rows, { a: "#8f9cc8", b: "#6a78a8" }), false)

/** A fish on its way up, over and down again. */
const fish = (rows: string[]) =>
  small(rows, { a: "#b9c8d8", b: "#6f8aa8", e: "#15131c", w: "#eef4f8" })

/** Gunde sees to his feathers, or has a look under the water. */
const swanPreen = (frame: number) =>
  make(18, 16, (c) => {
    c.ellipse(7, 11, 6, 3, P.swan)
    c.hline(2, 13, 10, P.swanShade)
    c.line(12, 9, 13, 5, P.swan)
    c.line(13, 9, 13, 5, P.swan)
    c.hline(9, 4, 4, P.swan)
    c.rect(7, 5 + frame, 3, 2, P.swan)
    c.set(8, 5 + frame, P.outline)
    c.rect(6, 7 + frame, 2, 1, "#f08a2a")
  })

const swanDip = make(18, 16, (c) => {
  c.ellipse(7, 11, 6, 3, P.swan)
  c.hline(2, 13, 10, P.swanShade)
  // The tail goes up as the head goes down.
  c.rect(1, 7, 2, 2, P.swan)
  c.set(1, 6, P.swan)
  c.line(12, 9, 14, 10, P.swan)
  c.line(12, 10, 14, 12, P.swan)
  c.vline(15, 11, 3, P.swan)
})

const feather = make(
  3,
  2,
  (c) => {
    c.hline(0, 0, 2, "#ffffff")
    c.hline(1, 1, 2, P.swanShade)
  },
  false,
)

const zzz = make(7, 7, (c) => {
  c.map(
    0,
    0,
    [
      "aaa....",
      "..a....",
      ".a.....",
      "aaa.aaa",
      "......a",
      ".....a.",
      "....aaa",
    ],
    {
      a: "#dfe8ff",
    },
  )
})

const sweat = make(
  3,
  4,
  (c) => {
    c.map(0, 0, [".a.", "aab", "aab", ".b."], { a: "#bfe4ff", b: "#6fa8d8" })
  },
  false,
)

const spark = make(
  7,
  7,
  (c) => {
    c.map(
      0,
      0,
      [
        "a..a..a",
        ".a.a.a.",
        "..aaa..",
        "aaabaaa",
        "..aaa..",
        ".a.a.a.",
        "a..a..a",
      ],
      {
        a: "#fff3b0",
        b: "#ffffff",
      },
    )
  },
  false,
)

const clipboard = make(7, 9, (c) => {
  c.rect(0, 1, 7, 8, P.deckDark)
  c.rect(1, 2, 5, 6, P.white)
  c.hline(2, 3, 3, P.steel)
  c.hline(2, 5, 3, P.steel)
  c.hline(2, 7, 2, P.steel)
  c.rect(2, 0, 3, 2, P.steel)
})

const towelFlying = make(9, 6, (c) => {
  c.map(
    0,
    0,
    [
      "aaa......",
      "abbaa....",
      ".abbbaa..",
      "..aabbba.",
      "....aabba",
      "......aaa",
    ],
    {
      a: "#c9c3b5",
      b: "#f4f1e8",
    },
  )
})

const boombox = make(14, 9, (c) => {
  c.rect(0, 2, 14, 7, "#3a3e4a")
  c.hline(0, 2, 14, "#5a5e6a")
  c.ellipse(3, 5, 2, 2, "#1a1c22")
  c.ellipse(10, 5, 2, 2, "#1a1c22")
  c.rect(5, 4, 4, 2, "#8fd0ff")
  c.hline(3, 0, 8, "#5a5e6a")
  c.vline(3, 0, 2, "#5a5e6a")
  c.vline(10, 0, 2, "#5a5e6a")
})

/** Agda's scarf, in the wool that it has up close. */
const WOOL = ["#8d7a9c", "#5f4f70"] as const

/** A piece of scarf, with a row of purl here and there. */
const knitted = (c: Canvas, x: number, y: number, w: number, h: number) => {
  c.rect(x, y, w, h, WOOL[0])
  c.vline(x, y, h, WOOL[1])
  for (let row = y + 1; row < y + h; row += 3)
    c.hline(x + 1, row, w - 1, "#d8cce0")
}

const knitting = (
  left: readonly [number, number],
  right: readonly [number, number],
  tip: readonly [number, number],
) =>
  make(13, 12, (c) => {
    c.line(...left, ...tip, "#e8dcc0")
    c.line(...right, 5, 5, "#e8dcc0")
    c.set(...left, "#c8463a")
    c.set(...right, "#c8463a")
    knitted(c, 4, 4, 5, 7)
  })

/** On its side, with the water on its way out to the right. */
const tipped = bucket(true).laid()

/** What people can have in their hands. The hand is at the middle. */
const HELD: Record<string, Canvas> = {
  book: make(9, 7, (c) => {
    c.rect(1, 1, 7, 5, "#8a3a30")
    c.vline(1, 1, 5, "#5e241e")
    c.hline(2, 5, 6, P.white)
    c.hline(3, 2, 3, P.brass)
  }),
  bun: make(9, 8, (c) => {
    c.rect(1, 3, 7, 4, P.white)
    c.hline(1, 6, 7, P.whiteShade)
    c.rect(2, 1, 5, 3, "#c07a34")
    c.hline(3, 2, 3, "#7a4a1c")
    c.set(3, 1, "#e8b068")
  }),
  bucket: bucket(true),
  bucket_tipped: tipped,
  cuffs: make(9, 5, (c) => {
    c.rect(1, 1, 3, 3, P.steelLight)
    c.rect(5, 1, 3, 3, P.steelLight)
    c.set(2, 2, P.outline)
    c.set(6, 2, P.outline)
    c.set(4, 2, P.steel)
  }),
  knitting: knitting([1, 1], [11, 1], [8, 5]),
  // The needles cross, the yarn goes round, and they slide apart again.
  knitting_1: knitting([1, 2], [11, 1], [9, 4]),
  knitting_2: knitting([2, 1], [10, 2], [7, 5]),
  ladle: make(12, 7, (c) => {
    c.line(1, 1, 7, 3, "#a87a44")
    c.rect(7, 3, 4, 3, P.brass)
    c.hline(7, 3, 4, "#ffe08a")
  }),
  lamp: make(8, 7, (c) => {
    c.rect(1, 2, 4, 4, "#4a4e5a")
    c.rect(5, 2, 2, 4, "#ffe9a0")
    c.hline(2, 1, 2, P.steelLight)
  }),
  lantern: make(8, 12, (c) => {
    c.hline(3, 1, 2, P.steel)
    c.set(2, 2, P.steel)
    c.set(5, 2, P.steel)
    c.hline(1, 3, 6, P.steelDark)
    c.rect(2, 4, 4, 5, "#ffd36b")
    c.rect(3, 5, 2, 3, "#fff6c0")
    c.hline(1, 9, 6, P.steelDark)
  }),
  pad: make(7, 8, (c) => {
    c.rect(1, 1, 5, 6, P.white)
    c.hline(1, 1, 5, P.steelDark)
    c.hline(2, 3, 3, P.whiteShade)
    c.hline(2, 5, 3, P.whiteShade)
  }),
  paper: make(7, 9, (c) => {
    c.rect(1, 1, 5, 7, P.white)
    c.vline(1, 1, 7, P.whiteShade)
    for (const y of [2, 4, 6]) c.hline(2, y, 3, "#5a6a9a")
  }),
  scraper: make(15, 14, (c) => {
    c.line(1, 1, 10, 10, "#a87a44")
    c.line(1, 2, 9, 10, "#7d5426")
    c.rect(9, 11, 5, 2, P.steelLight)
    c.hline(9, 12, 5, P.steel)
  }),
  scarf: make(7, 17, (c) => knitted(c, 1, 1, 5, 15)),
  thermos: make(6, 11, (c) => {
    c.rect(1, 3, 4, 7, "#b8403a")
    c.vline(1, 3, 7, "#7d2622")
    c.hline(1, 5, 4, P.white)
    c.rect(1, 1, 4, 2, P.steelLight)
  }),
  towel: make(8, 12, (c) => {
    c.rect(1, 1, 6, 10, P.white)
    c.vline(1, 1, 10, P.whiteShade)
    c.hline(1, 8, 6, "#3f6fb0")
  }),
}

/** A pair of clogs side by side, or one that floats. */
const clogs = (pair: boolean) =>
  make(pair ? 14 : 11, 6, (c) => {
    for (const x of pair ? [1, 7] : [1]) {
      const w = pair ? 6 : 9
      c.rect(x, 3, w, 2, "#b8803f")
      c.rect(x + w - 4, 1, 4, 3, "#d09a58")
      c.hline(x, 4, w, "#7d5426")
      c.set(x + 1, 3, "#3c2618")
    }
  })

const blanket = make(15, 6, (c) => {
  c.rect(1, 1, 13, 4, "#a05a4a")
  c.hline(1, 2, 13, "#e8dcc0")
  c.hline(1, 4, 13, "#6e3a30")
})

export const propFrames = (): Frame[] => [
  ...Object.entries(HELD).map(([name, canvas]) => ({
    canvas,
    name: `held_${name}`,
  })),
  { canvas: blanket, name: "blanket" },
  { canvas: clogs(false), name: "clog" },
  { canvas: clogs(true), name: "clogs" },
  { canvas: basket(0), name: "basket_0" },
  { canvas: basket(2), name: "basket_1" },
  { canvas: basket(4), name: "basket_2" },
  { canvas: basket(6), name: "basket_3" },
  { canvas: basket(8), name: "basket_4" },
  { canvas: benchFront, name: "bench_front" },
  { canvas: bottle, name: "bottle" },
  { canvas: boombox, name: "boombox" },
  { canvas: clipboard, name: "clipboard" },
  { canvas: bucket(false), name: "bucket_empty" },
  { canvas: bucket(true), name: "bucket_full" },
  { canvas: cloud(14, 10, 0), name: "steam_0" },
  { canvas: cloud(20, 14, 1), name: "steam_1" },
  { canvas: cloud(28, 18, 2), name: "steam_2" },
  { canvas: crate(0), name: "crate_0" },
  { canvas: crate(2), name: "crate_1" },
  { canvas: crate(4), name: "crate_2" },
  { canvas: crate(6), name: "crate_3" },
  { canvas: deckLamp, name: "deck_lamp" },
  { canvas: dinghy, name: "dinghy" },
  { canvas: door(false), name: "door_closed" },
  { canvas: door(true), name: "door_open" },
  { canvas: drop, name: "fx_drop" },
  { canvas: heart, name: "fx_heart" },
  { canvas: note, name: "fx_note" },
  { canvas: spark, name: "fx_spark" },
  { canvas: star, name: "fx_star" },
  { canvas: sweat, name: "fx_sweat" },
  { canvas: tell(0), name: "fx_tell_0" },
  { canvas: tell(1), name: "fx_tell_1" },
  { canvas: zzz, name: "fx_zzz" },
  ...[0, 1, 2].map((frame) => ({
    canvas: fireFrame(frame),
    name: `fire_${frame}`,
  })),
  { canvas: blueGlow, name: "glow_blue" },
  { canvas: lampGlow, name: "glow_lamp" },
  { canvas: redGlow, name: "glow_red" },
  { canvas: smallGlow, name: "glow_small" },
  { canvas: stoneGlow, name: "glow_stones" },
  { canvas: gramophone(0), name: "gramophone_0" },
  { canvas: gramophone(1), name: "gramophone_1" },
  { canvas: ice(0), name: "ice_0" },
  { canvas: ice(1), name: "ice_1" },
  { canvas: ladle, name: "ladle" },
  { canvas: logs, name: "logs" },
  { canvas: moose(0), name: "moose_0" },
  { canvas: moose(1), name: "moose_1" },
  { canvas: parachute, name: "parachute" },
  { canvas: pixel, name: "pixel" },
  ...[0, 1, 2].map((frame) => ({
    canvas: ripple(frame),
    name: `ripple_${frame}`,
  })),
  { canvas: sausage, name: "sausage" },
  ...[0, 1, 2, 3].map((frame) => ({
    canvas: splash(frame),
    name: `splash_${frame}`,
  })),
  ...[0, 1, 2].map((frame) => ({
    canvas: stink(frame),
    name: `stink_${frame}`,
  })),
  { canvas: swan(0), name: "swan_0" },
  { canvas: swan(1), name: "swan_1" },
  ...[0, 1, 2].map((frame) => ({
    canvas: swanFlap(frame),
    name: `swan_flap_${frame}`,
  })),
  ...attackFrames(),
  { canvas: swanPreen(0), name: "swan_preen_0" },
  { canvas: swanPreen(1), name: "swan_preen_1" },
  { canvas: swanDip, name: "swan_dip" },
  ...visitors("duck", DUCK, DRAKE),
  ...visitors("fox", FOXES, FOX),
  // The one who pulled too hard, with all four in the air.
  { canvas: small(FOXES["look"]!.toReversed(), FOX), name: "fox_over" },
  ...visitors("hawk", HAWKS, GOSHAWK),
  // What there was to be had of Tommy.
  {
    canvas: small(["w....w", "wwwwww", "w....w"], { w: "#f2ecd8" }),
    name: "morsel",
  },
  ...visitors("cat", CATS, CAT),
  { canvas: goose(["a...a", ".a.a.", "..b.."]), name: "goose_0" },
  { canvas: goose([".....", "aabaa", "....."]), name: "goose_1" },
  { canvas: goose([".....", ".aba.", "a...a"]), name: "goose_2" },
  {
    canvas: fish(["..wa.", ".waae", ".wab.", "wab..", "b.b..", "b...."]),
    name: "fish_up",
  },
  { canvas: fish(["b.aaab.", "bbaaaeb", "b.www.."]), name: "fish_over" },
  { canvas: furHat, name: "fur_hat" },
  ...[0, 1, 2].map((frame) => ({ canvas: coin(frame), name: `coin_${frame}` })),
  { canvas: bell(-1), name: "bell_0" },
  { canvas: bell(0), name: "bell_1" },
  { canvas: bell(1), name: "bell_2" },
  { canvas: droplet, name: "droplet" },
  { canvas: feather, name: "feather" },
  { canvas: towelFlying, name: "towel" },
  { canvas: uboat, name: "uboat" },
  ...[0, 1, 2, 3, 4].map((count) => ({
    canvas: woodpile(count),
    name: `woodpile_${count}`,
  })),
  { canvas: zeppelin, name: "zeppelin" },
]
