import {
  FRAMES,
  INTRO,
  SHOUT_H,
  shoutFrame,
  SHOUTS,
  type Shouter,
} from "../../src/shouts.ts"
import { Canvas, type Frame } from "./canvas.ts"
import { mix, P } from "./palette.ts"
import { bust, headAt, LOOKS, type Look, withOutline } from "./people.ts"

/**
 * Portraits that act. They have the same pixels, colors and faces as the
 * people in the scene. What is extreme is how far a face goes: jaws drop, heads
 * grow long, hats jump. Nothing is drawn around them that could not be in a
 * sauna, which is sweat, tears and steam.
 */
export const EXPRESSIONS = [
  "calm",
  "rage",
  "shock",
  "tears",
  "joy",
  "smug",
  "nervous",
  "overheated",
  "deadpan",
  "asleep",
  "scheming",
  "smitten",
  "eureka",
  "spent",
] as const

export type Expression = (typeof EXPRESSIONS)[number]

/** The frame is 16x16, as for any portrait. A head may rise out of it. */
export const WINDOW = { h: 16, w: 16, x: 4, y: 8 }
export const SIZE = 24
/** Top left of a face of 8x7. */
const HEAD = { x: 8, y: 14 }

export const INK = P.outline
const SWEAT = "#9adcff"
export const MOUTH = "#6e1f1c"
const TONGUE = "#d8685e"
const STEAM = "#f4f1e8b8"

/** Draws from the top left of a face. */
export type Pen = {
  dots: (color: string, ...at: [number, number][]) => void
  rect: (x: number, y: number, w: number, h: number, color: string) => void
}

const penAt = (c: Canvas, x: number, y: number): Pen => ({
  dots: (color, ...at) => {
    for (const [dx, dy] of at) c.set(x + dx, y + dy, color)
  },
  rect: (dx, dy, w, h, color) => c.rect(x + dx, y + dy, w, h, color),
})

export type Kit = {
  brow: string
  glasses: boolean
  lid: string
  lips: string
  look: Look
  walrus: boolean
  white: string
}

const kitOf = (look: Look): Kit => {
  const has = (extra: Look["extras"][number]) => look.extras.includes(extra)
  const glasses = has("roundGlasses")
  return {
    brow: mix(look.hair ?? INK, INK, 0.45),
    glasses,
    lid: mix(look.skin[1], INK, 0.3),
    lips: has("lipstick") ? "#d23c56" : INK,
    look,
    walrus: has("walrus"),
    white: glasses ? "#cfeaff" : P.white,
  }
}

export type Part = {
  /** How far the chin drops. */
  chin?: number
  draw: (pen: Pen, kit: Kit) => void
  dx?: number
  dy?: number
  /** How far a hat jumps, or hair stands up. */
  hop?: number
  /** Whether to show a neck, for a head that is held high. */
  neck?: boolean
  /** Sweat and steam, which go in front and may leave the frame. */
  over?: (pen: Pen) => void
  skin?: (row: number, color: string) => string
  /** How much longer the forehead gets. */
  tall?: number
  /** How far the ends of the whiskers go down, or up. */
  whiskers?: number
  /** How much wider the head is than in the sauna. */
  wide?: number
}

/** 0 to 1 over some pictures, fast at first. */
const ease = (t: number, from: number, to: number) => {
  const at = Math.max(0, Math.min(1, (t - from) / (to - from)))
  return 1 - (1 - at) ** 2
}

const cycle = (t: number, period: number) =>
  (((t % period) + period) % period) / period

const wave = (t: number, period: number, size: number) =>
  Math.round(Math.sin(cycle(t, period) * Math.PI * 2) * size)

// What faces are made of

const plainEyes = ({ rect }: Pen, y = 2) => {
  rect(3, y, 1, 2, INK)
  rect(6, y, 1, 2, INK)
}

const shutEyes = ({ rect }: Pen, { lid }: Kit, y = 3) => {
  rect(2, y, 3, 1, lid)
  rect(6, y, 2, 1, lid)
}

