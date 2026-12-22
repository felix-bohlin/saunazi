import { FLOOR_Y } from "./layout.ts"
import {
  BENCH,
  INSIDE,
  SPOT,
  type Cast,
  type LadlesScene,
  type Point,
} from "./scene.ts"
import type { Story } from "./story.ts"

export type Ctx = { scene: LadlesScene; story: Story }

const CAST: Cast[] = [
  "agda",
  "andreas",
  "kallfors",
  "kari",
  "kullberg",
  "olsson",
  "pertti",
  "vivi",
]

export const lower = (index: number) => BENCH.lower[index] ?? BENCH.lower[0]!
export const upper = (index: number) => BENCH.upper[index] ?? BENCH.upper[0]!
export const floor = (x: number) => ({ x, y: FLOOR_Y })

export const stage = (
  { scene, story }: Ctx,
  people: Partial<Record<Cast, Point>>,
  keeper: Point = SPOT.bucket,
  inside = true,
) => {
  for (const id of CAST) if (!people[id]) scene.remove(id)
  for (const [id, at] of Object.entries(people) as [Cast, Point][])
    scene.cast(id, at, at.y < FLOOR_Y - 1 ? "sit" : "stand")
  scene.cast("keeper", keeper)
  scene.setBase(inside ? INSIDE : null)
  scene.lightFire()
  scene.setSwitch(true)
  scene.setCityLights(true)
  scene.setIce("broken")
  scene.showGlasses(false)
  scene.clearPrints()
  scene.setHotspot(null)
  scene.focus(null)
  scene.showTowel(null)
  scene.setHatch(false)
  scene.setFrost(null)
  scene.setShade(null)
  scene.swanTo(null)
  story.dark("none")
  story.heat(null)
  scene.snapCamera()
}
