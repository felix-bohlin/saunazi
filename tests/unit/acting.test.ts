import { expect, test } from "vitest"
import { Act, type Body, type Cue } from "../../src/acting.ts"

const act = (cues: Cue[]) => {
  const body: Body = {
    clip: null,
    flip: false,
    lift: 0,
    pose: "stand",
    x: 0,
    y: 100,
  }
  let ended = 0
  return { act: new Act(body, cues, () => ended++), body, ended: () => ended }
}

test("a jump goes up and comes down where it should", () => {
  const {
    act: jump,
    body,
    ended,
  } = act([
    { arc: 20, late: "tuck", pose: "leap", s: 1, to: { x: 10, y: 110 } },
  ])
  expect(body.pose).toBe("leap")
  jump.step(0.5)
  expect(body).toMatchObject({ lift: 20, pose: "tuck", x: 5, y: 105 })
  expect(ended()).toBe(0)
  jump.step(0.5)
  expect(body).toMatchObject({ lift: 0, x: 10, y: 110 })
  expect(ended()).toBe(1)
})

test("long steps lose no time and skip no cue", () => {
  const seen: string[] = []
  const cue = (pose: string): Cue => ({
    pose,
    run: () => seen.push(pose),
    s: 0.1,
  })
  const { act: long, ended } = act([cue("a"), cue("b"), cue("c")])
  long.step(0.25)
  expect(seen).toEqual(["a", "b", "c"])
  expect(ended()).toBe(0)
  long.step(0.06)
  expect(ended()).toBe(1)
})

test("cut short, they end up where they were going, once", () => {
  const splash: string[] = []
  const {
    act: cut,
    body,
    ended,
  } = act([
    { clip: 120, pose: "leap", s: 1, to: { x: 30 } },
    { clip: null, pose: "swim", run: () => splash.push("late"), s: 1 },
  ])
  cut.step(0.2)
  cut.stop()
  cut.stop()
  expect(body).toMatchObject({ clip: null, lift: 0, pose: "swim", x: 30 })
  expect(splash).toEqual([])
  expect(ended()).toBe(1)
})
