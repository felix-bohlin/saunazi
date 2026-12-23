import { PNG } from "pngjs"
import { Canvas } from "./canvas.ts"
import { P } from "./palette.ts"

const SIZE = 32

/** The bucket and a ladle in the steam. It keeps clear of a round mask. */
const icon = () => {
  const c = new Canvas(SIZE, SIZE)
  c.rect(0, 0, SIZE, SIZE, "#0d1222")
  c.dither(0, 18, SIZE, 6, "#0d1222", "#1c2238", 0.5)
  c.rect(0, 24, SIZE, 8, "#1c2238")
  for (const [x, y] of [
    [4, 5],
    [26, 4],
    [28, 13],
    [3, 14],
  ] as const)
    c.set(x, y, "#f4f1e8")
  for (const [x, y, w] of [
    [10, 11, 3],
    [9, 9, 3],
    [10, 7, 3],
    [15, 10, 3],
    [16, 8, 3],
    [15, 6, 3],
    [14, 4, 2],
  ] as const)
    c.rect(x, y, w, 2, "#dfe5f5")
  c.line(19, 14, 25, 6, "#c8894a")
  c.line(20, 14, 26, 6, "#8a5c30")
  c.rect(8, 14, 16, 12, "#b9763c")
  for (let x = 8; x < 24; x += 4) c.vline(x, 14, 12, "#8a5c30")
  c.rect(8, 14, 16, 2, "#8fd0ff")
  c.hline(8, 14, 16, "#dff2ff")
  c.rect(8, 18, 16, 1, P.steelLight)
  c.rect(8, 23, 16, 1, P.steelLight)
  c.hline(9, 26, 14, "#4c3220")
  return c
}

/** Whole pixels only, so that the icon stays as sharp as the game. */
export const appIcon = (scale: number) => {
  const { data } = icon()
  const png = new PNG({ height: SIZE * scale, width: SIZE * scale })
  for (let y = 0; y < png.height; y++)
    for (let x = 0; x < png.width; x++) {
      const from = (Math.floor(y / scale) * SIZE + Math.floor(x / scale)) * 4
      png.data.set(data.subarray(from, from + 4), (y * png.width + x) * 4)
    }
  return PNG.sync.write(png)
}
