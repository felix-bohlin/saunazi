import { UNVEILED_H, UNVEILED_W } from "../../src/unveiled.ts"
import { Canvas } from "./canvas.ts"
import { P } from "./palette.ts"
import { LOOKS, withOutline } from "./people.ts"

/**
 * The two who turn out to be someone else, as large as the screen. Each is in
 * three layers: where they are, what they are, and who they seem to be. They
 * are the same people as in the scene, built of the same blocks and colors:
 * flat, with a dark edge around them and no light that rounds them off.
 *
 * Every screen cuts its own piece out of the picture. A phone held upright
 * sees all of the height but only the middle 46 columns, and one on its side
 * sees all of the width but only some 70 rows. The faces are in both.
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

// Agda, who is Eisvogel

const bay = layer((c) => {
  const SHORE = 57
  const random = rng(77)
  const pick = (most: number) => Math.floor(random() * most)
  blocks(c, P.sky0, [0, 0, UNVEILED_W, SHORE])
  blocks(c, "#111830", [0, 0, UNVEILED_W, 22])
  blocks(c, P.sky1, [0, 44, UNVEILED_W, SHORE - 44])
  for (let i = 0; i < 46; i++)
    c.set(pick(UNVEILED_W), pick(42), i % 3 ? "#6a78a8" : "#f0f3ff")
  for (let x = -2; x < UNVEILED_W;) {
    const [w, h] = [7 + pick(7), 5 + pick(8)]
    c.rect(x, SHORE - h, w, h, P.skylineDark)
    c.hline(x, SHORE - h, w, P.bridgeLight)
    for (let y = SHORE - h + 2; y < SHORE - 1; y += 3)
      for (let wx = x + 1; wx < x + w - 1; wx += 3)
        if (random() > 0.75) c.set(wx, y, P.amber)
    x += w
  }
  c.rect(0, SHORE, UNVEILED_W, UNVEILED_H - SHORE, "#6f97b8")
  for (let i = 0; i < 60; i++)
    c.hline(
      pick(UNVEILED_W) - 4,
      SHORE + 1 + pick(UNVEILED_H - SHORE),
      3 + pick(8),
      i % 2 ? "#9fc4d4" : "#557da0",
    )
  // Open water, from the shore to where the boat has come from.
  for (let y = SHORE + 1; y < UNVEILED_H; y++) {
    const step = Math.floor((y - SHORE) / 3)
    const [from, to] = [28 - step * 3, 52 - step]
    c.hline(from - 1, y, to - from + 2, P.ice)
    c.hline(from, y, to - from, P.water0)
    if (y % 4 === 0) c.hline(from + 4 + ((step * 7) % 12), y, 4, P.water2)
  }
  // Eleven of them, close together, and one who rows.
  const [bx, by] = [14, 64]
  for (let index = 0; index < 11; index++) {
    const [x, up] = [bx + 4 + index * 2, index % 2]
    c.rect(x, by - 2 - up, 2, 2 + up, index % 2 ? P.steel : P.navy)
    c.set(x, by - 3 - up, "#e0b896")
  }
  blocks(c, "#5b7a52", [bx, by - 3, 2, 3])
  blocks(c, "#f3cfab", [bx, by - 5, 2, 2])
  blocks(c, "#d8a234", [bx, by - 6, 2, 1])
  blocks(c, P.deckDeep, [bx - 1, by, 28, 3])
  blocks(c, P.deckLight, [bx - 2, by, 30, 1])
})

/** A kingfisher on its way up. */
const bird = layer((c) => {
  const [LIGHT, MAIN, DEEP] = ["#7cd0f8", "#2f8cdc", "#1c5cb4"]
  // Both wings are up, in steps.
  for (let step = 0; step < 6; step++) {
    const y = 16 - step * 2
    const wide = 13 - step
    blocks(c, DEEP, [59 - step * 2, y, wide, 2], [73 + step, y, wide, 2])
    blocks(
      c,
      MAIN,
      [63 - step * 2, y, wide - 4, 2],
      [73 + step, y, wide - 5, 2],
    )
  }
  blocks(c, DEEP, [54, 21, 8, 3])
  blocks(c, MAIN, [60, 17, 20, 5], [76, 12, 9, 8])
  blocks(c, LIGHT, [64, 17, 12, 1], [77, 12, 6, 1])
  blocks(c, "#f09a4c", [61, 22, 18, 2], [80, 17, 4, 2])
  blocks(c, "#c8602c", [63, 24, 13, 1])
  blocks(c, P.white, [77, 17, 3, 2])
  blocks(c, INK, [81, 14, 2, 2])
  c.set(81, 14, "#ffffff")
  blocks(c, P.steelLight, [85, 15, 8, 1])
  blocks(c, P.steel, [85, 16, 5, 1])
  withOutline(c)
})

