import { DOOR_X, FLOOR_Y, HEIGHT, PLUNGE_X, WIDTH } from "../../src/layout.ts"
import type { BridgeState } from "../../src/bridge.ts"
import {
  BRIDGE_LAMPS,
  BRIDGE_Y,
  CRANE_LIGHTS,
  HORIZON_Y,
  INTERIOR_LAMP,
  SEAT_Y,
  STOVE,
  STRING_LIGHTS,
} from "../../src/scenery.ts"
import { Canvas } from "./canvas.ts"
import { DAY, P, SKIES, type Palette } from "./palette.ts"

let p: Palette = P
let lit = true
let lights = new Canvas(WIDTH, HEIGHT)

const glow = (c: Canvas, x: number, y: number, color: string) => {
  c.set(x, y, color)
  lights.set(x, y, color)
}

const FONT: Record<string, string[]> = {
  A: [".a.", "a.a", "aaa", "a.a", "a.a"],
  B: ["aa.", "a.a", "aa.", "a.a", "aa."],
  S: [".aa", "a..", ".a.", "..a", "aa."],
  T: ["aaa", ".a.", ".a.", ".a.", ".a."],
  U: ["a.a", "a.a", "a.a", "a.a", "aaa"],
}

const text = (
  c: Canvas,
  x: number,
  y: number,
  value: string,
  color: string,
) => {
  ;[...value].forEach((char, index) =>
    c.map(x + index * 4, y, FONT[char] ?? [], { a: color }),
  )
}

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

export const skyFrame = (stops: readonly string[]) => {
  const c = new Canvas(WIDTH, HORIZON_Y)
  c.gradient(0, 0, WIDTH, HORIZON_Y, [...stops])
  return c
}

export const starsFrame = () => {
  const c = new Canvas(WIDTH, 60)
  const random = rng(7)
  for (let i = 0; i < 56; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = Math.floor(random() * 58)
    c.set(x, y, random() > 0.7 ? "#e8ecff" : "#8f9cc8")
  }
  return c
}

export const moonFrame = () => {
  const c = new Canvas(11, 11)
  c.ellipse(5, 5, 5, 5, "#f2ecd8")
  for (let y = -4; y <= 4; y++)
    for (let x = -4; x <= 4; x++)
      if (x * x + y * y <= 16.01) c.erase(7 + x, 4 + y)
  return c
}

export const sunFrame = () => {
  const c = new Canvas(13, 13)
  c.ellipse(6, 6, 6, 6, "#ffd27a")
  c.ellipse(6, 6, 5, 5, "#fff0c0")
  c.ellipse(5, 5, 2, 2, "#fffbe8")
  return c
}

const building = (
  c: Canvas,
  x: number,
  w: number,
  top: number,
  color: string,
  random: () => number,
) => {
  c.rect(x, top, w, HORIZON_Y - top, color)
  for (let y = top + 3; y < HORIZON_Y - 2; y += 4)
    for (let wx = x + 2; wx < x + w - 2; wx += 3)
      if (random() > 0.62) {
        const pane = random() > 0.3 ? "#e8b865" : "#f6dca0"
        if (lit) glow(c, wx, y, pane)
        else c.set(wx, y, "#6f7c98")
      }
}

const crane = (
  c: Canvas,
  base: number,
  top: number,
  jibLeft: number,
  jibRight: number,
) => {
  for (let y = top; y < HORIZON_Y; y++) {
    c.set(base, y, p.crane)
    c.set(base + 2, y, p.crane)
    if (y % 3 === 0) c.set(base + 1, y, p.craneDark)
  }
  c.hline(jibLeft, top + 2, jibRight - jibLeft, p.crane)
  c.hline(jibLeft, top + 4, jibRight - jibLeft, p.craneDark)
  for (let x = jibLeft; x < jibRight; x += 3) c.set(x, top + 3, p.crane)
  c.rect(jibLeft, top + 2, 4, 4, p.craneDark)
  c.line(base + 1, top - 4, jibLeft + 2, top + 2, p.craneDark)
  c.line(base + 1, top - 4, jibRight - 1, top + 2, p.craneDark)
  c.vline(jibRight - 6, top + 5, 12, lit ? "#5a6388" : "#8a8a90")
}

