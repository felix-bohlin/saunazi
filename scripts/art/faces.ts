import type { Canvas, Frame } from "./canvas.ts"
import { mix, P } from "./palette.ts"
import { drawPerson, headAt, LOOKS, NIGHT, type Look } from "./people.ts"

/** What a face can show beside a line, other than nothing much. */
export const FEELINGS = [
  "angry",
  "happy",
  "sad",
  "scared",
  "smug",
  "uneasy",
] as const

type Feeling = (typeof FEELINGS)[number]

/** Wide enough for a head and a hat, as `faceCrop` cuts it. */
const SIZE = 16

const SWEAT = "#9adcff"
const MOUTH = "#6e1f1c"

/**
 * Draws a feeling over a face that is already there. Hats, whiskers and
 * glasses stay as they are, for they are what says who it is.
 */
const express = (
  c: Canvas,
  look: Look,
  { x, y }: { x: number; y: number },
  feeling: Feeling,
) => {
  const [skin, shade] = look.skin
  const has = (extra: Look["extras"][number]) => look.extras.includes(extra)
  const glasses = has("roundGlasses")
  const whiskers = has("walrus")
  const white = glasses ? "#cfeaff" : P.white
  const hair = mix(look.hair ?? P.outline, P.outline, 0.45)
  const lips = has("lipstick") ? "#d23c56" : mix(shade, P.outline, 0.5)
  const flush = mix(skin, "#e8402a", 0.4)
  // A visor comes down over the brow, which then has to sit below it.
  const visor = look.hat === "cap"
  // And only a bare forehead has room for brows that go right up.
  const bald = look.hat === "tufts" || look.hat === "slick"
  const raised: [number, number][] = bald
    ? [
        [3, 0],
        [4, 0],
        [6, 0],
        [7, 0],
      ]
    : [
        [6, 1],
        [7, 1],
      ]

  c.rect(x + 2, y + 2, 6, 2, skin)
  if (!visor && look.hat !== "parted") c.hline(x + 2, y + 1, 6, skin)
  if (!whiskers) {
    c.hline(x + 2, y + 5, 6, skin)
    c.hline(x + 3, y + 4, 5, skin)
    c.hline(x + 2, y + 6, 5, shade)
  }
  if (glasses) {
    c.rect(x + 3, y + 2, 2, 2, white)
    c.rect(x + 6, y + 2, 2, 2, white)
  }
  const dots = (color: string, ...at: [number, number][]) => {
    for (const [dx, dy] of at) c.set(x + dx, y + dy, color)
  }
  const wide = (pupil: 0 | 1) => {
    c.rect(x + 3, y + 2, 2, 2, white)
    c.rect(x + 6, y + 2, 2, 2, white)
    dots(P.outline, [3 + pupil, 3], [6 + pupil, 3])
  }

  switch (feeling) {
    case "angry":
      dots(P.outline, [3, 3], [6, 3])
      if (glasses) dots(P.outline, [4, 3], [7, 3])
      dots(hair, [2, 1], [3, 2], [4, 2], [6, 2], [7, 2], [8, 1])
      dots(flush, [2, 4], [3, 4], [7, 4])
      if (whiskers) dots(MOUTH, [4, 6], [5, 6], [6, 6], [7, 6])
      else {
        c.hline(x + 4, y + 5, 3, P.outline)
        dots(P.outline, [3, 6], [7, 6])
      }
      break
    case "happy":
      dots(P.outline, [2, 3], [3, 2], [4, 3], [6, 3], [7, 2])
      dots(P.outline, [8, 3])
      dots(flush, [2, 4], [3, 4], [7, 4])
      if (whiskers) dots(MOUTH, [5, 6], [6, 6])
      else {
        c.hline(x + 4, y + 5, 4, has("lipstick") ? lips : P.outline)
        dots(P.white, [5, 5], [6, 5])
        c.hline(x + 5, y + 6, 2, has("lipstick") ? lips : P.outline)
      }
      break
    case "sad":
      dots(P.outline, [3, 3], [6, 3])
      if (glasses) dots(P.outline, [4, 3], [7, 3])
      dots(hair, [2, 2], [3, 1], [6, 1], [7, 2])
      dots(SWEAT, [3, 4], [3, 5])
      if (!whiskers) {
        dots(lips, [5, 5], [6, 5], [4, 6], [7, 6])
      }
      break
    case "scared":
      wide(1)
      dots(hair, ...(bald ? raised : []))
      dots(SWEAT, [1, 1], [1, 2], [2, 5])
      if (whiskers) c.rect(x + 5, y + 6, 2, 2, MOUTH)
      else {
        c.rect(x + 5, y + 5, 2, 2, P.outline)
        dots(MOUTH, [5, 6], [6, 6])
      }
      break
    case "smug":
      // Half a lid, and half a smile.
      dots(mix(shade, P.outline, 0.35), [2, 2], [3, 2], [6, 2], [7, 2])
      dots(P.outline, [3, 3], [7, 3])
      dots(white, [2, 3], [6, 3])
      dots(hair, [2, 1], [3, 1])
      dots(hair, ...(bald ? raised.slice(2) : raised))
      if (!whiskers) dots(lips, [4, 5], [5, 5], [6, 5], [7, 4])
      break
    case "uneasy":
      // Looks at anything but you.
      wide(0)
      dots(hair, [2, 2], [3, 1], [4, 1], [6, 1], [7, 1])
      dots(SWEAT, [1, 2], [1, 3])
      if (!whiskers) dots(lips, [4, 6], [5, 5], [6, 6], [7, 5])
      break
  }
  if (glasses) dots(P.outline, [1, 2], [2, 2], [5, 2], [8, 2])
  if (has("scar")) dots("#fff6ee", [1, 3], [2, 4], [3, 5])
  if (has("redNose")) {
    c.hline(x + 7, y + 3, 2, "#e0443a")
    c.hline(x + 7, y + 4, 2, "#e0443a")
  }
  if (look.hat === "fur" || look.hat === "tufts") return
  dots(shade, [1, 4])
}

/** Portraits for beside a line: everyone in the night, with every feeling. */
export const faceFrames = (): Frame[] =>
  NIGHT.flatMap((name) => {
    const look = LOOKS[name]
    if (!look) return []
    return FEELINGS.map((feeling) => {
      const canvas = drawPerson(look, "stand")
      const head = headAt(look, "stand")
      express(canvas, look, head, feeling)
      return {
        canvas: canvas.crop(
          head.x + 4 - SIZE / 2,
          Math.max(0, head.y - 6),
          SIZE,
          SIZE,
        ),
        name: `${name}_face_${feeling}`,
      }
    })
  })
