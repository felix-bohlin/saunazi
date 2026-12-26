import { PNG } from "pngjs"

export type Color = string | null

const parse = (hex: string): [number, number, number, number] => {
  const value = hex.replace("#", "")
  const r = Number.parseInt(value.slice(0, 2), 16)
  const g = Number.parseInt(value.slice(2, 4), 16)
  const b = Number.parseInt(value.slice(4, 6), 16)
  const a = value.length === 8 ? Number.parseInt(value.slice(6, 8), 16) : 255
  return [r, g, b, a]
}

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]

export class Canvas {
  readonly data: Uint8Array
  readonly height: number
  readonly width: number
  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.data = new Uint8Array(width * height * 4)
  }

  set(x: number, y: number, color: Color) {
    x = Math.round(x)
    y = Math.round(y)
    if (color === null || x < 0 || y < 0 || x >= this.width || y >= this.height)
      return
    const [r, g, b, a] = parse(color)
    const i = (y * this.width + x) * 4
    if (a === 255) {
      this.data[i] = r
      this.data[i + 1] = g
      this.data[i + 2] = b
      this.data[i + 3] = 255
      return
    }
    const alpha = a / 255
    const under = (this.data[i + 3] ?? 0) / 255
    const out = alpha + under * (1 - alpha)
    const mix = (top: number, bottom: number) =>
      out === 0
        ? 0
        : Math.round((top * alpha + bottom * under * (1 - alpha)) / out)
    this.data[i] = mix(r, this.data[i] ?? 0)
    this.data[i + 1] = mix(g, this.data[i + 1] ?? 0)
    this.data[i + 2] = mix(b, this.data[i + 2] ?? 0)
    this.data[i + 3] = Math.round(out * 255)
  }

  get(x: number, y: number) {
    const i = (y * this.width + x) * 4
    return this.data[i + 3] ?? 0
  }

  rect(x: number, y: number, w: number, h: number, color: Color) {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++) this.set(x + dx, y + dy, color)
  }

  hline(x: number, y: number, w: number, color: Color) {
    this.rect(x, y, w, 1, color)
  }

  vline(x: number, y: number, h: number, color: Color) {
    this.rect(x, y, 1, h, color)
  }

  line(x0: number, y0: number, x1: number, y1: number, color: Color) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= steps; i++) {
      this.set(
        x0 + ((x1 - x0) * i) / steps,
        y0 + ((y1 - y0) * i) / steps,
        color,
      )
    }
  }

  dither(
    x: number,
    y: number,
    w: number,
    h: number,
    a: string,
    b: string,
    amount: number,
  ) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const threshold =
          ((BAYER[(y + dy) % 4]?.[(x + dx) % 4] ?? 0) + 0.5) / 16
        this.set(x + dx, y + dy, amount > threshold ? b : a)
      }
    }
  }

  gradient(x: number, y: number, w: number, h: number, stops: string[]) {
    const bands = stops.length - 1
    for (let dy = 0; dy < h; dy++) {
      const t = (dy / Math.max(1, h - 1)) * bands
      const band = Math.min(bands - 1, Math.floor(t))
      const from = stops[band] ?? "#000000"
      const to = stops[band + 1] ?? from
      this.dither(x, y + dy, w, 1, from, to, t - band)
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: Color) {
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx + 0.01) + (y * y) / (ry * ry + 0.01) <= 1)
          this.set(cx + x, cy + y, color)
      }
    }
  }

  map(x: number, y: number, rows: string[], palette: Record<string, Color>) {
    rows.forEach((row, dy) => {
      ;[...row].forEach((char, dx) => {
        const color = palette[char]
        if (color !== undefined) this.set(x + dx, y + dy, color)
      })
    })
  }

  blit(source: Canvas, x: number, y: number) {
    for (let sy = 0; sy < source.height; sy++) {
      for (let sx = 0; sx < source.width; sx++) {
        const i = (sy * source.width + sx) * 4
        const a = source.data[i + 3] ?? 0
        if (a === 0) continue
        const hex = [source.data[i], source.data[i + 1], source.data[i + 2], a]
          .map((value) => (value ?? 0).toString(16).padStart(2, "0"))
          .join("")
        this.set(x + sx, y + sy, `#${hex}`)
      }
    }
  }

  crop(x: number, y: number, w: number, h: number) {
    const out = new Canvas(w, h)
    for (let dy = 0; dy < h; dy++) {
      const from = ((y + dy) * this.width + x) * 4
      out.data.set(this.data.subarray(from, from + w * 4), dy * w * 4)
    }
    return out
  }

  /** Laid on its back: the top to the right, and the right side up. */
  laid() {
    const out = new Canvas(this.height, this.width)
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++) {
        const from = (y * this.width + x) * 4
        const to = ((out.height - 1 - x) * out.width + out.width - 1 - y) * 4
        out.data.set(this.data.subarray(from, from + 4), to)
      }
    return out
  }

  /** Facing the other way. */
  mirrored() {
    const out = new Canvas(this.width, this.height)
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++) {
        const from = (y * this.width + x) * 4
        const to = (y * this.width + this.width - 1 - x) * 4
        out.data.set(this.data.subarray(from, from + 4), to)
      }
    return out
  }

  erase(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return
    this.data.fill(0, (y * this.width + x) * 4, (y * this.width + x) * 4 + 4)
  }

  /** Whole areas are alike, which packs best without any filter. */
  png() {
    const png = new PNG({ height: this.height, width: this.width })
    png.data = Buffer.from(this.data)
    return PNG.sync.write(png, {
      deflateLevel: 9,
      deflateStrategy: 0,
      filterType: 0,
    })
  }
}

/** `head` is the top left of an 8x7 face, for drawing crowns and portraits. */
export type Frame = {
  canvas: Canvas
  head?: { x: number; y: number }
  name: string
}

export const pack = (frames: Frame[], width = 1024) => {
  const sorted = frames.toSorted((a, b) => b.canvas.height - a.canvas.height)
  let x = 0
  let y = 0
  let shelf = 0
  const placed: { frame: Frame; x: number; y: number }[] = []
  for (const frame of sorted) {
    if (x + frame.canvas.width + 1 > width) {
      x = 0
      y += shelf + 1
      shelf = 0
    }
    placed.push({ frame, x, y })
    x += frame.canvas.width + 1
    shelf = Math.max(shelf, frame.canvas.height)
  }
  const height = 2 ** Math.ceil(Math.log2(y + shelf + 1))
  const atlas = new Canvas(width, height)
  const json: {
    frames: Record<string, unknown>
    meta: Record<string, unknown>
  } = {
    frames: {},
    meta: { image: "sprites.png", scale: "1", size: { h: height, w: width } },
  }
  for (const { frame, x: fx, y: fy } of placed) {
    atlas.blit(frame.canvas, fx, fy)
    const { height: h, width: w } = frame.canvas
    json.frames[frame.name] = {
      frame: { h, w, x: fx, y: fy },
      ...(frame.head && { head: frame.head }),
      rotated: false,
      sourceSize: { h, w },
      spriteSourceSize: { h, w, x: 0, y: 0 },
      trimmed: false,
    }
  }
  return { atlas, json }
}
