import { readdirSync, readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { shoutFrames } from "../../scripts/art/expressions.ts"
import { FRAMES, INTRO, LOOP, shoutFrame, SHOUTS } from "../../src/shouts.ts"

it("lets everyone who shouts do it once, and no more", () => {
  const shouted = readdirSync("src")
    .filter((file) => file.endsWith(".ts"))
    .flatMap((file) => [
      ...readFileSync(`src/${file}`, "utf8").matchAll(
        /story\.outburst\(\s*"(\w+)"/g,
      ),
    ])
    .map(([, who]) => who)
  expect(shouted.toSorted()).toEqual(Object.keys(SHOUTS).toSorted())
})

it("has a picture for every moment of a shout", () => {
  const names = new Set(shoutFrames().map(({ name }) => name))
  expect(names.size).toBe(Object.keys(SHOUTS).length * FRAMES)
  for (let t = 0; t < FRAMES * 2; t++)
    expect(names).toContain(shoutFrame("vivi", t))
  expect(shoutFrame("vivi", INTRO + LOOP)).toBe(shoutFrame("vivi", INTRO))
})
