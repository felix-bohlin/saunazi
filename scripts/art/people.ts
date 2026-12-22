import { Canvas, type Frame } from "./canvas.ts"
import { P, SKIN } from "./palette.ts"

const TOMTE_RED = "#c8323a"
const TOMTE_SHADE = "#8e1f27"
const FUR = "#f2efe8"

export const PERSON_W = 20
export const PERSON_H = 28

export const POSES = [
  "drink",
  "flee0",
  "flee1",
  "hit",
  "push0",
  "push1",
  "sit",
  "snap",
  "stand",
  "swim",
  "walk0",
  "walk1",
  "windup0",
  "windup1",
  "work",
] as const

export type Pose = (typeof POSES)[number]

type Hat =
  | "beanie"
  | "boss"
  | "bun"
  | "candles"
  | "cap"
  | "felt"
  | "fur"
  | "helmet"
  | "jumpHelmet"
  | "none"
  | "parted"
  | "sailor"
  | "slick"
  | "swept"
  | "swimCap"
  | "tomte"
  | "turban"

type Top =
  "coat" | "none" | "robe" | "camo" | "stripes" | "swimsuit" | "tank" | "vest"

type Look = {
  belly?: boolean
  feet: "bare" | "boots" | "clogs" | "socks"
  face?: (
    | "beard"
    | "brows"
    | "glasses"
    | "handlebar"
    | "lipstick"
    | "monocle"
    | "mustache"
    | "pod"
    | "scar"
    | "whiteBeard"
  )[]
  hat: Hat
  hold?: "candle" | "sack"
  skin: readonly [string, string]
  top: Top
  topColors?: readonly [string, string]
  towel: readonly [string, string]
  towelStripe?: string
  trim?: string
}

