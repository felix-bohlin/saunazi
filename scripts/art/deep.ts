import { WIDTH } from "../../src/layout.ts"
import { Canvas } from "./canvas.ts"

/** From just behind the cut ice down into what is never seen. */
const HEIGHT = 130
/** The bed of the bay, from the surface of the picture. */
const BED = 74

const WATER = ["#1d4468", "#1a3d64", "#153154", "#102543", "#0c1a35"]
/** What lies further in is only a little lighter or darker than the water. */
const DIM = {
  dark: "#0e2140",
  edge: "#2f5a7e",
  light: "#3d6c8c",
  mid: "#264f72",
}

/** The openings in the ice that let some light down: Gunde's, and Agda's. */
const LIGHT = [
  { w: 24, x: 183 },
  { w: 14, x: 244 },
]
/** The buoys, and what holds them where they are. */
const CHAINS = [8, 18, 262, 372]

const bed = (x: number) =>
  BED + Math.round(Math.sin(x * 0.05) * 3 + Math.sin(x * 0.17 + 2) * 1.2)

const shafts = (c: Canvas) => {
  for (const { w, x } of LIGHT)
    for (let y = 0; y < BED; y++) {
      const left = x - Math.round(y * 0.45)
      const wide = w + Math.round(y * 0.25)
      const fade = 1 - y / BED
      for (let dx = 0; dx < wide; dx++)
        if ((dx + y * 2) % 4 < 2 || fade > 0.75)
          c.set(
            left + dx,
            y,
            `#6fb0c8${Math.round(fade * 58)
              .toString(16)
              .padStart(2, "0")}`,
          )
    }
}

/** The steel drums that the whole of it floats on, seen from the side. */
const floats = (c: Canvas) => {
  for (let x = 30; x < WIDTH - 20; x += 58) {
    c.rect(x, 0, 42, 16, DIM.mid)
    c.hline(x + 1, 16, 40, DIM.mid)
    c.hline(x + 3, 17, 36, DIM.dark)
    c.hline(x, 11, 42, DIM.dark)
    for (const rib of [0, 14, 27, 41]) c.vline(x + rib, 0, 16, DIM.light)
    // Weed has had many summers to grow on them.
    for (let dx = 2; dx < 40; dx += 3) {
      const long = (dx * 7 + x * 3) % 9
      c.vline(x + dx, 17, long, dx % 2 ? "#2f6a5e" : "#235650")
    }
  }
}

const chains = (c: Canvas) => {
  for (const x of CHAINS)
    for (let y = 0; y < bed(x); y++) {
      const at = x + Math.round(Math.sin(y * 0.05) * 2)
      if (y % 4 < 3) c.set(at, y, y % 4 === 1 ? DIM.edge : DIM.light)
      if (y % 4 === 1) c.set(at + 1, y, DIM.light)
    }
}

const weeds = (c: Canvas) => {
  for (let x = 3; x < WIDTH; x += 5 + ((x * 13) % 17)) {
    const tall = 6 + ((x * 31) % 13)
    for (let up = 0; up < tall; up++)
      c.set(
        x + Math.round(Math.sin(up * 0.5 + x) * 1.2),
        bed(x) - up,
        up > tall - 3 ? "#2c6152" : "#1c463f",
      )
  }
}

/** A rowing boat that nobody has asked about since the last war. */
const wreck = (c: Canvas) => {
  const [x, y] = [92, BED - 11]
  for (let row = 0; row < 10; row++) {
    const inset = Math.round((row * row) / 9)
    c.hline(x + inset, y + row, 46 - inset - (row >> 1), "#1d2c3c")
    if (row % 3 === 1)
      c.hline(x + inset, y + row, 46 - inset - (row >> 1), "#293c4d")
  }
  c.hline(x - 1, y, 48, "#3c5566")
  // A plank is gone, and there is someone's home inside.
  c.rect(x + 17, y + 4, 9, 3, "#0a1426")
  c.set(x + 20, y + 5, "#a9c89a")
  c.set(x + 23, y + 5, "#a9c89a")
  c.line(x + 34, y - 1, x + 44, y - 9, "#3c5566")
}

