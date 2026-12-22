import type Phaser from "phaser"
import type { AllyKind } from "../../shared/nights.ts"
import { ATLAS } from "../game/night-scene.ts"
import { faceCrop } from "../game/people.ts"

type Crop = { frame: string; h: number; w: number; x: number; y: number }

const ALLY_CROPS: Record<AllyKind, Crop | { frame: string }> = {
  birgitta: { frame: "birgitta_stand" },
  moose: { frame: "moose_0", h: 18, w: 18, x: 22, y: 0 },
  pertti: { frame: "pertti_stand" },
  playlist: { frame: "boombox", h: 9, w: 14, x: 0, y: 0 },
  swan: { frame: "swan_0", h: 16, w: 18, x: 0, y: 0 },
}

const cache = new Map<string, string>()

export const spriteIcon = (
  textures: Phaser.Textures.TextureManager,
  frameName: string,
  crop?: Partial<Omit<Crop, "frame">>,
) => {
  const key = `${frameName}:${JSON.stringify(crop ?? {})}`
  const cached = cache.get(key)
  if (cached) return cached
  const frame = textures.getFrame(ATLAS, frameName)
  const source = textures.get(ATLAS).getSourceImage()
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")
  if (
    !frame ||
    !context ||
    !(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)
  )
    return ""
  const x = crop?.x ?? 0
  const y = crop?.y ?? 0
  const w = crop?.w ?? frame.cutWidth
  const h = crop?.h ?? frame.cutHeight
  const size = Math.max(w, h)
  canvas.width = size
  canvas.height = size
  context.drawImage(
    source,
    frame.cutX + x,
    frame.cutY + y,
    w,
    h,
    Math.floor((size - w) / 2),
    Math.floor((size - h) / 2),
    w,
    h,
  )
  const url = canvas.toDataURL()
  cache.set(key, url)
  return url
}

export const allyPortrait = (
  textures: Phaser.Textures.TextureManager,
  kind: AllyKind,
) => {
  const { frame, ...crop } = ALLY_CROPS[kind]
  return spriteIcon(
    textures,
    frame,
    "w" in crop ? crop : faceCrop(textures.getFrame(ATLAS, frame), 18),
  )
}