export const LOOKS = {
  agda: {
    face: ["brows"],
    feet: "bare",
    hat: "fur",
    skin: SKIN.pale,
    top: "swimsuit",
    topColors: [P.navy, P.navyDark],
    towel: [P.navy, P.navyDark],
  },
  andreas: {
    face: ["glasses"],
    feet: "bare",
    hat: "parted",
    skin: SKIN.pale,
    top: "none",
    towel: [P.white, P.whiteShade],
    towelStripe: "#c8a040",
  },
  birgitta: {
    feet: "bare",
    hat: "swimCap",
    skin: SKIN.pale,
    top: "swimsuit",
    topColors: ["#2f8c8a", "#1f6664"],
    towel: ["#2f8c8a", "#1f6664"],
  },
  boss: {
    belly: true,
    face: ["handlebar", "monocle", "brows"],
    feet: "boots",
    hat: "boss",
    skin: SKIN.rosy,
    top: "coat",
    topColors: [P.feld, P.feldDark],
    towel: [P.white, P.whiteShade],
  },
  hipster: {
    face: ["beard", "glasses"],
    feet: "bare",
    hat: "beanie",
    skin: SKIN.rosy,
    top: "none",
    towel: ["#8a8f9c", "#6a6e7a"],
    towelStripe: "#e0b13c",
  },
  kallfors: {
    face: ["brows", "scar"],
    feet: "clogs",
    hat: "slick",
    skin: SKIN.fair,
    top: "none",
    towel: [P.birch, P.whiteShade],
    towelStripe: P.navy,
  },
  kari: {
    feet: "boots",
    hat: "beanie",
    skin: SKIN.fair,
    top: "coat",
    topColors: ["#4e6a48", "#3a5036"],
    towel: ["#3a3c44", "#2a2c32"],
    trim: "#d8d0b8",
  },
  keeper: {
    feet: "boots",
    hat: "cap",
    skin: SKIN.medium,
    top: "coat",
    topColors: ["#6a5440", "#4e3d2e"],
    towel: [P.steel, P.steelDark],
    trim: "#4f7f9a",
  },
  kullberg: {
    belly: true,
    face: ["brows"],
    feet: "bare",
    hat: "none",
    skin: ["#f0a088", "#cf7a62"],
    top: "none",
    towel: [P.white, P.whiteShade],
    towelStripe: P.brass,
  },
  host: {
    feet: "bare",
    face: ["beard"],
    hat: "felt",
    skin: SKIN.medium,
    top: "none",
    towel: [P.red, P.redDark],
    towelStripe: P.white,
  },
  lucia: {
    feet: "bare",
    hat: "candles",
    hold: "candle",
    skin: SKIN.fair,
    top: "robe",
    topColors: [P.white, P.whiteShade],
    towel: [P.red, P.redDark],
  },
  paratrooper: {
    face: ["brows"],
    feet: "boots",
    hat: "jumpHelmet",
    skin: SKIN.fair,
    top: "camo",
    topColors: [P.olive, P.oliveDark],
    towel: [P.olive, P.oliveDark],
  },
  olsson: {
    face: ["mustache"],
    feet: "boots",
    hat: "cap",
    skin: SKIN.rosy,
    top: "coat",
    topColors: ["#2b3d66", "#1e2c4c"],
    towel: ["#1e2c4c", "#141e36"],
    trim: "#d9a43c",
  },
  pertti: {
    belly: true,
    face: ["mustache", "brows"],
    feet: "bare",
    hat: "none",
    skin: SKIN.rosy,
    top: "none",
    towel: [P.white, P.whiteShade],
    towelStripe: "#3466b8",
  },
  sailor: {
    face: ["brows"],
    feet: "socks",
    hat: "sailor",
    skin: SKIN.pale,
    top: "stripes",
    topColors: [P.navy, P.white],
    towel: [P.navy, P.navyDark],
  },
  soldier: {
    face: ["brows"],
    feet: "boots",
    hat: "helmet",
    skin: SKIN.fair,
    top: "tank",
    topColors: [P.feld, P.feldDark],
    towel: [P.feldLight, P.feld],
  },
  techbro: {
    face: ["pod"],
    feet: "bare",
    hat: "swept",
    skin: SKIN.fair,
    top: "vest",
    topColors: ["#2b3550", "#1c2238"],
    towel: ["#2a2a30", "#1a1a20"],
  },
  tomte: {
    belly: true,
    face: ["whiteBeard"],
    feet: "boots",
    hat: "tomte",
    hold: "sack",
    skin: SKIN.rosy,
    top: "robe",
    topColors: [TOMTE_RED, TOMTE_SHADE],
    towel: [TOMTE_RED, TOMTE_SHADE],
    trim: FUR,
  },
  vivi: {
    face: ["lipstick"],
    feet: "bare",
    hat: "turban",
    skin: SKIN.fair,
    top: "swimsuit",
    topColors: ["#9a4a7a", "#733457"],
    towel: ["#9a4a7a", "#733457"],
  },
} satisfies Record<string, Look>

export type Person = keyof typeof LOOKS

type Rig = {
  arms:
    "down" | "forward" | "raise" | "seated" | "swing" | "swim" | "up" | "drink"
  hx: number
  hy: number
  legs: "jump" | "lying" | "seated" | "stand" | "walk0" | "walk1" | "swim"
  mood: "calm" | "grin" | "ouch"
  pose: Pose
  torsoH: number
}