/** Whites as large as a face has room for, with a pupil at `x`, `y`. */
export const wideEyes = (
  { dots, rect }: Pen,
  { lid, look, white }: Kit,
  h: number,
  x: number,
  y: number,
  top = 4 - h,
) => {
  rect(2, top, 3, h, white)
  rect(6, top, 3, h, white)
  // The far one bulges over the edge of the face.
  rect(9, top, 1, h, INK)
  // Sockets, or pale skin and white eyes run together.
  rect(2, top - 1, 3, 1, lid)
  rect(6, top - 1, 3, 1, lid)
  rect(5, top, 1, h, look.skin[1])
  dots(INK, [2 + x, top + y], [6 + x, top + y])
}

/** Whites of two by two, the size that eyes are otherwise. */
const eyes = ({ dots, rect }: Pen, { white }: Kit, pupil: 0 | 1, low = 1) => {
  rect(3, 2, 2, 2, white)
  rect(6, 2, 2, 2, white)
  dots(INK, [3 + pupil, 2 + low], [6 + pupil, 2 + low])
}

/** Where the mouth is, which whiskers push down. */
export const lipLine = ({ walrus }: Kit) => (walrus ? 6 : 5)

/** Wide open. Teeth are on the top row, and a tongue at the bottom. */
const gape = (
  { rect }: Pen,
  kit: Kit,
  {
    h,
    teeth = false,
    w = 4,
    x = 4,
  }: { h: number; teeth?: boolean; w?: number; x?: number },
) => {
  const y = lipLine(kit)
  rect(x, y, w, h, kit.lips)
  if (h > 2) rect(x + 1, y + 1, w - 2, h - 2, MOUTH)
  if (teeth) rect(x + 1, y + (h > 3 ? 1 : 0), w - 2, 1, P.white)
  if (h > 4) rect(x + 1, y + h - 2, w - 2, 1, TONGUE)
}

/** Drops on their way down the side of a head. */
const sweat = ({ rect }: Pen, t: number, ...at: [number, number][]) => {
  for (const [x, late] of at) {
    const far = cycle(t + late, 12)
    rect(x, Math.round(-1 + far * 9), 1, far < 0.2 ? 1 : 2, SWEAT)
  }
}

/** The way it rises from the stones. */
const steam = ({ rect }: Pen, t: number, ...at: [number, number, number][]) => {
  for (const [x, y, late] of at) {
    const far = cycle(t + late, 12)
    const up = Math.round(y - far * 7)
    const drift = x + (far > 0.5 ? Math.sign(x - 4) : 0)
    if (far < 0.3) rect(drift, up, 1, 2, STEAM)
    else if (far < 0.75) {
      rect(drift - 1, up, 3, 2, STEAM)
      rect(drift, up - 1, 2, 1, STEAM)
    } else rect(drift - 1, up, 2, 1, "#f4f1e870")
  }
}

const hot = (amount: number) => (_: number, color: string) =>
  mix(color, "#d8301c", amount)

type Act = (t: number, kit: Kit) => Part

