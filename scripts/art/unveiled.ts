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
  // The moon comes up behind the town, as large as it only is down there.
  for (let y = 7; y < 44; y++) {
    const half = Math.round(Math.sqrt(27 ** 2 - (y - 34) ** 2))
    c.rect(75 - half, y, half * 2, 1, "#f4efd8")
  }
  blocks(c, "#dcd3b4", [53, 27, 5, 3], [93, 37, 6, 4])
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

/** A kingfisher on its way past the moon. */
const bird = layer((c) => {
  const [MAIN, WING] = ["#2f8cdc", "#1f58b0"]
  // One wing behind the other, both up, in steps.
  blocks(c, WING, [66, 15, 2, 2], [67, 16, 3, 2], [68, 18, 4, 2])
  blocks(c, WING, [69, 20, 5, 2], [70, 22, 6, 2])
  blocks(
    c,
    WING,
    [76, 15, 2, 2],
    [75, 17, 3, 2],
    [74, 19, 4, 2],
    [74, 21, 4, 2],
  )
  blocks(c, WING, [63, 25, 4, 2])
  blocks(c, MAIN, [67, 24, 12, 3], [78, 21, 5, 4])
  blocks(c, "#f09a4c", [69, 27, 9, 1], [80, 24, 2, 1])
  blocks(c, P.white, [78, 24, 2, 1])
  blocks(c, INK, [81, 22, 1, 1])
  blocks(c, "#6c7286", [83, 23, 5, 1])
})

/**
 * With her hat pulled down and her scarf pulled up, there is nothing left of
 * her but the eyes. Few and large blocks: what is small only looks like dirt.
 */
const agda = layer((c) => {
  const look = LOOKS["agda"]!
  const [skin, shade] = look.skin
  const [fur, under] = look.hatColors
  const [tuft, white, grey] = ["#bfae98", "#d9d3c6", "#8f8c88"]
  blocks(c, look.towel[0], [52, 80, 46, 20])
  // The face, and the white hair on both sides of it.
  blocks(c, skin, [58, 51, 34, 10])
  blocks(c, white, [57, 49, 4, 12], [89, 49, 4, 12])
  blocks(c, shade, [72, 57, 6, 3], [63, 59, 3, 1], [84, 59, 3, 1])
  // She looks straight out, from under brows that press down. In her eyes is
  // the light of the lamp.
  for (const x of [63, 77]) {
    blocks(c, grey, [x, 51, 10, 2])
    blocks(c, INK, [x, 53, 10, 1])
    blocks(c, P.white, [x + 1, 54, 8, 4])
    blocks(c, "#2f8cdc", [x + 4, 54, 4, 4])
    blocks(c, INK, [x + 5, 54, 2, 4])
    blocks(c, "#ffffff", [x + 4, 54, 1, 1])
  }
  // The scarf, wound around twice with its end hanging down.
  const [red, dark] = [P.red, P.redDark]
  blocks(c, red, [56, 60, 38, 6], [54, 64, 42, 12], [57, 76, 36, 4])
  blocks(c, dark, [54, 64, 2, 12], [54, 69, 42, 1], [56, 77, 38, 3])
  for (let x = 57; x < 94; x += 5) {
    blocks(c, dark, [x, 62, 1, 5], [x + 2, 71, 1, 5])
  }
  blocks(c, red, [60, 78, 8, 22])
  blocks(c, P.white, [60, 84, 8, 3])
  // The hat, which is most of what anyone remembers of her.
  blocks(c, fur, [58, 30, 34, 3], [55, 33, 40, 13])
  blocks(c, under, [55, 46, 40, 5])
  for (let x = 56; x < 95; x += 6) {
    blocks(c, tuft, [x, 34, 3, 3])
    if (x < 90) blocks(c, tuft, [x + 3, 39, 3, 3])
    blocks(c, under, [x, 43, 3, 3])
  }
  withOutline(c)

  // The lamp, and the hand around the ring of it.
  const lamp = new Canvas(c.width, c.height)
  blocks(lamp, P.steelLight, [86, 68, 5, 2], [84, 70, 9, 2], [84, 80, 9, 2])
  blocks(lamp, "#2f8cdc", [85, 72, 7, 8])
  blocks(lamp, "#9adcff", [86, 73, 5, 6])
  blocks(lamp, "#ffffff", [87, 74, 3, 4])
  blocks(lamp, skin, [85, 64, 7, 4])
  blocks(lamp, shade, [87, 66, 1, 2], [89, 66, 1, 2])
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