const rigFor = (pose: Pose): Rig => {
  switch (pose) {
    case "stand":
      return {
        arms: "down",
        hx: 7,
        hy: 6,
        legs: "stand",
        mood: "calm",
        pose,
        torsoH: 5,
      }
    case "walk0":
      return {
        arms: "swing",
        hx: 7,
        hy: 6,
        legs: "walk0",
        mood: "calm",
        pose,
        torsoH: 5,
      }
    case "walk1":
      return {
        arms: "down",
        hx: 7,
        hy: 5,
        legs: "walk1",
        mood: "calm",
        pose,
        torsoH: 5,
      }
    case "work":
      return {
        arms: "forward",
        hx: 7,
        hy: 6,
        legs: "stand",
        mood: "calm",
        pose,
        torsoH: 5,
      }
    case "hit":
      return {
        arms: "up",
        hx: 7,
        hy: 3,
        legs: "jump",
        mood: "ouch",
        pose,
        torsoH: 5,
      }
    case "flee0":
      return {
        arms: "up",
        hx: 7,
        hy: 6,
        legs: "walk0",
        mood: "ouch",
        pose,
        torsoH: 5,
      }
    case "flee1":
      return {
        arms: "up",
        hx: 7,
        hy: 5,
        legs: "walk1",
        mood: "ouch",
        pose,
        torsoH: 5,
      }
    case "sit":
      return {
        arms: "seated",
        hx: 7,
        hy: 11,
        legs: "seated",
        mood: "calm",
        pose,
        torsoH: 4,
      }
    case "drink":
      return {
        arms: "drink",
        hx: 7,
        hy: 11,
        legs: "seated",
        mood: "calm",
        pose,
        torsoH: 4,
      }
    case "swim":
      return {
        arms: "swim",
        hx: 7,
        hy: 14,
        legs: "swim",
        mood: "calm",
        pose,
        torsoH: 2,
      }
    case "windup0":
    case "windup1":
      return {
        arms: "raise",
        hx: 7,
        hy: 6,
        legs: "stand",
        mood: "grin",
        pose,
        torsoH: 5,
      }
    case "snap":
      return {
        arms: "forward",
        hx: 7,
        hy: 6,
        legs: "stand",
        mood: "grin",
        pose,
        torsoH: 5,
      }
    case "push0":
      return {
        arms: "down",
        hx: 13,
        hy: 18,
        legs: "lying",
        mood: "grin",
        pose,
        torsoH: 4,
      }
    case "push1":
      return {
        arms: "down",
        hx: 13,
        hy: 19,
        legs: "lying",
        mood: "ouch",
        pose,
        torsoH: 4,
      }
  }
}

const outline = (c: Canvas, color: string) => {
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < c.width && y < c.height && c.get(x, y) > 0
  const edge: [number, number][] = []
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (solid(x, y)) continue
      if (
        solid(x - 1, y) ||
        solid(x + 1, y) ||
        solid(x, y - 1) ||
        solid(x, y + 1)
      )
        edge.push([x, y])
    }
  }
  for (const [x, y] of edge) c.set(x, y, color)
}

export const withOutline = (c: Canvas, color: string = P.outline) => {
  outline(c, color)
  return c
}

const head = (c: Canvas, look: Look, rig: Rig) => {
  const { hx, hy } = rig
  const [skin, shade] = look.skin
  c.rect(hx, hy, 7, 7, skin)
  c.set(hx, hy, null)
  c.set(hx + 6, hy, null)
  c.set(hx, hy + 6, null)
  c.set(hx + 6, hy + 6, null)
  c.vline(hx, hy + 1, 5, shade)
  c.set(hx + 1, hy + 3, shade)
  c.set(hx + 7, hy + 4, skin)
  if (rig.mood === "ouch") {
    c.hline(hx + 3, hy + 3, 1, P.outline)
    c.hline(hx + 5, hy + 3, 1, P.outline)
    c.set(hx + 3, hy + 2, P.outline)
    c.set(hx + 5, hy + 2, P.outline)
    c.rect(hx + 4, hy + 5, 2, 1, P.outline)
  } else {
    c.set(hx + 3, hy + 3, P.outline)
    c.set(hx + 5, hy + 3, P.outline)
    c.set(hx + 4, hy + 5, shade)
    if (rig.mood === "grin") c.hline(hx + 3, hy + 5, 3, P.outline)
    else c.set(hx + 5, hy + 5, shade)
  }
}