/** `t` runs over `FRAMES`. What goes around has to fit in its loop of 24. */
const ACTS: Record<Expression, Act> = {
  asleep: (t) => {
    // Each breath opens the mouth further, until they wake themselves.
    const at = (t + 16) % 24
    const woken = at >= 20
    const open = woken ? 0 : Math.round(Math.sin((at / 20) * Math.PI) * 4)
    return {
      chin: Math.max(0, open - 1),
      draw: (pen, kit) => {
        if (woken) {
          eyes(pen, kit, at < 22 ? 1 : 0)
          pen.rect(5, lipLine(kit), 2, 1, kit.lips)
          return
        }
        shutEyes(pen, kit)
        if (open > 1) gape(pen, kit, { h: open + 1, w: 4 })
        else pen.rect(5, lipLine(kit), 2, 1, kit.lips)
        // It has been a long night.
        pen.rect(4, lipLine(kit) + 1, 1, 1 + open, SWEAT)
      },
      dx: woken ? 0 : 1,
      dy: woken ? -1 : open > 2 ? 0 : 1,
      hop: at === 20 || at === 21 ? 2 : 0,
    }
  },

  calm: (t) => ({
    draw: (pen, kit) => {
      if (t === INTRO + 10 || t === INTRO + 11) shutEyes(pen, kit)
      else plainEyes(pen)
      pen.rect(5, lipLine(kit), 2, 1, kit.walrus ? MOUTH : kit.lid)
    },
  }),

  deadpan: (t) => {
    // One lid comes down, then the other. Nothing else happens.
    const l = t - INTRO
    const left = l >= 6 && l < 16
    const right = l >= 10 && l < 18
    const long = t < 3 ? 0 : 1
    return {
      chin: long,
      draw: (pen, kit) => {
        const { rect } = pen
        rect(2, 2, 3, 2, kit.white)
        rect(6, 2, 2, 2, kit.white)
        rect(3, 2, 1, 2, INK)
        rect(6, 2, 1, 2, INK)
        rect(2, left ? 3 : 1, 3, 1, kit.lid)
        rect(6, right ? 3 : 1, 2, 1, kit.lid)
        if (left) rect(2, 2, 3, 1, kit.look.skin[0])
        if (right) rect(6, 2, 2, 1, kit.look.skin[0])
        rect(3, lipLine(kit) + (kit.walrus ? 0 : 1), 5, 1, kit.lips)
      },
      tall: long,
    }
  },

  eureka: (t, kit) => {
    const on = t >= 4
    const jump = on ? ([4, 4, 3, 2][t - 4] ?? 1) : 0
    return {
      chin: on ? 2 : 0,
      draw: (pen) => {
        if (!on) {
          eyes(pen, kit, 1, 0)
          pen.dots(kit.brow, [2, 1], [3, 1], [6, 2], [7, 2])
          pen.rect(5, lipLine(kit), 3, 1, kit.lips)
          return
        }
        const look = t % 12 < 6 ? 1 : 2
        wideEyes(pen, kit, 3, look, 1, 0)
        pen.rect(2, -2, 3, 1, kit.brow)
        pen.rect(6, -2, 3, 1, kit.brow)
        gape(pen, kit, { h: 4, teeth: true, w: 5, x: 3 })
      },
      dy: on ? (t < 6 ? -2 : t % 6 < 3 ? -1 : 0) : 1,
      hop: jump,
      tall: on ? 2 : 0,
    }
  },

  joy: (t) => {
    const on = t >= 3
    const ha = on && t % 6 < 3
    return {
      chin: on ? (ha ? 3 : 2) : 0,
      draw: (pen, kit) => {
        const { dots } = pen
        if (!on) {
          shutEyes(pen, kit)
          pen.rect(4, lipLine(kit), 4, 1, kit.lips)
          return
        }
        dots(INK, [2, 3], [3, 2], [4, 3], [6, 3], [7, 2], [8, 3])
        dots("#e8604a", [2, 4], [3, 4], [8, 4])
        gape(pen, kit, { h: ha ? 5 : 4, teeth: true, w: 6, x: 3 })
        // Laughs until it runs.
        if (t % 12 < 8) dots(SWEAT, [1, 3 + ((t % 12) >> 1)])
      },
      dx: ha ? -1 : 0,
      dy: on ? (ha ? -2 : 0) : 1,
      hop: ha ? 1 : 0,
    }
  },

  nervous: (t) => {
    const l = t % 24
    const right = (l >= 4 && l < 10) || (l >= 14 && l < 16) || l >= 19
    return {
      draw: (pen, kit) => {
        wideEyes(pen, kit, 3, right ? 2 : 0, 1)
        pen.dots(kit.brow, [2, 1], [3, 0], [4, 0], [6, 0], [7, 0], [8, 1])
        // It cannot decide what to do either.
        const y = lipLine(kit)
        for (let i = 0; i < 6; i++)
          pen.dots(kit.lips, [2 + i, y + (((i + (t >> 1)) >> 1) % 2)])
      },
      dx: t % 2 ? 1 : 0,
      dy: 1,
      over: (pen) =>
        sweat(
          pen,
          t,
          [-1, 0],
          [1, 7],
          [9, 4],
          ...(t > 6 ? [[4, 9] as [number, number]] : []),
        ),
      skin: (row, color) => mix(color, "#b9c4d8", row < 3 ? 0.4 : 0.15),
      tall: 1,
    }
  },

  overheated: (t) => {
    const heat = ease(t, 0, 8)
    const sway = wave(t, 24, 2)
    const pant = t % 8 < 4 ? 0 : 1
    return {
      chin: Math.round(heat * 3),
      draw: (pen, kit) => {
        const { rect } = pen
        // The eyes have each gone their own way.
        rect(2, 2, 3, 2, kit.white)
        rect(6, 2, 2, 2, kit.white)
        const l = Math.floor((t % 24) / 6)
        const spin = [
          [2, 2],
          [4, 2],
          [4, 3],
          [2, 3],
        ][l] ?? [2, 2]
        pen.dots(INK, [spin[0]!, spin[1]!], [l % 3 ? 6 : 7, l < 2 ? 3 : 2])
        rect(2, 1, 3, 1, kit.lid)
        rect(6, 1, 2, 1, kit.lid)
        gape(pen, kit, { h: 3, w: 5, x: 3 })
        rect(5, lipLine(kit) + 1, 2, 3 + pant, TONGUE)
      },
      dx: sway,
      dy: Math.abs(sway) > 1 ? 1 : 0,
      over: (pen) => {
        steam(pen, t, [0, -4, 0], [8, -3, 6])
        sweat(pen, t, [0, 2], [8, 8])
      },
      skin: hot(heat * 0.6),
    }
  },

  rage: (t) => {
    const heat = ease(t, 0, 7)
    const on = t >= 4
    const roar = on && t % 6 < 4
    return {
      chin: on ? (roar ? 4 : 2) : 0,
      draw: (pen, kit) => {
        const { dots, rect } = pen
        rect(2, 2, 3, 2, on ? kit.white : kit.look.skin[0])
        rect(6, 2, 3, 2, on ? kit.white : kit.look.skin[0])
        if (on) rect(9, 2, 1, 2, INK)
        dots(INK, [4, 3], [6, 3])
        // The brows meet in the middle, and take half the eyes with them.
        dots(kit.brow, [1, 0], [2, 1], [3, 1], [3, 2], [4, 2])
        dots(kit.brow, [9, 0], [8, 1], [7, 1], [7, 2], [6, 2], [5, 2])
        const y = lipLine(kit)
        if (!on) {
          rect(4, y, 4, 1, INK)
          return
        }
        const h = roar ? 5 : 3
        rect(2, y, 7, h, INK)
        rect(3, y, 5, 1, P.white)
        rect(3, y + 1, 5, h - 2, roar ? MOUTH : INK)
        rect(3, y + h - 2, 5, 1, P.white)
        if (roar) rect(4, y + 2, 3, 1, TONGUE)
      },
      dx: on ? ([0, 1, 0, -1][t % 4] ?? 0) : 0,
      dy: on ? (roar ? -1 : 0) : 1,
      hop: roar ? 1 : 0,
      over: (pen) => {
        if (t > 5) steam(pen, t, [-2, 2, 0], [10, 2, 6])
      },
      // It fills from below.
      skin: (row, color) =>
        mix(color, "#d8301c", row > 7 - heat * 9 ? 0.25 + heat * 0.4 : 0),
    }
  },

  scheming: (t) => {
    const grin = Math.round(ease(t, 2, 8) * 3)
    const side = t % 24 < 12 ? 0 : 1
    return {
      chin: grin > 1 ? 1 : 0,
      draw: (pen, kit) => {
        const { dots, rect } = pen
        // Only a slit is left of the eyes, and it follows you.
        rect(2, 2, 3, 1, kit.lid)
        rect(6, 2, 2, 1, kit.lid)
        rect(2, 3, 3, 1, kit.white)
        rect(6, 3, 2, 1, kit.white)
        dots(INK, [3 + side, 3], [6 + side, 3])
        dots(kit.brow, [2, 0], [3, 1], [4, 2], [8, 0], [7, 1], [6, 2])
        const y = lipLine(kit)
        rect(5 - grin, y, 2 + grin * 2 - (grin > 2 ? 1 : 0), 2, INK)
        if (grin) {
          rect(6 - grin, y, grin * 2 - (grin > 2 ? 1 : 0), 1, P.white)
          dots(INK, [4 - grin, y - 1], [7 + Math.min(2, grin), y - 1])
        }
      },
      dy: t >= 8 && t % 4 < 2 ? 2 : 1,
      skin: (row, color) =>
        mix(color, "#3a2440", row < 4 ? ease(t, 0, 6) * 0.45 : 0.1),
    }
  },

  shock: (t) => {
    const on = t >= 2
    const far = on ? (t < 4 ? 6 : 5) : 0
    return {
      chin: far,
      draw: (pen, kit) => {
        if (!on) {
          shutEyes(pen, kit)
          pen.rect(5, lipLine(kit), 2, 1, kit.lips)
          return
        }
        const [x, y] = [
          [1, 1],
          [1, 2],
          [2, 1],
          [1, 1],
        ][(t >> 1) % 4] as [number, number]
        wideEyes(pen, kit, 4, x, y, -1)
        gape(pen, kit, { h: far + 1, teeth: true, w: 4 })
      },
      dx: on ? ([0, 1][t % 2] ?? 0) : 0,
      dy: on ? (t < 4 ? -2 : -1) : 2,
      hop: on ? ([2, 4, 5, 5, 4, 3][t - 2] ?? (t % 6 < 3 ? 2 : 1)) : 0,
      over: (pen) => {
        if (t > 3) sweat(pen, t, [-1, 0], [1, 6])
      },
      skin: (row, color) => mix(color, "#aebad2", on && row < 5 ? 0.45 : 0),
      tall: on ? 2 : 0,
    }
  },

  smitten: (t, kit) => {
    const sigh = cycle(t, 24)
    const melt = Math.round(ease(t, 0, 7) * 2)
    return {
      chin: sigh > 0.5 ? 1 : 0,
      draw: (pen) => {
        const { dots, rect } = pen
        // Large and wet, as on a cow.
        rect(2, 1, 3, 3, INK)
        rect(6, 1, 3, 3, INK)
        dots(P.white, [3, 1], [7, 1], [3 + (t % 6 < 3 ? 1 : 0), 3], [7, 3])
        dots(kit.brow, [2, -1], [3, -1], [7, -1], [8, -1])
        rect(1, 4, 3, melt > 1 ? 2 : 1, "#e8604a")
        dots("#e8604a", [8, 4])
        const y = lipLine(kit)
        rect(4, y + 1, 4, 1, kit.lips)
        dots(kit.lips, [3, y], [8, y])
        if (sigh > 0.5) rect(5, y + 2, 2, 1, MOUTH)
      },
      dx: wave(t, 24, 2),
      dy: sigh > 0.5 ? 1 : 0,
      hop: sigh > 0.25 && sigh < 0.4 ? 1 : 0,
      skin: (_, color) => mix(color, "#f0705c", melt * 0.12),
      tall: 1,
    }
  },

  smug: (t) => {
    const on = t >= 3
    const l = t % 24
    const up = on && (l < 3 || (l > 5 && l < 9)) ? 1 : 0
    return {
      chin: on ? 1 : 0,
      draw: (pen, kit) => {
        const { dots, rect } = pen
        if (!on) {
          plainEyes(pen)
          rect(5, lipLine(kit), 2, 1, kit.lips)
          return
        }
        rect(2, 2, 3, 1, kit.lid)
        rect(6, 2, 2, 1, kit.lid)
        rect(2, 3, 3, 1, kit.white)
        rect(6, 3, 2, 1, kit.white)
        dots(INK, [4, 3], [7, 3])
        rect(2, 1, 3, 1, kit.brow)
        // The other brow has a life of its own.
        rect(6, -up, 1, 1, kit.brow)
        rect(7, -1 - up, 2, 1, kit.brow)
        // The smile goes on up the cheek.
        const y = lipLine(kit)
        rect(2, y, 6, 1, INK)
        if (!kit.walrus) dots(INK, [1, y - 1], [8, y - 1])
        rect(3, y, 5, 1, P.white)
        rect(3, y + 1, 5, 1, kit.lips)
      },
      dx: on ? -1 : 0,
      dy: on ? (cycle(t, 12) < 0.5 ? -2 : -1) : 0,
      tall: on ? 1 : 0,
    }
  },

  spent: (t) => {
    // All of it slides down, and is hauled up again.
    const l = (t + 16) % 24
    const slump = t < INTRO ? t / 2 : l < 20 ? 1 + l / 6 : 1
    const deep = Math.min(4, Math.round(slump))
    return {
      chin: deep,
      draw: (pen, kit) => {
        const { dots, rect } = pen
        const low = deep > 2 ? 1 : 0
        rect(2, 2 + low, 3, 2, kit.white)
        rect(6, 2 + low, 2, 2, kit.white)
        rect(2, 1 + low, 3, deep > 3 ? 2 : 1, kit.lid)
        rect(6, 1 + low, 2, deep > 3 ? 2 : 1, kit.lid)
        dots(INK, [3, 3 + low], [6, 3 + low])
        // Bags to match.
        rect(2, 4 + low, 3, 1, kit.lid)
        rect(6, 4 + low, 2, 1, kit.lid)
        dots(kit.brow, [2, 1 + low], [3, low], [7, low], [8, 1 + low])
        const y = lipLine(kit) + (kit.walrus ? 0 : 1)
        rect(4, y, 3, Math.max(1, deep), kit.lips)
        if (deep > 2) rect(5, y + 1, 1, deep - 2, MOUTH)
      },
      dy: deep > 2 ? 1 : 0,
      skin: (_, color) => mix(color, "#a9aab2", ease(t, 0, 8) * 0.5),
    }
  },

  tears: (t) => {
    const on = t >= 4
    const sob = t % 6 < 3 ? 0 : 1
    return {
      chin: on ? 3 + sob : 0,
      draw: (pen, kit) => {
        const { dots, rect } = pen
        dots(kit.brow, [2, 1], [3, 0], [4, -1], [6, -1], [7, 0], [8, 1])
        if (!on) {
          eyes(pen, kit, 0)
          rect(3, 4, 1, 1, SWEAT)
          for (let i = 0; i < 4; i++)
            dots(kit.lips, [4 + i, lipLine(kit) + ((i + t) % 2)])
          return
        }
        rect(2, 3, 3, 1, INK)
        rect(6, 3, 3, 1, INK)
        dots(INK, [4, 2], [6, 2])
        gape(pen, kit, { h: 4 + sob, w: 4 })
      },
      dy: on ? sob - 1 : 0,
      over: ({ rect }) => {
        if (!on) return
        const deep = Math.min(9, (t - 3) * 3)
        for (const x of [2, 8])
          for (let i = 0; i < deep; i++)
            rect(
              x,
              4 + i,
              2,
              1,
              (i - t + 60) % 4 === 0
                ? "#e4f6ff"
                : (i - t + 60) % 4 === 2
                  ? "#6bb8ea"
                  : SWEAT,
            )
        const far = cycle(t, 6)
        rect(
          Math.round(-1 - far * 3),
          Math.round(3 - Math.sin(far * 3) * 3),
          1,
          1,
          SWEAT,
        )
        rect(
          Math.round(10 + far * 3),
          Math.round(3 - Math.sin(far * 3) * 3),
          1,
          1,
          SWEAT,
        )
      },
      skin: (row, color) => mix(color, "#e8604a", row > 2 ? 0.22 : 0),
    }
  },
}

