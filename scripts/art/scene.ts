import {
  DOOR_X,
  FLOOR_Y,
  HEIGHT,
  PLUNGE_X,
  WIDTH,
} from "../../src/sim/layout.ts"
import {
  BRIDGE_LAMPS,
  BRIDGE_Y,
  CRANE_LIGHTS,
  HORIZON_Y,
  INTERIOR_LAMP,
  SEAT_Y,
  STOVE,
  STRING_LIGHTS,
} from "../../src/game/scenery.ts"
import { Canvas } from "./canvas.ts"
import { P } from "./palette.ts"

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

const sky = (c: Canvas) => {
  c.gradient(0, 0, WIDTH, HORIZON_Y, [
    P.sky0,
    P.sky1,
    P.sky2,
    P.sky3,
    P.sky4,
    P.sky5,
  ])
  const random = rng(7)
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = Math.floor(random() * 40)
    c.set(x, y, random() > 0.7 ? "#e8ecff" : "#8f9cc8")
  }
  c.ellipse(232, 30, 5, 5, "#f2ecd8")
  c.ellipse(234, 29, 4, 4, P.sky2)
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
      if (random() > 0.62) c.set(wx, y, random() > 0.3 ? "#e8b865" : "#f6dca0")
}

const crane = (
  c: Canvas,
  base: number,
  top: number,
  jibLeft: number,
  jibRight: number,
) => {
  for (let y = top; y < HORIZON_Y; y++) {
    c.set(base, y, P.crane)
    c.set(base + 2, y, P.crane)
    if (y % 3 === 0) c.set(base + 1, y, P.craneDark)
  }
  c.hline(jibLeft, top + 2, jibRight - jibLeft, P.crane)
  c.hline(jibLeft, top + 4, jibRight - jibLeft, P.craneDark)
  for (let x = jibLeft; x < jibRight; x += 3) c.set(x, top + 3, P.crane)
  c.rect(jibLeft, top + 2, 4, 4, P.craneDark)
  c.line(base + 1, top - 4, jibLeft + 2, top + 2, P.craneDark)
  c.line(base + 1, top - 4, jibRight - 1, top + 2, P.craneDark)
  c.vline(jibRight - 6, top + 5, 12, "#5a6388")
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
    building(c, x, w, top, random() > 0.5 ? P.skyline : P.skylineLight, random)
    x += w - 1
  }
  c.rect(0, HORIZON_Y - 6, WIDTH, 6, P.skylineDark)
}

const bridge = (c: Canvas) => {
  for (let px = 30; px < WIDTH; px += 92) {
    c.rect(px, BRIDGE_Y + 4, 6, HORIZON_Y - BRIDGE_Y - 4, P.bridgeDark)
    c.vline(px, BRIDGE_Y + 4, HORIZON_Y - BRIDGE_Y - 4, P.bridgeLight)
  }
  for (let x = 0; x < WIDTH; x++) {
    const phase = ((x - 30) % 92) / 92
    const sag = Math.round(Math.sin(phase * Math.PI) * 6)
    c.vline(x, BRIDGE_Y + 4, 2 + sag, P.bridgeDark)
  }
  c.rect(0, BRIDGE_Y, WIDTH, 4, P.bridge)
  c.hline(0, BRIDGE_Y, WIDTH, P.bridgeLight)
  c.hline(0, BRIDGE_Y - 2, WIDTH, P.bridgeDark)
  for (let x = 0; x < WIDTH; x += 4) c.set(x, BRIDGE_Y - 1, P.bridgeDark)
  for (const lamp of BRIDGE_LAMPS) {
    c.vline(lamp.x, lamp.y, BRIDGE_Y - lamp.y, P.bridgeDark)
    c.set(lamp.x + 1, lamp.y, P.amber)
  }
}

const farWater = (c: Canvas) => {
  c.gradient(0, HORIZON_Y, WIDTH, FLOOR_Y - HORIZON_Y + 12, [
    P.water2,
    P.water1,
    P.water1,
  ])
  const random = rng(5)
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = HORIZON_Y + 1 + Math.floor(random() * 38)
    const w = 2 + Math.floor(random() * 6)
    c.hline(x, y, w, random() > 0.8 ? "#c9a060" : P.water3)
  }
  for (const lamp of BRIDGE_LAMPS)
    for (let y = HORIZON_Y + 1; y < HORIZON_Y + 30; y += 2)
      if (random() > 0.3)
        c.hline(lamp.x - 1 + Math.floor(random() * 3), y, 2, "#d8a85a")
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
    const color = x % 3 === 0 ? P.mintShade : P.mint
    c.vline(x, y, 6, color)
    c.set(x, y, "#c8eedd")
    c.set(x, y + 5, P.mintDark)
  }
  for (let x = left + 8; x <= right - 8; x++) {
    const t =
      x < ridge ? (x - left) / (ridge - left) : (right - x) / (right - ridge)
    const y = Math.round(eave - t * (eave - top)) + 6
    if (y < eave) c.vline(x, y, eave - y, x % 4 === 0 ? P.sageDark : P.sage)
  }
  c.rect(98, 64, 33, 9, P.outline)
  c.rect(99, 65, 31, 7, "#1e2a2a")
  text(c, 105, 66, "BASTU", "#f4f1e8")
}