const face = (c: Canvas, look: Look, rig: Rig) => {
  const { hx, hy } = rig
  for (const extra of look.face ?? []) {
    switch (extra) {
      case "beard":
        c.rect(hx + 1, hy + 5, 6, 2, "#6b4426")
        c.set(hx + 1, hy + 4, "#6b4426")
        c.set(hx + 4, hy + 5, rig.mood === "ouch" ? P.outline : "#8a5a33")
        break
      case "brows":
        c.hline(hx + 2, hy + 2, 2, P.outline)
        c.hline(hx + 5, hy + 2, 2, P.outline)
        break
      case "glasses":
        c.set(hx + 2, hy + 3, P.outline)
        c.set(hx + 4, hy + 3, P.outline)
        c.set(hx + 6, hy + 3, P.outline)
        c.set(hx + 3, hy + 3, "#bfe0ff")
        c.set(hx + 5, hy + 3, "#bfe0ff")
        break
      case "handlebar":
        c.hline(hx + 2, hy + 4, 6, "#c9c3b5")
        c.set(hx + 1, hy + 3, "#c9c3b5")
        c.set(hx + 8, hy + 3, "#c9c3b5")
        break
      case "lipstick":
        c.hline(hx + 4, hy + 5, 2, "#b8324a")
        break
      case "scar":
        c.set(hx + 1, hy + 4, "#fff0e4")
        c.set(hx + 2, hy + 5, "#fff0e4")
        break
      case "monocle":
        c.set(hx + 5, hy + 3, "#dff3ff")
        c.set(hx + 6, hy + 4, P.brass)
        c.set(hx + 6, hy + 5, P.brass)
        break
      case "mustache":
        c.hline(hx + 2, hy + 4, 6, "#d8b070")
        c.set(hx + 7, hy + 5, "#d8b070")
        c.hline(hx + 2, hy + 2, 2, "#d8b070")
        c.hline(hx + 5, hy + 2, 2, "#d8b070")
        break
      case "pod":
        c.set(hx + 1, hy + 4, P.white)
        break
      case "whiteBeard":
        c.rect(hx + 1, hy + 4, 7, 3, FUR)
        c.rect(hx + 2, hy + 7, 5, 2, FUR)
        c.set(hx + 4, hy + 9, FUR)
        c.hline(hx + 3, hy + 4, 4, "#d8d2c6")
        c.set(hx + 1, hy + 3, FUR)
        break
    }
  }
}

