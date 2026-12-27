import { UNVEILED_H, UNVEILED_W } from "../../src/unveiled.ts"
import { Canvas } from "./canvas.ts"
import { P } from "./palette.ts"
import { LOOKS, withOutline } from "./people.ts"

/**
 * Whoever turns out to be someone else, as large as the screen. It is in
 * three layers: where they are, what they are, and who they seem to be. They
 * are the same as in the scene, built of the same blocks and colors: flat,
 * with a dark edge around them and no light that rounds them off.
 *
 * Every screen cuts its own piece out of the picture. A phone held upright
 * sees all of the height but only the middle 46 columns, and one on its side
 * sees all of the width but only some 70 rows. The face is in both.
 */
const layer = (draw: (c: Canvas) => void) => {
  const c = new Canvas(UNVEILED_W, UNVEILED_H)
  draw(c)
  return c
}

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

type Block = readonly [x: number, y: number, w: number, h: number]

const blocks = (c: Canvas, color: string, ...all: Block[]) => {
  for (const block of all) c.rect(...block, color)
}

const INK = P.outline

// Kallfors, who is Oberst von Kaltfuß

const wall = layer((c) => {
  const random = rng(31)
  for (let y = -3, row = 0; y < UNVEILED_H; y += 9, row++) {
    const tone = row % 2 ? P.interior : "#b87848"
    c.rect(0, y, UNVEILED_W, 9, tone)
    c.hline(0, y, UNVEILED_W, P.interiorLight)
    c.hline(0, y + 8, UNVEILED_W, P.interiorDeep)
    for (let i = 0; i < 7; i++)
      c.hline(
        Math.floor(random() * UNVEILED_W) - 6,
        y + 2 + Math.floor(random() * 5),
        5 + Math.floor(random() * 12),
        P.interiorDark,
      )
    c.vline(Math.floor(random() * UNVEILED_W), y + 1, 7, P.interiorDeep)
  }
})

/** What the fire makes of him on the wall: a tall cap and a high collar. */
const officer = layer((c) => {
  const X = 78
  const DARK = "#4a2622"
  const rows = (y: number, h: number, half: number) =>
    c.rect(X - half, y, half * 2, h, DARK)
  // The crown is wider than the head that it is on.
  rows(14, 2, 8)
  rows(16, 2, 15)
  rows(18, 2, 20)
  rows(20, 4, 22)
  rows(24, 2, 20)
  rows(26, 2, 17)
  rows(28, 4, 15)
  // The peak, a face and a collar.
  rows(32, 3, 18)
  rows(35, 27, 14)
  rows(62, 9, 12)
  // Shoulders that stand straight out, with braid.
  rows(70, 2, 34)
  rows(72, 28, 38)
  for (let x = X - 37; x < X + 38; x += 3)
    if (Math.abs(x - X) > 26) c.rect(x, 78, 1, 3, P.interiorDark)
  c.rect(X - 15, 28, 30, 1, P.interiorDark)
  c.rect(X - 2, 21, 4, 3, P.amberDeep)
})

/** He faces the other way from how he is drawn here, for the scar to show. */
const kallfors = layer((c) => {
  const look = LOOKS["kallfors"]!
  const [skin, shade] = look.skin
  const [hair, back] = look.hatColors
  const [RED, DEEP, DARK] = ["#e2674c", "#d8553a", "#a83a2c"]
  blocks(c, skin, [56, 74, 36, 2], [53, 76, 42, 24])
  blocks(c, shade, [53, 76, 5, 24], [72, 86, 12, 2])
  // The towel over his shoulder, where the other coat had its braid.
  blocks(c, look.towel[0], [57, 74, 11, 26])
  blocks(c, look.towel[1], [57, 74, 2, 26])
  blocks(c, look.towelStripe!, [57, 88, 11, 4])
  blocks(c, DEEP, [64, 70, 15, 5])
  blocks(c, DARK, [64, 72, 15, 2])

  blocks(c, RED, [61, 41, 22, 29])
  blocks(c, DEEP, [61, 52, 4, 18], [64, 68, 18, 2])
  blocks(c, RED, [83, 51, 3, 3])
  blocks(c, DARK, [60, 50, 2, 4])
  // A mouth that has stopped speaking Swedish.
  blocks(c, INK, [67, 57, 17, 12])
  blocks(c, P.white, [68, 57, 15, 3], [69, 66, 13, 2])
  blocks(c, "#6e1f1c", [69, 60, 13, 6])
  blocks(c, "#d8685e", [71, 63, 9, 3])
  // Eyes with a lot of white in them, under brows that press down.
  blocks(c, P.white, [65, 47, 7, 7], [76, 47, 7, 7])
  blocks(c, INK, [69, 50, 2, 2], [77, 50, 2, 2])
  blocks(c, INK, [63, 44, 5, 3], [66, 46, 4, 3], [69, 47, 4, 3])
  blocks(c, INK, [80, 44, 4, 3], [78, 46, 4, 3], [75, 47, 4, 3])
  blocks(c, DARK, [73, 43, 1, 3], [75, 43, 1, 3])
  // The scar, which no sledge ever gave anyone.
  blocks(c, "#fff6e8", [60, 54, 3, 3], [62, 57, 3, 3], [64, 60, 3, 3])
  // Hair that has been in order for eight years, up to now.
  blocks(c, hair, [59, 36, 22, 5], [80, 38, 3, 3])
  blocks(c, back, [57, 39, 5, 11], [60, 41, 4, 2])
  blocks(c, "#77747a", [67, 37, 7, 2])
  blocks(
    c,
    hair,
    [61, 32, 3, 4],
    [70, 31, 3, 5],
    [78, 33, 3, 3],
    [72, 41, 2, 2],
  )
  withOutline(c)
  for (const [x, y] of [
    [53, 45],
    [88, 40],
    [90, 58],
    [51, 60],
    [86, 80],
    [61, 65],
  ] as const) {
    c.rect(x, y, 1, 1, "#9adcff")
    c.rect(x - 1, y + 1, 3, 2, "#9adcff")
  }
}).mirrored()

export const unveiled = {
  "kallfors-back": wall,
  "kallfors-behind": officer,
  "kallfors-front": kallfors,
}
