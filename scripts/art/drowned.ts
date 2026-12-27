import { DROWNED, type Drowned } from "../../src/drowned.ts"
import { Canvas, type Frame } from "./canvas.ts"
import { mix, P } from "./palette.ts"
import { LOOKS, withOutline } from "./people.ts"

const [WATER, DEEP] = ["#2c6480", "#12263f"]
const BONE = "#f2ecd8"
const OLD_BONE = "#b9b49c"
const HAIR_LIGHT = "#b98a5e"
const SOCKET = "#15131c"

/** All that is his but the glasses, which are left on the ice. */
const TOMMY = LOOKS["tommy"]!
const [SKIN, SHADE] = TOMMY.skin
const GOLD = TOMMY.towelStripe!
const [HAIR, HAIR_DARK] = TOMMY.hatColors!

/** Everything gets the colour of the water, and more of it further down. */
const under = (c: Canvas, amount: number, color = WATER) => {
  const out = new Canvas(c.width, c.height)
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const at = (y * c.width + x) * 4
      if (!c.data[at + 3]) continue
      const hex = [0, 1, 2]
        .map((part) => c.data[at + part]!.toString(16).padStart(2, "0"))
        .join("")
      out.set(x, y, mix(`#${hex}`, color, amount))
    }
  return out
}

/** Upside down. */
const flipped = (c: Canvas) => {
  const out = new Canvas(c.width, c.height)
  for (let y = 0; y < c.height; y++)
    out.blit(c.crop(0, y, c.width, 1), 0, c.height - 1 - y)
  return out
}

/** Seen from above, as the hole is: the back of his head, his back and heels. */
const afloat = () => {
  const c = new Canvas(38, 19)
  // Arms and legs straight out, the way only the dead and children float.
  c.line(24, 6, 27, 2, SKIN)
  c.line(23, 6, 26, 2, SHADE)
  c.hline(26, 1, 3, SKIN)
  c.line(24, 12, 27, 16, SKIN)
  c.line(23, 12, 26, 16, SHADE)
  c.hline(26, 17, 3, SKIN)
  for (const y of [6, 11]) {
    c.hline(3, y, 8, SKIN)
    c.hline(3, y + 1, 8, SHADE)
    c.vline(2, y - 1, 3, SHADE)
  }
  c.rect(16, 6, 10, 7, SKIN)
  c.hline(16, 12, 9, SHADE)
  c.hline(17, 9, 7, SHADE)
  c.rect(10, 5, 7, 9, P.white)
  c.vline(15, 5, 9, GOLD)
  c.hline(10, 13, 7, P.whiteShade)
  c.vline(10, 5, 9, P.whiteShade)
  c.rect(26, 8, 2, 3, SHADE)
  // The parting is as straight as ever.
  c.ellipse(31, 9, 4, 4, HAIR)
  c.rect(28, 7, 7, 5, HAIR)
  c.hline(29, 13, 5, HAIR_DARK)
  c.hline(28, 8, 7, HAIR_LIGHT)
  c.set(30, 4, SKIN)
  c.set(30, 14, SKIN)
  return withOutline(c)
}

/** The water that washes over him, so that less and less shows. */
const awash = () => {
  const c = under(afloat(), 0.42)
  const dry = afloat()
  // His back and the back of his head are the last to go.
  for (const [x, y, w] of [
    [12, 8, 13],
    [11, 9, 14],
    [13, 10, 11],
    [29, 7, 5],
    [28, 8, 7],
    [29, 9, 6],
  ] as const)
    c.blit(dry.crop(x, y, w, 1), x, y)
  return c
}

const bone = (c: Canvas, x: number, y: number, w: number) => {
  c.hline(x, y, w, BONE)
  c.set(x, y + 1, BONE)
  c.set(x + w - 1, y + 1, BONE)
}

const ribs = (c: Canvas, x: number, y: number) => {
  c.rect(x, y, 7, 6, SOCKET)
  c.hline(x - 1, y, 9, BONE)
  for (const dx of [0, 2, 4, 6]) c.vline(x + dx, y, dx === 0 ? 4 : 6, BONE)
}

const towel = (c: Canvas, x: number, y: number) => {
  c.rect(x, y, 6, 6, P.white)
  c.vline(x + 4, y, 6, GOLD)
  c.hline(x, y + 5, 6, P.whiteShade)
}