const hat = (c: Canvas, look: Look, rig: Rig) => {
  const { hx, hy } = rig
  switch (look.hat) {
    case "none":
      c.set(hx + 4, hy + 1, "#fff1e0")
      return
    case "beanie":
      c.rect(hx - 1, hy - 2, 8, 4, "#d8a234")
      c.hline(hx - 1, hy + 1, 8, "#a87a20")
      c.set(hx - 1, hy - 2, null)
      c.set(hx + 6, hy - 2, null)
      c.rect(hx + 2, hy - 3, 2, 1, "#d8a234")
      return
    case "boss":
      c.rect(hx - 1, hy - 1, 9, 2, P.feld)
      c.rect(hx + 1, hy - 4, 7, 3, P.feld)
      c.rect(hx + 5, hy - 5, 3, 1, P.feld)
      c.hline(hx - 1, hy - 1, 9, P.redDark)
      c.rect(hx + 4, hy + 1, 5, 1, P.black)
      c.set(hx + 5, hy - 3, P.brass)
      return
    case "bun":
      c.rect(hx, hy - 1, 7, 2, "#e9e6e0")
      c.rect(hx - 2, hy - 1, 3, 3, "#e9e6e0")
      return
    case "candles":
      c.rect(hx - 1, hy - 1, 9, 2, P.wreath)
      c.set(hx + 1, hy - 1, "#d8433a")
      c.set(hx + 5, hy - 1, "#d8433a")
      for (const dx of [0, 3, 6]) {
        c.rect(hx + dx, hy - 4, 1, 3, P.white)
        c.set(hx + dx, hy - 5, P.fireHot)
      }
      c.rect(hx - 1, hy + 1, 2, 7, "#f2d27a")
      return
    case "cap":
      c.rect(hx, hy - 1, 7, 2, "#4a4a52")
      c.rect(hx + 5, hy + 1, 4, 1, "#3a3a42")
      c.hline(hx + 1, hy - 1, 4, "#5c5c66")
      return
    case "fur":
      c.rect(hx - 1, hy - 3, 9, 4, "#8a7a6a")
      c.hline(hx - 1, hy, 9, "#6e5f50")
      for (const dx of [0, 2, 4, 6]) c.set(hx + dx, hy - 3, "#a89888")
      c.set(hx + 7, hy - 2, "#a89888")
      return
    case "parted":
      c.rect(hx, hy - 1, 7, 2, "#6b4a2e")
      c.set(hx + 2, hy - 1, "#8e6a45")
      c.vline(hx, hy + 1, 2, "#6b4a2e")
      return
    case "slick":
      c.rect(hx, hy - 1, 7, 2, "#2a2a30")
      c.hline(hx + 2, hy - 1, 4, "#4a4a56")
      c.vline(hx, hy + 1, 2, "#2a2a30")
      return
    case "turban":
      c.rect(hx - 1, hy - 3, 9, 4, "#9a4a7a")
      c.hline(hx, hy - 2, 6, "#b8629a")
      c.set(hx + 3, hy - 4, "#9a4a7a")
      c.hline(hx - 1, hy, 9, "#733457")
      return
    case "felt":
      c.rect(hx - 1, hy + 1, 9, 1, "#cdbfa2")
      c.rect(hx, hy - 2, 7, 3, "#e2d6bc")
      c.rect(hx + 1, hy - 3, 5, 1, "#e2d6bc")
      c.hline(hx, hy, 7, "#b5a684")
      c.vline(hx, hy - 2, 3, "#cdbfa2")
      return
    case "helmet":
      c.rect(hx, hy - 2, 7, 3, P.feld)
      c.rect(hx + 1, hy - 3, 5, 1, P.feld)
      c.hline(hx - 1, hy + 1, 9, P.feldDark)
      c.set(hx - 1, hy + 2, P.feldDark)
      c.set(hx + 7, hy + 2, P.feldDark)
      c.hline(hx + 2, hy - 2, 3, P.feldLight)
      return
    case "jumpHelmet":
      c.rect(hx, hy - 2, 7, 4, P.oliveDark)
      c.rect(hx + 1, hy - 3, 5, 1, P.oliveDark)
      c.hline(hx + 2, hy - 2, 3, P.olive)
      c.rect(hx + 4, hy, 3, 1, "#e0a040")
      return
    case "sailor":
      c.rect(hx - 1, hy - 2, 9, 2, P.white)
      c.hline(hx, hy, 7, P.navy)
      c.rect(hx - 2, hy, 1, 4, P.navy)
      c.set(hx - 3, hy + 3, P.navy)
      return
    case "swept":
      c.rect(hx, hy - 1, 7, 2, "#e3c35a")
      c.rect(hx + 2, hy - 2, 5, 1, "#e3c35a")
      c.set(hx + 7, hy - 1, "#e3c35a")
      c.hline(hx + 2, hy, 4, P.outline)
      c.vline(hx, hy + 1, 2, "#e3c35a")
      return
    case "tomte":
      c.rect(hx - 1, hy, 9, 2, FUR)
      c.rect(hx, hy - 3, 7, 3, TOMTE_RED)
      c.rect(hx - 2, hy - 4, 6, 2, TOMTE_RED)
      c.rect(hx - 4, hy - 3, 3, 2, TOMTE_SHADE)
      c.rect(hx - 5, hy - 1, 2, 2, FUR)
      return
    case "swimCap":
      c.rect(hx, hy - 1, 7, 3, "#e87aa8")
      c.rect(hx + 1, hy - 2, 5, 1, "#e87aa8")
      c.vline(hx, hy + 2, 2, "#e87aa8")
      c.set(hx + 2, hy - 1, "#fff2a8")
      c.set(hx + 1, hy - 1, "#ffd0e4")
      c.set(hx + 3, hy - 1, "#ffd0e4")
      c.set(hx + 2, hy - 2, "#ffd0e4")
      c.set(hx + 2, hy, "#ffd0e4")
      return
  }
}

