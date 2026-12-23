import { expect, it } from "vitest"
import { bridgeAt } from "../../src/bridge.ts"

it.each([
  ["16:00", "closed"],
  ["21:45", "closed"],
  ["22:10", "stuck"],
  ["00:00", "stuck"],
  ["02:59", "stuck"],
  ["03:00", "open"],
  ["05:00", "open"],
  ["06:00", "closed"],
])("the bridge at %s is %s, as the radio says", (time, state) => {
  expect(bridgeAt(time)).toBe(state)
})
