import { Canvas } from "./canvas.ts"
import { propFrames } from "./props.ts"
import { sceneFrames } from "./scene.ts"

/** Where the map begins in the scene it is cut from. */
const LEFT = 18
const TOP = 50
const WIDTH = 366
const HEIGHT = 130
const FLOOR = 150

/** The whole pontoon at once, for the picture of who was where. */
export const map = (() => {
  const frames = new Map(
    [...sceneFrames(), ...propFrames()].map(({ canvas, name }) => [
      name,
      canvas,
    ]),
  )
  const c = new Canvas(384, 216)
  const put = (name: string, x: number, y: number) => {
    const canvas = frames.get(name)
    if (!canvas) throw new Error(`No frame called ${name}`)
    c.blit(canvas, x, y)
  }
  put("sky_night", 0, 0)
  put("land_dusk", 0, 0)
  put("interior", 40, 81)
  put("bench_front", 90, 134)
  put("door_closed", 187, 109)
  // The woodshed.
  c.rect(198, 114, 30, 36, "#4c3220")
  for (let x = 200; x < 228; x += 4) c.vline(x, 114, 36, "#3c2618")
  for (let x = 196; x <= 230; x++) {
    const y = 105 + Math.round((x - 196) / 6)
    c.vline(x, y, 6, "#87bca8")
    c.set(x, y, "#e6f0f4")
    c.set(x, y + 1, "#c9dce6")
  }
  const wood = frames.get("woodpile_4")!
  c.blit(wood, 213 - Math.floor(wood.width / 2), FLOOR - wood.height)
  // The changing room, with its lockers, bench and desk.
  c.rect(278, 100, 84, 50, "#9c6438")
  for (let x = 280; x < 362; x += 5) c.vline(x, 100, 50, "#86532e")
  c.rect(276, 98, 4, 52, "#7f9c84")
  c.rect(360, 98, 4, 52, "#7f9c84")
  c.rect(272, 92, 96, 7, "#87bca8")
  c.rect(272, 90, 96, 3, "#e6f0f4")
  for (let index = 0; index < 8; index++) {
    const x = 290 + (index % 4) * 7
    const y = index < 4 ? 108 : 124
    c.rect(x, y, 6, 15, "#4c3220")
    c.rect(x + 1, y + 1, 4, 13, "#6e4a2e")
    c.set(x + 3, y + 3, "#d9a43c")
  }
  c.rect(296, 141, 34, 3, "#6e4226")
  c.vline(298, 144, 6, "#4c3220")
  c.vline(327, 144, 6, "#4c3220")
  c.rect(342, 134, 16, 2, "#6e4226")
  c.vline(344, 136, 14, "#4c3220")
  c.vline(355, 136, 14, "#4c3220")
  c.rect(346, 131, 7, 3, "#f4f1e8")
  // The lamp on the deck, and Agda's crate.
  c.rect(258, 98, 2, 52, "#26272f")
  c.hline(258, 98, 10, "#26272f")
  const crate = frames.get("crate_0")!
  c.blit(crate, 267 - Math.floor(crate.width / 2), FLOOR - crate.height)
  // The ice, with the hole by the ladder.
  c.rect(0, 157, 384, 59, "#7f9fbf")
  for (let index = 0; index < 34; index++)
    c.hline((index * 53) % 384, 160 + ((index * 17) % 32), 18, "#b4cbdc")
  c.ellipse(250, 166, 25, 9, "#e6f0f4")
  c.ellipse(250, 166, 23, 8, "#141d42")
  for (const x of [242, 250]) c.vline(x, 134, 34, "#a9b4cc")
  for (const y of [135, 141, 147, 153, 159]) c.hline(242, y, 9, "#a9b4cc")
  return c.crop(LEFT, TOP, WIDTH, HEIGHT)
})()