const topColor = (look: Look, x: number, y: number): string | null => {
  const [a, b] = look.topColors ?? [look.skin[0], look.skin[1]]
  switch (look.top) {
    case "none":
      return null
    case "stripes":
      return y % 2 === 0 ? a : b
    case "camo":
      return (x * 7 + y * 5) % 5 === 0
        ? "#7a5a34"
        : (x + y * 3) % 7 === 0
          ? b
          : a
    default:
      return a
  }
}

const footColor = (look: Look) =>
  look.feet === "bare"
    ? look.skin[1]
    : look.feet === "clogs"
      ? "#a8743f"
      : P.black

const body = (c: Canvas, look: Look, rig: Rig) => {
  const [skin, shade] = look.skin
  const [towel, towelShade] = look.towel
  const torsoTop = rig.hy + 7
  const w = look.belly ? 6 : 5

  if (rig.legs === "lying") {
    const y = rig.hy + 3
    c.rect(6, y, 7, 4, skin)
    c.hline(6, y + 3, 7, shade)
    for (let x = 6; x < 13; x++)
      for (let dy = 0; dy < 4; dy++) {
        const color = topColor(look, x, y + dy)
        if (color) c.set(x, y + dy, color)
      }
    c.rect(2, y, 5, 4, towel)
    c.hline(2, y + 3, 5, towelShade)
    const legColor = look.feet === "boots" ? P.black : skin
    c.rect(0, y + 1, 3, 2, legColor)
    c.vline(12, y + 4, 27 - (y + 4), skin)
    return
  }

  if (rig.legs === "swim") {
    c.rect(rig.hx, torsoTop, 7, rig.torsoH, skin)
    for (let x = rig.hx; x < rig.hx + 7; x++)
      for (let dy = 0; dy < rig.torsoH; dy++) {
        const color = topColor(look, x, torsoTop + dy)
        if (color) c.set(x, torsoTop + dy, color)
      }
    c.hline(rig.hx - 3, torsoTop + 1, 3, skin)
    c.hline(rig.hx + 7, torsoTop + 1, 3, skin)
    return
  }

  const torsoH = rig.torsoH
  for (let dy = 0; dy < torsoH; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const x = 8 + dx
      const y = torsoTop + dy
      c.set(x, y, dx === 0 ? shade : skin)
      const color = topColor(look, x, y)
      if (color)
        c.set(
          x,
          y,
          dx === 0 && look.top !== "stripes"
            ? (look.topColors?.[1] ?? color)
            : color,
        )
    }
  }
  if (look.top === "vest") {
    c.vline(11, torsoTop, torsoH, skin)
  }
  if (look.top === "coat") {
    c.set(11, torsoTop, look.trim ?? P.red)
    c.set(12, torsoTop, look.trim ?? P.red)
    c.set(8, torsoTop, P.brass)
  }

  const towelTop = torsoTop + torsoH
  const robe = look.top === "robe"
  const swimsuit = look.top === "swimsuit"
  const coat = look.top === "coat"

  if (rig.legs === "seated") {
    const wrap = robe || swimsuit ? (look.topColors?.[0] ?? towel) : towel
    const wrapShade =
      robe || swimsuit ? (look.topColors?.[1] ?? towelShade) : towelShade
    c.rect(7, towelTop, 7, 3, wrap)
    c.hline(7, towelTop + 2, 7, wrapShade)
    c.rect(14, towelTop + 1, 2, 2, robe ? wrap : skin)
    if (look.towelStripe && !robe && !swimsuit)
      c.hline(7, towelTop + 1, 7, look.towelStripe)
    if (robe) c.hline(7, towelTop, 7, look.trim ?? P.red)
    const shin = robe ? wrap : look.feet === "boots" ? P.black : skin
    c.rect(15, towelTop + 3, 2, 2, shin)
    c.rect(15, towelTop + 5, 3, 1, footColor(look))
    if (coat) {
      c.rect(7, towelTop, 2, 3, look.topColors?.[0] ?? P.feld)
    }
    return
  }

  const towelH = 4
  const legTop = towelTop + towelH
  const feetY = rig.legs === "jump" ? 23 : 26
  if (robe) {
    const [robeColor, robeShade] = look.topColors ?? [P.white, P.whiteShade]
    c.rect(7, towelTop, 7, feetY - towelTop, robeColor)
    c.vline(7, towelTop, feetY - towelTop, robeShade)
    c.hline(7, towelTop, 7, look.trim ?? P.red)
    const hem =
      rig.legs === "walk0" ? [6, 14] : rig.legs === "walk1" ? [7, 13] : [6, 14]
    c.hline(
      hem[0] ?? 6,
      feetY - 1,
      (hem[1] ?? 14) - (hem[0] ?? 6) + 1,
      look.trim ?? robeColor,
    )
    const foot = look.feet === "bare" ? shade : footColor(look)
    c.hline(8, feetY, 2, foot)
    c.hline(11, feetY, 2, foot)
    return
  }

  const wrap = swimsuit ? (look.topColors?.[0] ?? towel) : towel
  const wrapShade = swimsuit ? (look.topColors?.[1] ?? towelShade) : towelShade
  const wrapH = swimsuit ? 2 : towelH
  c.rect(7, towelTop, 7, wrapH, wrap)
  c.vline(7, towelTop, wrapH, wrapShade)
  c.hline(7, towelTop + wrapH - 1, 7, wrapShade)
  if (look.towelStripe) c.hline(7, towelTop + 1, 7, look.towelStripe)
  if (coat) {
    c.rect(7, towelTop, 2, towelH, look.topColors?.[0] ?? P.feld)
    c.rect(12, towelTop, 2, towelH, look.topColors?.[1] ?? P.feldDark)
  }

  const legStart = swimsuit ? towelTop + wrapH : legTop
  const legColor = (y: number) => {
    if (look.feet === "boots" && y >= legTop) return P.black
    if (look.feet === "socks" && y >= feetY - 2) return P.black
    return skin
  }
  const leg = (x: number, color?: string) => {
    for (let y = legStart; y < feetY; y++)
      c.rect(x, y, 2, 1, color ?? legColor(y))
  }
  const foot = (x: number, w2 = 3) => c.hline(x, feetY, w2, footColor(look))

  switch (rig.legs) {
    case "stand":
      leg(8)
      leg(11)
      c.vline(
        8,
        legStart,
        feetY - legStart,
        look.feet === "boots" ? P.black : shade,
      )
      foot(8)
      foot(11)
      break
    case "jump":
      leg(7)
      leg(12)
      foot(6)
      foot(12)
      break
    case "walk0":
      leg(7)
      leg(12)
      c.vline(
        7,
        legStart,
        feetY - legStart,
        look.feet === "boots" ? P.black : shade,
      )
      foot(6)
      foot(12)
      break
    case "walk1":
      leg(9)
      leg(10)
      c.vline(
        9,
        legStart,
        feetY - legStart,
        look.feet === "boots" ? P.black : shade,
      )
      foot(9, 4)
      break
  }
}