// Putting it together

const skull = (c: Canvas, x: number, y: number, look: Look, part: Part) => {
  const [skin, shade] = look.skin
  const tone = (row: number, color: string) => part.skin?.(row, color) ?? color
  const top = -(part.tall ?? 0)
  const end = 6 + (part.chin ?? 0)
  const wide = 8 + (part.wide ?? 0)
  for (let row = top; row <= end; row++) {
    const edge = row === top || row === end
    c.hline(
      x + (edge ? 1 : 0),
      y + row,
      edge ? wide - 2 : wide,
      tone(row, row === end ? shade : skin),
    )
    if (!edge) c.set(x, y + row, tone(row, shade))
  }
  c.set(x + 1, y + 3, tone(3, mix(shade, INK, 0.35)))
  c.set(x + 1, y + 4, tone(4, shade))
  c.set(x + wide, y + 4, tone(4, mix(skin, "#fff6e0", 0.35)))
}

const walrus = (
  { dots, rect }: Pen,
  hair: string,
  skin: string,
  ends: number,
) => {
  rect(3, 4, 6, 2, hair)
  dots(hair, [2, 5], [2, 5 + ends], [9, 5 + ends], [9, 5], [3, 6], [8, 6])
  dots(mix(hair, INK, 0.35), [5, 5], [6, 5])
  dots(mix(skin, "#fff6e0", 0.35), [6, 4])
}