const skyline = (c: Canvas) => {
  const random = rng(11)
  crane(c, 20, 28, 4, 60)
  crane(c, 102, 22, 70, 150)
  crane(c, 266, 16, 230, 310)
  crane(c, 348, 32, 320, 384)
  let x = 0
  while (x < WIDTH) {
    const w = 10 + Math.floor(random() * 18)
    const tall = x > 250 && x < 330
    const top =
      HORIZON_Y -
      (tall ? 28 + Math.floor(random() * 14) : 10 + Math.floor(random() * 16))
    building(c, x, w, top, random() > 0.5 ? p.skyline : p.skylineLight, random)
    x += w - 1
  }
  c.rect(0, HORIZON_Y - 6, WIDTH, 6, p.skylineDark)
}

/** Where the bridge opens, between the woodshed and the hut. */
const SPAN = { from: 221, to: 265 }

/** A half of the bridge, raised, with a red light at the end. */
const leaf = (c: Canvas, x: number, way: -1 | 1) => {
  for (let step = 0; step < 21; step++) {
    const at = x + way * Math.round(step * 0.42)
    const y = BRIDGE_Y + 3 - step
    c.hline(Math.min(at, at + way * 3), y, 4, p.bridgeDark)
    c.set(at, y, p.bridgeLight)
    if (step % 4 === 0) c.set(at - way, y, p.bridgeLight)
  }
  const tip = x + way * 9
  if (lit) glow(c, tip, BRIDGE_Y - 19, "#ff6b6b")
}

/** The steamer Birgitta, fast in the ice right where the bridge has opened. */
const steamer = (c: Canvas) => {
  const [x, y] = [225, HORIZON_Y - 3]
  // The hull, with the bow to the right.
  for (let row = 0; row < 8; row++)
    c.hline(
      x + (row > 5 ? 1 : 0),
      y + row,
      37 - Math.ceil(row * 0.7),
      "#0d1120",
    )
  c.hline(x, y, 37, "#7d86a4")
  c.hline(x + 1, y + 6, 32, "#7a2f36")
  // The deckhouse, the wheelhouse and the funnel.
  c.rect(x + 5, y - 5, 20, 5, "#a9a698")
  c.hline(x + 4, y - 6, 22, "#d6d2c0")
  c.rect(x + 19, y - 11, 6, 5, "#a9a698")
  c.hline(x + 18, y - 12, 8, "#d6d2c0")
  c.rect(x + 11, y - 15, 5, 9, "#1a1c2a")
  c.rect(x + 11, y - 13, 5, 3, "#b8453f")
  // The masts.
  c.vline(x + 3, y - 16, 16, "#5a6388")
  c.vline(x + 30, y - 18, 18, "#5a6388")
  c.line(x + 30, y - 17, x + 36, y - 1, "#3d4870")
  if (lit) {
    glow(c, x + 30, y - 18, "#fff2c8")
    for (const dx of [7, 10, 13, 16, 19, 22]) glow(c, x + dx, y - 3, "#f6d58a")
    for (const dx of [20, 22, 23]) glow(c, x + dx, y - 9, "#f6d58a")
    for (const dx of [5, 11, 17, 23, 29]) glow(c, x + dx, y + 3, "#e8b865")
  }
  // The ice has closed around her.
  c.hline(x - 7, y + 8, 50, "#a9c4d6")
  c.hline(x - 12, y + 9, 24, "#7d9fba")
  c.hline(x + 16, y + 9, 34, "#7d9fba")
  c.hline(x - 4, y + 10, 13, "#56779a")
  c.hline(x + 24, y + 10, 16, "#56779a")
}