const arms = (c: Canvas, look: Look, rig: Rig, frame: Pose) => {
  const [skin, shade] = look.skin
  const sleeve =
    look.top === "robe" || look.top === "coat" || look.top === "camo"
  const armColor = sleeve ? (look.topColors?.[0] ?? skin) : skin
  const armShade = sleeve ? (look.topColors?.[1] ?? shade) : shade
  const torsoTop = rig.hy + 7
  const front = look.belly ? 14 : 13
  switch (rig.arms) {
    case "down":
      if (rig.legs === "lying") return
      c.vline(7, torsoTop, 5, armShade)
      c.set(7, torsoTop + 5, shade)
      c.vline(front, torsoTop, 5, armColor)
      c.set(front, torsoTop + 5, skin)
      break
    case "swing":
      c.vline(7, torsoTop, 4, armShade)
      c.set(6, torsoTop + 4, shade)
      c.vline(front, torsoTop, 4, armColor)
      c.set(front + 1, torsoTop + 4, skin)
      break
    case "forward":
      c.vline(7, torsoTop, 5, armShade)
      c.set(7, torsoTop + 5, shade)
      c.hline(front, torsoTop + 1, 3, armColor)
      c.set(front + 3, torsoTop + 1, skin)
      break
    case "up":
      c.vline(6, rig.hy + 1, 6, armShade)
      c.set(6, rig.hy, shade)
      c.vline(front + 1, rig.hy + 1, 6, armColor)
      c.set(front + 1, rig.hy, skin)
      break
    case "raise":
      c.vline(7, torsoTop, 5, armShade)
      c.set(7, torsoTop + 5, shade)
      c.vline(front + 1, rig.hy + 1, 6, armColor)
      c.set(front + 1, rig.hy, skin)
      break
    case "seated":
      c.vline(7, torsoTop, 4, armShade)
      c.vline(front, torsoTop, 3, armColor)
      c.set(front + 1, torsoTop + 3, skin)
      break
    case "drink":
      c.vline(7, torsoTop, 4, armShade)
      c.vline(front, torsoTop + 1, 3, armColor)
      c.rect(front + 1, rig.hy + 2, 2, 4, P.beerGlass)
      c.set(front + 1, rig.hy + 1, P.beerBrown)
      c.set(front + 2, rig.hy + 2, "#e0a050")
      break
    case "swim":
      break
  }

  if (frame === "windup0" || frame === "windup1") {
    const [t, ts] = look.towel
    const hx = front + 1
    const hy = rig.hy
    if (frame === "windup0") {
      c.rect(hx - 2, hy - 4, 5, 1, t)
      c.rect(hx + 2, hy - 3, 1, 3, ts)
      c.rect(hx - 3, hy - 3, 1, 2, t)
      c.set(hx - 2, hy - 1, ts)
    } else {
      c.rect(hx - 1, hy - 5, 1, 4, t)
      c.rect(hx + 1, hy - 4, 3, 1, ts)
      c.set(hx + 3, hy - 3, t)
      c.set(hx - 2, hy - 2, ts)
    }
  }
  if (frame === "snap") {
    const [t, ts] = look.towel
    const y = torsoTop + 1
    c.hline(front + 4, y, 2, t)
    c.hline(front + 5, y - 1, 2, ts)
    c.set(19, y - 2, P.white)
  }
  if (look.hold === "sack" && (rig.arms === "down" || rig.arms === "swing")) {
    c.rect(1, torsoTop - 3, 6, 7, "#8a5a33")
    c.vline(1, torsoTop - 3, 7, "#6b4426")
    c.hline(2, torsoTop + 3, 5, "#6b4426")
    c.rect(3, torsoTop - 5, 2, 2, "#a8743f")
  }
  if (look.hold === "candle" && (rig.arms === "down" || rig.arms === "swing")) {
    c.rect(front, torsoTop + 2, 1, 3, P.white)
    c.set(front, torsoTop + 1, P.fireHot)
  }
}

export const drawPerson = (person: Person, pose: Pose) => {
  const look: Look = LOOKS[person]
  const rig = rigFor(pose)
  const c = new Canvas(PERSON_W, PERSON_H)
  body(c, look, rig)
  head(c, look, rig)
  face(c, look, rig)
  hat(c, look, rig)
  arms(c, look, rig, pose)
  return withOutline(c)
}

export const peopleFrames = (): Frame[] =>
  (Object.keys(LOOKS) as Person[]).flatMap((person) =>
    POSES.map((pose) => ({
      canvas: drawPerson(person, pose),
      name: `${person}_${pose}`,
    })),
  )
