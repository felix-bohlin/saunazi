import { expect, test } from "vitest"
import { Spray, WATER } from "../../src/spray.ts"

test("everything that is thrown up lands and is gone", () => {
  const spray = new Spray()
  spray.burst({
    at: { x: 0, y: 100 },
    colors: WATER,
    count: 40,
    floor: 100,
    spread: 40,
    up: 140,
  })
  expect(spray.size).toBe(40)
  for (let step = 0; step < 50; step++) spray.step(0.05)
  expect(spray.size).toBe(0)
})

test("water that is poured lands when it should", () => {
  const spray = new Spray()
  spray.pour({ x: 80, y: 134 }, { x: 60, y: 114 }, 0.3, 10)
  spray.step(0.05)
  spray.step(0.05)
  spray.step(0.05)
  expect(spray.size).toBe(10)
  for (let step = 0; step < 8; step++) spray.step(0.05)
  expect(spray.size).toBe(0)
})