const bridge = (c: Canvas, state: BridgeState) => {
  for (let px = 30; px < WIDTH; px += 92) {
    c.rect(px, BRIDGE_Y + 4, 6, HORIZON_Y - BRIDGE_Y - 4, p.bridgeDark)
    c.vline(px, BRIDGE_Y + 4, HORIZON_Y - BRIDGE_Y - 4, p.bridgeLight)
  }
  const gone = (x: number) =>
    state !== "closed" && x >= SPAN.from && x < SPAN.to
  for (let x = 0; x < WIDTH; x++) {
    if (gone(x)) continue
    const phase = ((x - 30) % 92) / 92
    const sag = Math.round(Math.sin(phase * Math.PI) * 6)
    c.vline(x, BRIDGE_Y + 4, 2 + sag, p.bridgeDark)
    c.vline(x, BRIDGE_Y, 4, p.bridge)
    c.set(x, BRIDGE_Y, p.bridgeLight)
    c.set(x, BRIDGE_Y - 2, p.bridgeDark)
    if (x % 4 === 0) c.set(x, BRIDGE_Y - 1, p.bridgeDark)
  }
  if (state !== "closed") {
    leaf(c, SPAN.from, 1)
    leaf(c, SPAN.to - 1, -1)
  }
  for (const lamp of BRIDGE_LAMPS) {
    if (gone(lamp.x)) continue
    c.vline(lamp.x, lamp.y, BRIDGE_Y - lamp.y, p.bridgeDark)
    if (lit) glow(c, lamp.x + 1, lamp.y, p.amber)
    else c.set(lamp.x + 1, lamp.y, p.bridgeLight)
  }
}

const farWater = (c: Canvas) => {
  c.gradient(0, HORIZON_Y, WIDTH, FLOOR_Y - HORIZON_Y + 12, [
    p.water2,
    p.water1,
    p.water1,
  ])
  const random = rng(5)
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = HORIZON_Y + 1 + Math.floor(random() * 38)
    const w = 2 + Math.floor(random() * 6)
    const glint = random() > 0.8
    if (glint && lit)
      for (let dx = 0; dx < w; dx++) glow(c, x + dx, y, "#c9a060")
    else c.hline(x, y, w, glint ? "#cfe2ee" : p.water3)
  }
  for (const lamp of BRIDGE_LAMPS)
    for (let y = HORIZON_Y + 1; y < HORIZON_Y + 30; y += 2)
      if (random() > 0.3) {
        const x = lamp.x - 1 + Math.floor(random() * 3)
        if (lit) for (let dx = 0; dx < 2; dx++) glow(c, x + dx, y, "#d8a85a")
      }
}

const roof = (c: Canvas) => {
  const left = 28
  const right = 200
  const ridge = 114
  const eave = 76
  const top = 56
  for (let x = left; x <= right; x++) {
    const t =
      x < ridge ? (x - left) / (ridge - left) : (right - x) / (right - ridge)
    const y = Math.round(eave - t * (eave - top))
    const color = x % 3 === 0 ? p.mintShade : p.mint
    c.vline(x, y, 6, color)
    c.set(x, y, lit ? "#c8eedd" : "#e2f6ec")
    c.set(x, y + 5, p.mintDark)
  }
  for (let x = left + 8; x <= right - 8; x++) {
    const t =
      x < ridge ? (x - left) / (ridge - left) : (right - x) / (right - ridge)
    const y = Math.round(eave - t * (eave - top)) + 6
    if (y < eave) c.vline(x, y, eave - y, x % 4 === 0 ? p.sageDark : p.sage)
  }
  c.rect(98, 64, 33, 9, p.outline)
  c.rect(99, 65, 31, 7, "#1e2a2a")
  text(c, 105, 66, "BASTU", "#f4f1e8")
}