/** From the side with the crown to the right, looking up or down. */
const headOf = (looks: "down" | "up", bare: boolean) => {
  const c = new Canvas(12, 11)
  const color = bare ? BONE : SKIN
  c.rect(2, 2, 7, 7, color)
  c.rect(1, 4, 8, 4, color)
  c.rect(8, 1, 3, 8, HAIR)
  c.rect(3, 1, 6, 2, HAIR)
  c.vline(10, 2, 6, HAIR_DARK)
  c.hline(6, 1, 3, HAIR_LIGHT)
  if (bare) {
    // Two sockets, a nose and all of his teeth.
    c.rect(6, 4, 2, 2, SOCKET)
    c.rect(6, 7, 2, 2, SOCKET)
    c.set(4, 6, SOCKET)
    for (const y of [4, 6, 8]) c.set(2, y, SOCKET)
  } else {
    // Eyes shut, and a mouth that has said what it had to.
    c.vline(6, 4, 2, SOCKET)
    c.vline(6, 7, 2, SOCKET)
    c.vline(4, 6, 2, SHADE)
    c.vline(2, 5, 3, "#8a4a44")
  }
  return looks === "down" ? c : flipped(c)
}

/** The parts of him that are only bone, which begins at the hands and feet. */
type Part = "arm" | "head" | "legs" | "ribs" | "shins"

/** Seen from the side, with his face to the bottom of the bay. */
const sinking = (...bare: Part[]) => {
  const c = new Canvas(38, 22)
  const is = (part: Part) => bare.includes(part)
  for (const y of [7, 11]) {
    c.rect(2, y, 9, 2, SKIN)
    c.hline(2, y + 1, 9, SHADE)
    c.vline(1, y - 1, 3, SKIN)
    if (is("shins")) {
      for (let x = 0; x < 7; x++)
        for (const dy of [-1, 0, 1]) c.erase(x, y + dy)
      bone(c, 2, y, 5)
      c.vline(1, y - 1, 3, BONE)
    }
    if (is("legs")) {
      c.erase(7, y + 1)
      c.erase(8, y + 1)
      c.erase(9, y + 1)
      bone(c, 6, y, 5)
    }
  }
  if (is("ribs")) ribs(c, 16, 6)
  else {
    c.rect(16, 6, 8, 6, SKIN)
    c.hline(16, 11, 8, SHADE)
    c.hline(17, 8, 5, SHADE)
  }
  // An arm hangs down, and points at where he is going.
  const arm = is("arm") ? BONE : SKIN
  c.vline(19, 12, 3, arm)
  c.vline(20, 15, 4, arm)
  if (!is("arm")) {
    c.vline(20, 12, 3, SHADE)
    c.vline(21, 15, 4, SHADE)
  }
  c.set(19, 19, arm)
  c.set(21, 19, arm)
  towel(c, 10, 6)
  if (is("ribs")) c.hline(23, 8, 2, BONE)
  else c.rect(23, 7, 3, 4, SHADE)
  c.blit(headOf("down", is("head")), 24, 3)
  return withOutline(c)
}

/** On his back in the mud. */
const settled = () => {
  const c = new Canvas(38, 16)
  bone(c, 2, 12, 5)
  bone(c, 6, 12, 5)
  c.vline(1, 9, 4, BONE)
  // One knee is up, as on any bench.
  c.line(4, 12, 7, 6, OLD_BONE)
  c.line(7, 6, 10, 10, OLD_BONE)
  ribs(c, 16, 8)
  c.hline(15, 13, 9, BONE)
  towel(c, 10, 8)
  c.hline(23, 11, 2, BONE)
  c.blit(headOf("up", true), 24, 4)
  return withOutline(c)
}

const FRAMES: Record<Drowned, () => Canvas> = {
  afloat,
  awash,
  sinking: () => under(sinking(), 0.22),
  thinner: () => under(sinking("arm", "shins"), 0.22),
  bony: () => under(sinking("arm", "shins", "legs", "ribs"), 0.22),
  skeleton: () => under(sinking("arm", "shins", "legs", "ribs", "head"), 0.2),
  settled: () => under(settled(), 0.2, DEEP),
}

export const drownedFrames = (): Frame[] =>
  DROWNED.map((name) => ({ canvas: FRAMES[name](), name: `drowned_${name}` }))
