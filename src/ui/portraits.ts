import type Phaser from "phaser"
import type { AllyKind } from "../../shared/nights.ts"
import { ATLAS } from "../game/night-scene.ts"

const SIZE = 18

const CROPS: Record<
  AllyKind,
  { frame: string; h: number; w: number; x: number; y: number }
> = {
  birgitta: { frame: "birgitta_stand", h: 18, w: 18, x: 1, y: 2 },
  moose: { frame: "moose_0", h: 18, w: 18, x: 22, y: 0 },
  pertti: { frame: "pertti_stand", h: 18, w: 18, x: 1, y: 2 },
  playlist: { frame: "boombox", h: 9, w: 14, x: 0, y: 0 },
  swan: { frame: "swan_0", h: 16, w: 18, x: 0, y: 0 },
}

const cache = new Map<AllyKind, string>()

export const allyPortrait = (
  textures: Phaser.Textures.TextureManager,
  kind: AllyKind,
) => {
  const cached = cache.get(kind)
  if (cached) return cached
  const crop = CROPS[kind]
  const frame = textures.getFrame(ATLAS, crop.frame)
  const source = textures.get(ATLAS).getSourceImage()
  const canvas = document.createElement("canvas")
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext("2d")
  if (
    !frame ||
    !context ||
    !(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)
  )
    return ""
  context.drawImage(
    source,
    frame.cutX + crop.x,
    frame.cutY + crop.y,
    crop.w,
    crop.h,
    Math.floor((SIZE - crop.w) / 2),
    Math.floor((SIZE - crop.h) / 2),
    crop.w,
    crop.h,
  )
  const url = canvas.toDataURL()
  cache.set(kind, url)
  return url
}
