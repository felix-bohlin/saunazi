import { expect, test } from "vitest"
import { liftsFor } from "../../src/bubbles.ts"

const at = (x: number, bottom = 100) => ({ bottom, height: 20, width: 80, x })

test("bubbles with room between them stay where they are", () => {
  expect(liftsFor([at(50), at(150), at(50, 140)])).toEqual([0, 0, 0])
})

test("the edges of two bubbles may meet", () => {
  expect(liftsFor([at(50), at(125)])).toEqual([0, 0])
})

test("a bubble that would cover another is lifted above it", () => {
  expect(liftsFor([at(50), at(90)])).toEqual([0, 24])
})

test("one that is lifted does not land on a third", () => {
  expect(liftsFor([at(50), at(60, 76), at(90)])).toEqual([0, 0, 48])
})

test("without room above, it goes below instead", () => {
  expect(liftsFor([at(50), at(90)], 70)).toEqual([0, -24])
})
