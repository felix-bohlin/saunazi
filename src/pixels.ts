/** How the canvas is laid out, so that every pixel of the art is as large. */
export type Pixels = {
  /** How many pixels of the screen a pixel of the canvas covers. */
  dots: number
  /** How many pixels of the canvas a pixel of the art covers, at rest. */
  zoom: number
}

/** The sauna from the keeper to whoever sits by the door has to fit in this. */
const NARROWEST = 126
/** And from the lamp to the deck, on a phone on its side. */
const LOWEST = 96
/**
 * How fine the canvas can be, best first. With three the view moves softly, and
 * each step from there takes longer to draw. Two is for sizes such as ten, which
 * would need five.
 */
const ZOOMS = [3, 4, 2, 5, 7]

const split = (size: number): Pixels | null => {
  const zoom = ZOOMS.find((step) => size % step === 0)
  return zoom ? { dots: size / zoom, zoom } : null
}

/**
 * Draws the art as large as there is room for, in whole pixels of the screen.
 * The `column` and the `height` are in CSS pixels.
 */
export const pixelsFor = (
  column: number,
  height: number,
  density: number,
): Pixels => {
  const fits = Math.min(column / NARROWEST, height / LOWEST) * density
  // The edge of a box can be a hair off where it should be.
  for (let size = Math.floor(fits + 0.01); size > 1; size--) {
    const pixels = split(size)
    if (pixels) return pixels
  }
  return { dots: 1, zoom: 1 }
}