const agda = layer((c) => {
  const look = LOOKS["agda"]!
  const [skin, shade] = look.skin
  const [fur, under] = look.hatColors
  const [suit, fold] = look.towel
  const [tuft, white, grey] = ["#bfae98", "#ece7dc", "#b8b0a4"]
  // Round shoulders, and a bathing suit whatever the weather.
  blocks(c, skin, [55, 69, 29, 2], [52, 71, 35, 2], [51, 73, 34, 27])
  blocks(c, shade, [51, 73, 4, 27])
  blocks(c, suit, [59, 69, 4, 6], [76, 69, 4, 6], [57, 75, 25, 25])
  blocks(c, fold, [57, 75, 3, 25])
  // The arm that holds up the lamp, bent at the elbow.
  blocks(c, skin, [84, 73, 5, 12], [86, 80, 10, 6], [91, 54, 5, 30])
  blocks(c, shade, [87, 85, 8, 1])
  blocks(c, INK, [85, 80, 1, 6])
  // The face, with the hair that comes out from under the hat around it.
  blocks(c, skin, [60, 42, 21, 19], [62, 61, 17, 2])
  blocks(c, shade, [63, 62, 15, 2])
  blocks(
    c,
    white,
    [55, 42, 7, 13],
    [56, 55, 6, 4],
    [62, 42, 3, 4],
    [78, 42, 3, 3],
  )
  blocks(
    c,
    grey,
    [55, 46, 1, 6],
    [58, 45, 1, 9],
    [57, 57, 4, 2],
    [61, 49, 1, 6],
  )
  // A nose that has been out in all weathers.
  blocks(c, skin, [79, 50, 4, 2], [79, 52, 5, 3])
  blocks(c, "#f2b0a0", [82, 52, 2, 2])
  blocks(c, shade, [79, 55, 4, 1])
  // She looks towards the lamp, from under lids that are a little heavy.
  for (const x of [66, 74]) {
    blocks(c, P.white, [x, 50, 4, 3])
    blocks(c, INK, [x + 2, 50, 2, 3])
    blocks(c, "#6a4a48", [x - 1, 49, 5, 1])
    blocks(c, shade, [x, 53, 3, 1])
    blocks(c, "#b4aea6", [x - 1, 46, 5, 2])
  }
  blocks(
    c,
    shade,
    [63, 49, 2, 1],
    [62, 51, 3, 1],
    [63, 53, 2, 1],
    [70, 44, 6, 1],
  )
  blocks(c, "#f2b0a0", [65, 55, 4, 2])
  // A small smile that keeps most of it to herself.
  blocks(
    c,
    shade,
    [71, 55, 1, 2],
    [70, 57, 1, 2],
    [69, 59, 1, 2],
    [73, 61, 4, 1],
  )
  blocks(c, "#8a4640", [73, 59, 5, 1], [78, 58, 1, 1], [72, 58, 1, 1])
  // The scarf, wound around once with its end hanging down.
  const [red, dark] = [P.red, P.redDark]
  blocks(
    c,
    red,
    [57, 63, 25, 6],
    [59, 62, 3, 1],
    [79, 62, 3, 1],
    [63, 69, 7, 17],
  )
  blocks(c, dark, [57, 68, 25, 1], [63, 69, 1, 17])
  for (let x = 60; x < 81; x += 4) blocks(c, dark, [x, 65, 1, 2])
  blocks(c, P.white, [63, 79, 7, 2], [63, 83, 7, 1])
  for (let x = 63; x < 70; x += 2) blocks(c, red, [x, 86, 1, 2])
  // The hat, which is most of what anyone remembers of her: tall and square,
  // of fur that stands out at the edges.
  blocks(c, fur, [56, 27, 26, 2], [54, 29, 30, 12], [53, 32, 32, 7])
  blocks(c, tuft, [57, 27, 2, 1], [64, 27, 3, 1], [72, 27, 2, 1])
  blocks(c, under, [54, 39, 30, 3], [53, 38, 1, 2], [84, 38, 1, 2])
  for (let x = 55; x < 84; x += 6) {
    blocks(c, tuft, [x, 30, 3, 3])
    if (x < 79) blocks(c, tuft, [x + 3, 34, 3, 2])
    blocks(c, under, [x, 36, 3, 3])
    blocks(c, under, [x + 1, 42, 3, 1])
  }
  withOutline(c)

  // The lamp, and the hand around the ring of it.
  const lamp = new Canvas(c.width, c.height)
  blocks(lamp, P.steelLight, [89, 41, 7, 2], [87, 43, 11, 2], [87, 53, 11, 2])
  blocks(lamp, P.steel, [88, 45, 9, 8])
  blocks(lamp, "#2f8cdc", [89, 45, 7, 8])
  blocks(lamp, "#9adcff", [90, 46, 5, 6])
  blocks(lamp, "#ffffff", [91, 47, 3, 4])
  blocks(lamp, skin, [88, 37, 8, 4])
  blocks(lamp, shade, [90, 39, 1, 2], [93, 39, 1, 2])
  withOutline(lamp)
  c.blit(lamp, 0, 0)
})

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
  "agda-back": bay,
  "agda-behind": bird,
  "agda-front": agda,
  "kallfors-back": wall,
  "kallfors-behind": officer,
  "kallfors-front": kallfors,
}
