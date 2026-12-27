import { expect, it } from "vitest"
import { drownedFrames } from "../../scripts/art/drowned.ts"
import { DROWNED, drownedAt, nibblesAt } from "../../src/drowned.ts"
import { tellNight } from "../../src/night.ts"
import { dice, StandIn } from "./stand-in.ts"

const HOURS = ["22:05", "00:00", "01:00", "02:00", "03:00", "05:00", "06:00"]

it("is not there to be seen until he is found", () => {
  expect(drownedAt("16:00")).toBeNull()
  expect(drownedAt("22:04")).toBeNull()
  expect(drownedAt("22:05")?.look).toBe("afloat")
})

it("stays as he is until the hour has passed", () => {
  expect(drownedAt("23:00")).toEqual(drownedAt("22:05"))
  expect(drownedAt("06:30")).toEqual(drownedAt("06:00"))
})

it("sinks further for every hour, and looks worse each time", () => {
  const lies = HOURS.map((hour) => drownedAt(hour)!)
  expect(lies.map(({ look }) => look)).toEqual([...DROWNED])
  const depths = lies.map(({ y }) => y)
  expect(depths).toEqual(depths.toSorted((a, b) => a - b))
  expect(new Set(depths).size).toBe(depths.length)
})

it("feeds the fish once he has come down to them", () => {
  const eating = HOURS.map((hour) => nibblesAt(drownedAt(hour)!).length)
  expect(eating).toEqual([0, 0, 4, 4, 4, 4, 1])
})

it("has a picture of all that becomes of him", () => {
  expect(drownedFrames().map(({ name }) => name)).toEqual(
    DROWNED.map((look) => `drowned_${look}`),
  )
})

it("does not give away who dies before the night has come to it", async () => {
  const story = new StandIn(dice(1))
  const shown: boolean[] = []
  const found: number[] = []
  const { scene } = story
  scene.showDrowned = (show, rise) => {
    if (rise) found.push(shown.length)
    shown.push(show)
  }
  await Promise.race([tellNight({ scene, story }, "prologue"), story.over])
  // He comes up once, and nobody has seen him before that.
  expect(found).toHaveLength(1)
  expect(shown.slice(0, found[0])).not.toContain(true)
  // A week later he is gone.
  expect(shown.at(-1)).toBe(false)
})