const walls = (c: Canvas) => {
  c.rect(30, 76, 10, FLOOR_Y - 76, p.sage)
  for (let x = 30; x < 40; x += 3) c.vline(x, 76, FLOOR_Y - 76, p.sageDark)
  c.vline(39, 80, FLOOR_Y - 80, p.sageDeep)
  c.rect(30, 76, DOOR_X + 4 - 30, 5, p.sage)
  c.hline(30, 80, DOOR_X + 4 - 30, p.sageDeep)
  c.hline(30, 76, DOOR_X + 4 - 30, p.sageLight)
  c.rect(DOOR_X - 4, 76, 8, 40, p.sage)
  c.vline(DOOR_X - 4, 80, 36, p.sageDeep)
  c.vline(DOOR_X + 3, 76, FLOOR_Y - 76, p.sageDark)
  c.rect(DOOR_X - 5, FLOOR_Y - 36, 10, 2, p.sageDeep)
}

const interior = (c: Canvas) => {
  const x0 = 40
  const x1 = DOOR_X - 4
  c.rect(x0, 81, x1 - x0, FLOOR_Y - 81, p.interior)
  c.rect(x0, 81, x1 - x0, 6, p.interiorDark)
  c.dither(x0, 87, x1 - x0, 3, p.interiorDark, p.interior, 0.5)
  for (let x = x0; x < x1; x += 7) {
    c.vline(x, 81, FLOOR_Y - 81, p.interiorDark)
    c.vline(x + 1, 87, FLOOR_Y - 87, p.interiorLight)
  }
  c.dither(x0, 81, 14, FLOOR_Y - 81, p.interior, p.interiorDark, 0.35)
  c.rect(150, 90, 22, 16, p.interiorDeep)
  for (let y = 91; y < 105; y++) for (let x = 151; x < 171; x++) c.erase(x, y)
  c.vline(161, 91, 14, p.interiorDeep)
  c.hline(151, 97, 20, p.interiorDeep)
  c.hline(150, 106, 22, p.interiorLight)
  c.rect(INTERIOR_LAMP.x - 3, INTERIOR_LAMP.y - 2, 7, 5, p.interiorDeep)
  c.rect(INTERIOR_LAMP.x - 2, INTERIOR_LAMP.y - 1, 5, 3, p.amber)
  c.hline(INTERIOR_LAMP.x - 1, INTERIOR_LAMP.y - 1, 3, p.amberGlow)
  // Between the stove and the benches, clear of everyone's heads.
  c.rect(82, 96, 6, 10, p.interiorLight)
  c.rect(83, 97, 4, 7, "#f0e8d8")
  c.vline(85, 98, 5, p.red)
  c.rect(x0, FLOOR_Y - 4, x1 - x0, 4, p.interiorDark)
  for (let x = x0; x < x1; x += 3) c.set(x, FLOOR_Y - 3, p.interiorDeep)
  c.hline(x0, FLOOR_Y - 4, x1 - x0, p.interiorLight)
}

const stove = (c: Canvas) => {
  const { left, top, width } = STOVE
  const chimneyX = left + 6
  c.rect(chimneyX, 81, 4, top - 81, p.steelDark)
  c.vline(chimneyX + 3, 81, top - 81, p.steel)
  // Round stones heaped in an iron cradle, each lit from above.
  const heap = [
    [4, -4, 4],
    [9, -4, 4],
    [1, -1, 5],
    [6, -1, 4],
    [11, -1, 4],
    [-1, 2, 4],
    [3, 2, 5],
    [8, 2, 4],
    [13, 2, 4],
    [0, 5, 5],
    [5, 5, 4],
    [10, 5, 5],
  ] as const
  c.rect(left + 1, top, width - 2, 8, p.outline)
  heap.forEach(([dx, dy, w], index) => {
    const x = left + dx
    const y = top + dy
    c.rect(x, y, w, 3, index % 3 === 1 ? p.stoneDark : p.stone)
    c.hline(x + 1, y, w - 2, p.stoneLight)
    c.hline(x, y + 2, w, p.stoneDark)
    c.set(x, y, p.outline)
    c.set(x + w - 1, y + 2, p.outline)
  })
  c.vline(left - 2, top + 2, 8, p.steelDark)
  c.vline(left + width + 1, top + 2, 8, p.steelDark)
  c.rect(left - 2, top + 8, width + 4, 2, p.steelDark)
  c.hline(left - 2, top + 8, width + 4, p.steel)
  c.rect(left, top + 10, width, FLOOR_Y - top - 10, p.steelDark)
  c.vline(left + width - 1, top + 10, FLOOR_Y - top - 10, p.steel)
  c.hline(left, top + 10, width, p.steelLight)
  c.rect(left + 2, 133, 12, 10, p.outline)
  c.rect(left + 1, 145, 14, 2, p.steel)
  c.hline(left - 1, FLOOR_Y - 1, width + 2, p.outline)
}