const walls = (c: Canvas) => {
  c.rect(30, 76, 10, FLOOR_Y - 76, P.sage)
  for (let x = 30; x < 40; x += 3) c.vline(x, 76, FLOOR_Y - 76, P.sageDark)
  c.vline(39, 80, FLOOR_Y - 80, P.sageDeep)
  c.rect(30, 76, DOOR_X + 4 - 30, 5, P.sage)
  c.hline(30, 80, DOOR_X + 4 - 30, P.sageDeep)
  c.hline(30, 76, DOOR_X + 4 - 30, P.sageLight)
  c.rect(DOOR_X - 4, 76, 8, 40, P.sage)
  c.vline(DOOR_X - 4, 80, 36, P.sageDeep)
  c.vline(DOOR_X + 3, 76, FLOOR_Y - 76, P.sageDark)
  c.rect(DOOR_X - 5, FLOOR_Y - 36, 10, 2, P.sageDeep)
}

const interior = (c: Canvas) => {
  const x0 = 40
  const x1 = DOOR_X - 4
  c.rect(x0, 81, x1 - x0, FLOOR_Y - 81, P.interior)
  c.rect(x0, 81, x1 - x0, 6, P.interiorDark)
  c.dither(x0, 87, x1 - x0, 3, P.interiorDark, P.interior, 0.5)
  for (let x = x0; x < x1; x += 7) {
    c.vline(x, 81, FLOOR_Y - 81, P.interiorDark)
    c.vline(x + 1, 87, FLOOR_Y - 87, P.interiorLight)
  }
  c.dither(x0, 81, 14, FLOOR_Y - 81, P.interior, P.interiorDark, 0.35)
  c.rect(150, 90, 22, 16, P.interiorDeep)
  c.gradient(151, 91, 20, 14, [P.sky2, P.sky3, P.sky4])
  c.vline(161, 91, 14, P.interiorDeep)
  c.hline(151, 97, 20, P.interiorDeep)
  c.hline(150, 106, 22, P.interiorLight)
  c.set(155, 93, "#e8ecff")
  c.set(166, 94, P.amber)
  c.rect(INTERIOR_LAMP.x - 3, INTERIOR_LAMP.y - 2, 7, 5, P.interiorDeep)
  c.rect(INTERIOR_LAMP.x - 2, INTERIOR_LAMP.y - 1, 5, 3, P.amber)
  c.hline(INTERIOR_LAMP.x - 1, INTERIOR_LAMP.y - 1, 3, P.amberGlow)
  c.rect(100, 98, 6, 10, P.interiorLight)
  c.rect(101, 99, 4, 7, "#f0e8d8")
  c.vline(103, 100, 5, P.red)
  c.rect(x0, FLOOR_Y - 4, x1 - x0, 4, P.interiorDark)
  for (let x = x0; x < x1; x += 3) c.set(x, FLOOR_Y - 3, P.interiorDeep)
  c.hline(x0, FLOOR_Y - 4, x1 - x0, P.interiorLight)
}

const stove = (c: Canvas) => {
  const { left, top, width } = STOVE
  const chimneyX = left + 6
  c.rect(chimneyX, 81, 4, top - 81, P.steelDark)
  c.vline(chimneyX + 3, 81, top - 81, P.steel)
  c.rect(left - 2, top, width + 4, 10, P.steelDark)
  const stones = [P.stone, P.stoneDark, P.stoneLight]
  for (let y = top - 3; y < top + 8; y += 2)
    for (let x = left - 1; x < left + width + 1; x += 3) {
      if (y < top && (x < left + 2 || x > left + width - 3)) continue
      const color = stones[(x * 3 + y) % 3] ?? P.stone
      c.rect(x, y, 3, 2, color)
      c.set(x, y, P.stoneLight)
    }
  c.rect(left, top + 10, width, FLOOR_Y - top - 10, P.steelDark)
  c.vline(left + width - 1, top + 10, FLOOR_Y - top - 10, P.steel)
  c.hline(left, top + 10, width, P.steelLight)
  c.rect(left + 2, 133, 12, 10, P.outline)
  c.rect(left + 1, 145, 14, 2, P.steel)
  c.hline(left - 1, FLOOR_Y - 1, width + 2, P.outline)
}

const benches = (c: Canvas) => {
  const upper = SEAT_Y[1]
  c.rect(84, upper, 100, 3, P.interiorLight)
  c.hline(84, upper + 2, 100, P.interior)
  c.rect(84, upper + 3, 100, FLOOR_Y - upper - 3, P.interiorDark)
  for (let x = 84; x < 184; x += 6)
    c.vline(x, upper + 3, FLOOR_Y - upper - 3, P.interiorDeep)
  c.hline(84, upper + 3, 100, P.interiorDeep)
  c.rect(86, upper - 14, 96, 3, P.interiorDark)
  c.hline(86, upper - 14, 96, P.interiorLight)
}

