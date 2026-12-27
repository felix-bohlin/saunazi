import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { unveiled } from "../../scripts/art/unveiled.ts"
import { LAYERS, UNVEILED, UNVEILED_H, UNVEILED_W } from "../../src/unveiled.ts"

it("has a drawing for every layer, all of them as large", () => {
  expect(Object.keys(unveiled).toSorted()).toEqual(
    UNVEILED.flatMap((who) => LAYERS.map((layer) => `${who}-${layer}`)),
  )
  for (const { height, width } of Object.values(unveiled))
    expect([width, height]).toEqual([UNVEILED_W, UNVEILED_H])
})

it("covers the screen from the back, and lets it be seen from the front", () => {
  for (const who of UNVEILED)
    for (const [x, y] of [
      [0, 0],
      [UNVEILED_W - 1, 0],
      [0, UNVEILED_H - 1],
      [UNVEILED_W - 1, UNVEILED_H - 1],
    ] as const) {
      expect(unveiled[`${who}-back`].get(x, y)).toBe(255)
      expect(unveiled[`${who}-front`].get(x, y)).toBe(0)
    }
})

it("unveils whoever it is once, and always goes back to the scene", () => {
  const story = ["late", "dawn"]
    .map((file) => readFileSync(`src/${file}.ts`, "utf8"))
    .join("")
  const calls = [...story.matchAll(/story\.(unveil|veil)\((?:"(\w+)")?\)/g)]
  expect(calls.map(([, call, who]) => who ?? call)).toEqual(
    UNVEILED.flatMap((who) => [who, "veil"]),
  )
})