/** Draws a hat on a head that is so much wider, by repeating its middle. */
const stretch = (hat: Canvas, middle: number, by: number) => {
  if (by === 0) return hat
  const c = new Canvas(hat.width + by, hat.height)
  c.blit(hat.crop(middle, 0, hat.width - middle, hat.height), middle + by, 0)
  for (let i = 0; i < by; i++)
    c.blit(hat.crop(middle, 0, 1, hat.height), middle + i, 0)
  c.blit(hat.crop(0, 0, middle, hat.height), 0, 0)
  return c
}

/** Puts a face on someone, see-through around them. */
export const compose = (kit: Kit, part: Part, below = 0) => {
  const { look } = kit
  const from = headAt(look, "stand")
  const { body, hat: flat } = bust(look)
  const hat = stretch(flat, from.x + 4, part.wide ?? 0)
  const x = HEAD.x + (part.dx ?? 0)
  const y = HEAD.y + (part.dy ?? 0)
  const tall = part.tall ?? 0
  const hop = part.hop ?? 0
  const hair = look.hair ?? look.hatColors[0]
  const has = (extra: Look["extras"][number]) => look.extras.includes(extra)

  // Room below, so that no line is drawn where the frame cuts them off.
  const c = new Canvas(SIZE, SIZE + 12)
  const pen = penAt(c, x, y)
  if (part.neck) c.rect(HEAD.x + 2, HEAD.y + 5, 5, 3, look.skin[1])
  c.blit(body, HEAD.x - from.x, HEAD.y - from.y)
  skull(c, x, y, look, part)
  const loose = ["parted", "slick", "tufts"].includes(look.hat)
  if (hop && !loose) {
    // What a hat has pressed flat all night.
    pen.rect(1, -tall - 1, 6, 1, hair)
    for (let i = 1; i < 8; i += 2)
      pen.rect(i, -tall - Math.min(3, hop), 1, 3, hair)
  }
  c.blit(hat, x - from.x, y - from.y - tall - (loose ? 0 : hop))
  if (hop && loose)
    for (const [i, extra] of [0, 1, 0, 1].entries()) {
      if (look.hat === "tufts" && i > 1) continue
      const h = Math.min(4, hop) + extra
      const [left, base] = look.hat === "tufts" ? [i - 1, 2] : [i * 2, 0]
      pen.rect(left, base - tall - h, 1, h, look.hatColors[0])
    }
  if (kit.walrus) {
    const ends = part.whiskers ?? (hop ? -1 : part.chin ? 1 : 0)
    walrus(pen, hair, look.skin[0], ends)
  }
  withOutline(c)

  if (kit.glasses) {
    pen.rect(3, 2, 2, 2, kit.white)
    pen.rect(6, 2, 2, 2, kit.white)
  }
  part.draw(pen, kit)
  if (kit.glasses) pen.dots(INK, [0, 2], [1, 2], [5, 2])
  if (has("scar")) pen.dots("#fff6ee", [1, 3], [1, 4], [2, 5])
  if (has("redNose")) pen.rect(8, 4, 2, 2, "#e0443a")
  part.over?.(pen)
  return c.crop(0, 0, SIZE, SIZE + below)
}