const platform = (c: Canvas) => {
  c.rect(26, FLOOR_Y, WIDTH - 26, 4, P.deck)
  for (let x = 26; x < WIDTH; x += 5) c.vline(x, FLOOR_Y, 4, P.deckDark)
  c.hline(26, FLOOR_Y, WIDTH - 26, P.deckLight)
  c.rect(26, FLOOR_Y + 4, WIDTH - 26, 6, P.deckDeep)
  c.hline(26, FLOOR_Y + 4, WIDTH - 26, P.outline)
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
    c.set(x, 132, P.black)
    c.set(x, 141, P.black)
    if ((x - from) % 14 === 0) c.vline(x, 132, FLOOR_Y - 132, P.black)
  }
}

const ladder = (c: Canvas) => {
  const x = PLUNGE_X - 4
  for (const rail of [x, x + 8]) {
    c.vline(rail, 136, FLOOR_Y - 136 + 30, "#b8bcc6")
    c.set(rail, 135, "#d8dce6")
  }
  c.hline(x, 136, 9, "#b8bcc6")
  for (let y = FLOOR_Y + 12; y < FLOOR_Y + 30; y += 5)
    c.hline(x, y, 9, "#9a9eaa")
}

const pergola = (c: Canvas) => {
  const posts = [282, 354]
  for (const x of posts) {
    c.rect(x, 98, 3, FLOOR_Y - 98, P.deckDark)
    c.vline(x, 98, FLOOR_Y - 98, P.deckLight)
  }
  c.rect(276, 96, 86, 3, P.deck)
  c.hline(276, 96, 86, P.deckLight)
  for (let x = 278; x < 360; x += 6) c.rect(x, 93, 2, 3, P.deckDark)
  for (const light of STRING_LIGHTS) {
    c.set(light.x, light.y - 1, P.outline)
    c.set(light.x, light.y, P.amberGlow)
  }
  for (let i = 0; i < STRING_LIGHTS.length - 1; i++) {
    const a = STRING_LIGHTS[i]
    const b = STRING_LIGHTS[i + 1]
    if (a && b) c.line(a.x, a.y - 1, b.x, b.y - 1, "#2a2420")
  }
  c.rect(290, 138, 60, 3, P.deckLight)
  c.hline(290, 140, 60, P.deck)
  for (const x of [292, 346]) c.rect(x, 141, 2, FLOOR_Y - 141, P.deckDark)
  c.rect(290, 124, 60, 2, P.deck)
  for (const x of [292, 320, 346]) c.vline(x, 126, 12, P.deckDark)
}

const gangway = (c: Canvas) => {
  for (let x = 364; x < WIDTH; x++) {
    const y = FLOOR_Y - Math.floor((x - 364) / 5)
    c.vline(x, y, 3, P.deckLight)
    c.set(x, y + 3, P.deckDark)
    c.set(x, y - 12, P.black)
  }
  c.vline(364, 134, 16, P.black)
}

const buoys = (c: Canvas) => {
  for (const [x, y] of [
    [8, 168],
    [18, 166],
    [262, 178],
    [372, 172],
  ]) {
    c.ellipse(x ?? 0, y ?? 0, 3, 2, P.buoy)
    c.hline((x ?? 0) - 2, (y ?? 0) - 1, 3, "#ff7a6a")
    c.hline((x ?? 0) - 3, (y ?? 0) + 2, 7, P.buoyDark)
  }
  for (let x = 0; x < 26; x += 3) c.set(x, 167 + (x % 2), "#c8c0b0")
}

const nearWater = (c: Canvas) => {
  const top = FLOOR_Y + 10
  c.gradient(0, top, WIDTH, HEIGHT - top, [
    P.water2,
    P.water1,
    P.water0,
    P.water0,
  ])
  c.rect(0, FLOOR_Y - 4, 26, 14, P.water1)
  const random = rng(3)
  for (let i = 0; i < 220; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = top + 2 + Math.floor(random() * (HEIGHT - top - 2))
    c.hline(
      x,
      y,
      2 + Math.floor(random() * 8),
      random() > 0.5 ? P.water3 : P.water2,
    )
  }
  for (let x = 42; x < DOOR_X - 4; x += 2) {
    const depth = 10 + Math.floor(random() * 20)
    for (let y = top + 1; y < top + depth; y += 2)
      if (random() > 0.35) c.set(x, y, "#b07a48")
  }
  for (let x = 30; x < 40; x += 2)
    for (let y = top + 1; y < top + 12; y += 3) c.set(x, y, P.sageDeep)
  for (const light of STRING_LIGHTS)
    for (let y = top + 2; y < top + 26; y += 3)
      if (random() > 0.4) c.set(light.x + (y % 2), y, "#d8a85a")
}

export const drawScene = () => {
  const c = new Canvas(WIDTH, HEIGHT)
  sky(c)
  skyline(c)
  bridge(c)
  farWater(c)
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
  return c
}
