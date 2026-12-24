import type { Point } from "./walker.ts"

/** The sauna from the ridge of its roof to the deck, and where the last sits. */
const SAUNA = { bottom: 156, middle: 113, seated: 176, top: 56 }

/** The part of the view that nothing lies over, in the units of the scene. */
type Room = {
  bottom: number
  height: number
  right: number
  top: number
  width: number
}

/**
 * Where the view should rest for the sauna to stand in the middle of the room
 * there is. If it is too tall for that, the roof goes in behind the title.
 */
export const startBase = ({
  bottom,
  height,
  right,
  top,
  width,
}: Room): Point => {
  const middle = (SAUNA.top + SAUNA.bottom) / 2
  const y = Math.max(middle, SAUNA.bottom - (bottom - top) / 2)
  // Where it is too narrow, it is the stove that is left out and not people.
  const x = Math.max(SAUNA.middle, SAUNA.seated - right / 2)
  return {
    x: x + (width - right) / 2,
    y: y + height / 2 - (top + bottom) / 2,
  }
}