const anchor = (c: Canvas, x: number, y: number) => {
  c.vline(x, y - 14, 14, "#40586e")
  c.hline(x - 3, y - 11, 7, "#40586e")
  c.rect(x - 1, y - 17, 3, 3, "#40586e")
  c.set(x, y - 16, "#0c1a35")
  for (const [dx, dy] of [
    [1, 0],
    [2, 0],
    [3, -1],
    [4, -2],
    [5, -3],
    [5, -4],
  ] as const) {
    c.set(x - dx, y + dy, "#40586e")
    c.set(x + dx, y + dy, "#40586e")
  }
}

/** What people have dropped, thrown or never missed. */
const lost = (c: Canvas) => {
  anchor(c, 168, bed(168))
  // A milk churn, on its side.
  c.rect(212, bed(212) - 7, 13, 7, "#40586e")
  c.hline(212, bed(212) - 7, 13, "#5d7a90")
  c.rect(225, bed(212) - 5, 3, 4, "#5d7a90")
  // Bottles, green and brown.
  for (const [x, color] of [
    [148, "#2f6b4c"],
    [154, "#5a4630"],
    [236, "#2f6b4c"],
    [302, "#5a4630"],
    [309, "#2f6b4c"],
  ] as const) {
    c.rect(x, bed(x) - 5, 2, 5, color)
    c.set(x, bed(x) - 7, color)
    c.set(x, bed(x) - 6, color)
  }
  // An iron stove, from the sauna before this one.
  const [x, y] = [326, bed(330)]
  c.rect(x, y - 17, 15, 17, "#1a2738")
  c.hline(x - 1, y - 17, 17, "#40586e")
  c.rect(x + 3, y - 11, 9, 6, "#0a1426")
  c.rect(x + 9, y - 25, 4, 8, "#1a2738")
}

const mud = (c: Canvas) => {
  for (let x = 0; x < WIDTH; x++) {
    const top = bed(x)
    c.vline(x, top, HEIGHT - top, "#0c1628")
    c.set(x, top, "#2a4256")
    c.set(x, top + 1, "#1b2d42")
    if ((x * 7) % 11 < 3) c.set(x, top + 3 + (x % 5), "#1b2d42")
  }
  // The last of it goes over in what is drawn below the picture.
  c.gradient(0, HEIGHT - 34, WIDTH, 34, ["#0c1628", "#070b1a"])
}

/** The bay under the ice, as if it had been cut through with a saw. */
const deep = () => {
  const c = new Canvas(WIDTH, HEIGHT)
  c.gradient(0, 0, WIDTH, BED + 6, WATER)
  floats(c)
  shafts(c)
  mud(c)
  chains(c)
  wreck(c)
  lost(c)
  weeds(c)
  return c
}

const swimmer = (rows: string[], colors: Record<string, string>) => {
  const c = new Canvas(rows[0]!.length, rows.length)
  c.map(0, 0, rows, colors)
  return c
}

const PERCH = {
  a: "#5f8f7c",
  b: "#2c5a58",
  e: "#0a1426",
  r: "#b8543f",
  w: "#a9c4b0",
}
const PIKE = {
  a: "#6f8f62",
  b: "#46684f",
  e: "#e8d88a",
  l: "#93ab7c",
  w: "#b4c4a0",
}

const perch = (tail: string[]) =>
  swimmer(
    [
      `${tail[0]}..bb..`,
      `${tail[1]}abaaba.`,
      `${tail[2]}aabaaea`,
      `${tail[3]}wwwwww.`,
      `${tail[4]}.r..r..`,
    ],
    PERCH,
  )

const pike = (tail: string[]) =>
  swimmer(
    [
      `${tail[0]}...bbb..............`,
      `${tail[1]}aabaaabaaabaaaba....`,
      `${tail[2]}alalaalaalaalaaaeaaa`,
      `${tail[3]}wwwwwwwwwwwwwwwwaaa.`,
      `${tail[4]}...bb.....b.........`,
    ],
    PIKE,
  )

export const deepFrames = () => [
  { canvas: deep(), name: "deep" },
  { canvas: perch(["r.", "rr", ".r", "rr", "r."]), name: "perch_0" },
  { canvas: perch(["..", ".r", ".r", ".r", ".."]), name: "perch_1" },
  { canvas: pike(["b..", "bb.", ".ba", "bb.", "b.."]), name: "pike_0" },
  { canvas: pike(["...", ".b.", ".ba", ".b.", "..."]), name: "pike_1" },
]