const benches = (c: Canvas) => {
  const upper = SEAT_Y[1]
  c.rect(84, upper, 100, 3, p.interiorLight)
  c.hline(84, upper + 2, 100, p.interior)
  c.rect(84, upper + 3, 100, FLOOR_Y - upper - 3, p.interiorDark)
  for (let x = 84; x < 184; x += 6)
    c.vline(x, upper + 3, FLOOR_Y - upper - 3, p.interiorDeep)
  c.hline(84, upper + 3, 100, p.interiorDeep)
  c.rect(86, upper - 14, 96, 3, p.interiorDark)
  c.hline(86, upper - 14, 96, p.interiorLight)
}

const platform = (c: Canvas) => {
  c.rect(26, FLOOR_Y, WIDTH - 26, 4, p.deck)
  for (let x = 26; x < WIDTH; x += 5) c.vline(x, FLOOR_Y, 4, p.deckDark)
  c.hline(26, FLOOR_Y, WIDTH - 26, p.deckLight)
  c.rect(26, FLOOR_Y + 4, WIDTH - 26, 6, p.deckDeep)
  c.hline(26, FLOOR_Y + 4, WIDTH - 26, p.outline)
  c.hline(26, FLOOR_Y + 9, WIDTH - 26, "#2a1c12")
  for (let x = 40; x < WIDTH; x += 40) c.rect(x, FLOOR_Y + 5, 3, 4, "#3a2818")
}

const railing = (c: Canvas) => {
  const from = DOOR_X + 4
  const gaps = [
    [PLUNGE_X - 8, PLUNGE_X + 8],
    [364, WIDTH],
  ]
  const open = (x: number) =>
    gaps.some(([a, b]) => x >= (a ?? 0) && x < (b ?? 0))
  for (let x = from; x < WIDTH; x++) {
    if (open(x)) continue
    c.set(x, 132, p.black)
    c.set(x, 141, p.black)
    if ((x - from) % 14 === 0) c.vline(x, 132, FLOOR_Y - 132, p.black)
  }
}

/** Below the surface the ladder is only made out dimly, and then not at all. */
const ladder = (c: Canvas) => {
  const x = PLUNGE_X - 4
  const surface = FLOOR_Y + 11
  for (const rail of [x, x + 8]) {
    c.vline(rail, 136, surface - 136, "#b8bcc6")
    c.set(rail, 135, "#d8dce6")
    c.vline(rail, surface, 4, "#5b6f9c")
    c.vline(rail, surface + 4, 4, "#3f5285")
    c.vline(rail, surface + 8, 3, p.water3)
    c.hline(rail - 1, surface, 3, "#cfe2ee")
  }
  c.hline(x, 136, 9, "#b8bcc6")
  c.hline(x + 1, surface + 3, 7, "#4d618f")
  c.hline(x + 1, surface + 8, 7, p.water3)
  c.hline(x - 4, surface + 1, 3, p.water3)
  c.hline(x + 10, surface + 1, 4, p.water3)
}