export const kitFor = (name: string) => {
  const look = LOOKS[name]
  if (!look) throw new Error(`No one is called ${name}`)
  return kitOf(look)
}

/**
 * One picture of someone. `below` is how much of the body to show under the
 * frame, for where something else cuts them off.
 */
export const portrait = (
  name: string,
  expression: Expression,
  t: number,
  below = 0,
) => {
  const kit = kitFor(name)
  return compose(kit, ACTS[expression](t, kit), below)
}

/** The top row of a head and what is on it. Steam and sweat have no outline. */
const crown = (c: Canvas) => {
  const ink = [1, 3, 5].map((i) => Number.parseInt(INK.slice(i, i + 2), 16))
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const at = (y * c.width + x) * 4
      if (c.data[at + 3] === 255 && ink.every((v, i) => c.data[at + i] === v))
        return y
    }
  return 0
}

/** The faces that are in the night. The rest are drawn, but not packed. */
export const shoutFrames = (): Frame[] =>
  (Object.keys(SHOUTS) as Shouter[]).flatMap((who) => {
    const shown = Array.from({ length: FRAMES }, (_, t) =>
      portrait(who, SHOUTS[who], t, SHOUT_H - SIZE),
    )
    // How high they reach once they are at it, so that they can be fitted in.
    const y = Math.min(...shown.slice(INTRO).map(crown))
    return shown.map((canvas, t) => ({
      canvas,
      head: { x: HEAD.x, y },
      name: shoutFrame(who, t),
    }))
  })