const pergola = (c: Canvas) => {
  const posts = [282, 354]
  for (const x of posts) {
    c.rect(x, 98, 3, FLOOR_Y - 98, p.deckDark)
    c.vline(x, 98, FLOOR_Y - 98, p.deckLight)
  }
  c.rect(276, 96, 86, 3, p.deck)
  c.hline(276, 96, 86, p.deckLight)
  for (let x = 278; x < 360; x += 6) c.rect(x, 93, 2, 3, p.deckDark)
  for (const light of STRING_LIGHTS) {
    c.set(light.x, light.y - 1, p.outline)
    if (lit) glow(c, light.x, light.y, p.amberGlow)
    else c.set(light.x, light.y, "#d8d0c0")
  }
  for (let i = 0; i < STRING_LIGHTS.length - 1; i++) {
    const a = STRING_LIGHTS[i]
    const b = STRING_LIGHTS[i + 1]
    if (a && b) c.line(a.x, a.y - 1, b.x, b.y - 1, "#2a2420")
  }
  c.rect(290, 138, 60, 3, p.deckLight)
  c.hline(290, 140, 60, p.deck)
  for (const x of [292, 346]) c.rect(x, 141, 2, FLOOR_Y - 141, p.deckDark)
  c.rect(290, 124, 60, 2, p.deck)
  for (const x of [292, 320, 346]) c.vline(x, 126, 12, p.deckDark)
}

const gangway = (c: Canvas) => {
  for (let x = 364; x < WIDTH; x++) {
    const y = FLOOR_Y - Math.floor((x - 364) / 5)
    c.vline(x, y, 3, p.deckLight)
    c.set(x, y + 3, p.deckDark)
    c.set(x, y - 12, p.black)
  }
  c.vline(364, 134, 16, p.black)
}

const buoys = (c: Canvas) => {
  for (const [x, y] of [
    [8, 168],
    [18, 166],
    [262, 178],
    [372, 172],
  ]) {
    c.ellipse(x ?? 0, y ?? 0, 3, 2, p.buoy)
    c.hline((x ?? 0) - 2, (y ?? 0) - 1, 3, "#ff7a6a")
    c.hline((x ?? 0) - 3, (y ?? 0) + 2, 7, p.buoyDark)
  }
  for (let x = 0; x < 26; x += 3) c.set(x, 167 + (x % 2), "#c8c0b0")
}

const nearWater = (c: Canvas) => {
  const top = FLOOR_Y + 10
  c.gradient(0, top, WIDTH, HEIGHT - top, [
    p.water2,
    p.water1,
    p.water0,
    p.water0,
  ])
  c.rect(0, FLOOR_Y - 4, 26, 14, p.water1)
  const random = rng(3)
  for (let i = 0; i < 220; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = top + 2 + Math.floor(random() * (HEIGHT - top - 2))
    c.hline(
      x,
      y,
      2 + Math.floor(random() * 8),
      random() > 0.5 ? p.water3 : p.water2,
    )
  }
  for (let x = 42; x < DOOR_X - 4; x += 2) {
    const depth = 10 + Math.floor(random() * 20)
    for (let y = top + 1; y < top + depth; y += 2)
      if (random() > 0.35) {
        if (lit) glow(c, x, y, "#b07a48")
        else c.set(x, y, p.sageDeep)
      }
  }
  for (let x = 30; x < 40; x += 2)
    for (let y = top + 1; y < top + 12; y += 3) c.set(x, y, p.sageDeep)
  for (const light of STRING_LIGHTS)
    for (let y = top + 2; y < top + 26; y += 3)
      if (random() > 0.4 && lit) glow(c, light.x + (y % 2), y, "#d8a85a")
}

const cloudFrame = (w: number, h: number, seed: number) => {
  const c = new Canvas(w, h)
  const random = rng(seed)
  const base = h - 4
  const puffs = Math.max(3, Math.round(w / 11))
  for (let i = 0; i < puffs; i++) {
    const t = (i + 0.5) / puffs
    const r = Math.max(
      3,
      Math.round(
        (base - 1) *
          (0.3 + Math.sin(t * Math.PI) * 0.7) *
          (0.75 + random() * 0.3),
      ),
    )
    c.ellipse(Math.round(5 + t * (w - 10)), base, r, r, "#f4f6fa")
  }
  c.rect(3, base, w - 6, 3, "#f4f6fa")
  for (let y = base + 3; y < h; y++) for (let x = 0; x < w; x++) c.erase(x, y)
  for (let x = 0; x < w; x++)
    for (let y = base - 1; y < base + 3; y++)
      if ((c.data[(y * w + x) * 4 + 3] ?? 0) > 0)
        c.set(x, y, y === base + 2 ? "#b8c0d0" : "#d8dee8")
  return c
}

const fogFrame = () => {
  const c = new Canvas(192, 18)
  for (let y = 0; y < 18; y++) {
    const edge = 1 - Math.abs(y - 8.5) / 9
    c.dither(0, y, 192, 1, "#00000000", "#e8ecf4", edge * 0.85)
  }
  return c
}

export const weatherFrames = () => [
  { canvas: cloudFrame(40, 14, 3), name: "cloud_0" },
  { canvas: cloudFrame(60, 18, 9), name: "cloud_1" },
  { canvas: cloudFrame(84, 22, 17), name: "cloud_2" },
  { canvas: fogFrame(), name: "fog" },
  {
    canvas: (() => {
      const c = new Canvas(1, 4)
      c.vline(0, 0, 4, "#c8dcf4")
      c.set(0, 0, "#8fa8cc")
      return c
    })(),
    name: "raindrop",
  },
  {
    canvas: (() => {
      const c = new Canvas(2, 2)
      c.rect(0, 0, 2, 2, "#f4f6fa")
      c.set(1, 1, "#c8d0e0")
      return c
    })(),
    name: "snowflake",
  },
]

export const INTERIOR = { h: FLOOR_Y - 81, w: DOOR_X - 44, x: 40, y: 81 }

export const drawScene = (
  time: "day" | "dusk",
  state: BridgeState = "closed",
) => {
  p = time === "day" ? DAY : P
  lit = time === "dusk"
  lights = new Canvas(WIDTH, HEIGHT)
  const c = new Canvas(WIDTH, HEIGHT)
  skyline(c)
  bridge(c, state)
  farWater(c)
  if (state === "stuck") steamer(c)
  nearWater(c)
  platform(c)
  interior(c)
  stove(c)
  benches(c)
  walls(c)
  roof(c)
  railing(c)
  ladder(c)
  pergola(c)
  gangway(c)
  buoys(c)
  for (const light of CRANE_LIGHTS) c.set(light.x, light.y, "#ff6b6b")
  for (let i = 0; i < lights.data.length; i += 4)
    if (
      lights.data[i] !== c.data[i] ||
      lights.data[i + 1] !== c.data[i + 1] ||
      lights.data[i + 2] !== c.data[i + 2]
    )
      lights.data.fill(0, i, i + 4)
  return {
    interior: c.crop(INTERIOR.x, INTERIOR.y, INTERIOR.w, INTERIOR.h),
    land: c,
    lights,
  }
}

export const sceneFrames = () => {
  const dusk = drawScene("dusk")
  const day = drawScene("day")
  const nights = (["open", "stuck"] as const).flatMap((state) => {
    const { land, lights: lamps } = drawScene("dusk", state)
    return [
      { canvas: land, name: `land_dusk_${state}` },
      { canvas: lamps, name: `lights_${state}` },
    ]
  })
  return [
    { canvas: day.land, name: "land_day" },
    { canvas: dusk.land, name: "land_dusk" },
    { canvas: dusk.lights, name: "lights" },
    ...nights,
    { canvas: dusk.interior, name: "interior" },
    { canvas: starsFrame(), name: "stars" },
    { canvas: moonFrame(), name: "moon" },
    { canvas: sunFrame(), name: "sun" },
    ...weatherFrames(),
    ...Object.entries(SKIES).map(([name, stops]) => ({
      canvas: skyFrame(stops),
      name: `sky_${name}`,
    })),
  ]
}
