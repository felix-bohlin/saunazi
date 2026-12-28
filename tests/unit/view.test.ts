import { beforeEach, describe, expect, it } from "vitest"
import { WIDTH } from "../../src/layout.ts"
import { ELSEWHERE, INSIDE } from "../../src/scenery.ts"
import { CLOSE_ZOOM, View, ZOOM, type Sights } from "../../src/view.ts"

const COMPUTER = { height: 720, width: 960 }
const PHONE = { height: 660, width: 390 }

type Seen = { -readonly [Key in keyof Sights]: Sights[Key] }

let seen: Seen
let view: View

const run = (seconds: number) => {
  for (let steps = Math.round(seconds / 0.05); steps > 0; steps--)
    view.step(0.05)
}

beforeEach(() => {
  seen = {
    ...COMPUTER,
    away: false,
    face: null,
    filming: false,
    keeper: { walking: false, x: 200, y: 150 },
    still: false,
  }
  view = new View(() => seen)
  view.snap()
})

describe("who has the view", () => {
  it("rests with the keeper, and glides after them", () => {
    expect(view.x).toBe(200)
    seen.keeper = { walking: true, x: 220, y: 150 }
    run(0.1)
    expect(view.x).toBeGreaterThan(200)
    expect(view.x).toBeLessThan(220)
    run(4)
    expect(view.x).toBeCloseTo(220, 0)
  })

  it("goes to a focus before where it rests", () => {
    view.setBase({ x: 180, y: 120 })
    view.focus({ x: 215, y: 130 }, 4)
    run(4)
    expect(view.x).toBeCloseTo(215, 0)
    expect(view.scale).toBe(4)
    view.focus(null)
    run(4)
    expect(view.x).toBeCloseTo(180, 0)
    expect(view.scale).toBe(ZOOM)
  })

  it("goes to a face before a focus, and then back", () => {
    view.focus({ x: 215, y: 130 })
    seen.face = { x: 170, y: 120 }
    run(4)
    expect(view.x).toBeCloseTo(170, 0)
    expect(view.scale).toBe(CLOSE_ZOOM)
    seen.face = null
    run(4)
    expect(view.x).toBeCloseTo(215, 0)
    expect(view.scale).toBe(ZOOM)
  })

  it("stays where the player moves it, even from a face", () => {
    seen.face = { x: 170, y: 120 }
    view.look(0.1)
    const put = view.x
    expect(view.pan).toBe(put)
    run(2)
    expect(view.x).toBe(put)
  })

  it.each([
    ["the keeper walks", () => (seen.keeper!.walking = true)],
    ["it may not stay", () => (view.mayStay = () => false)],
    ["there is something to focus on", () => view.focus({ x: 200, y: 130 })],
  ])("goes back to the story once %s", (_, happens) => {
    seen.keeper = { walking: false, x: 200, y: 150 }
    view.look(0.1)
    happens()
    run(4)
    expect(view.pan).toBeNull()
    expect(view.x).toBeCloseTo(200, 0)
  })
})

describe("drifting", () => {
  const from = { x: 170, y: 120 }
  const to = { x: 210, y: 120 }

  it("pulls evenly from one point to another", () => {
    view.pull(from, to, 4)
    expect(view.x).toBe(170)
    run(2)
    expect(view.x).toBeCloseTo(190)
    run(3)
    expect(view.x).toBe(210)
  })

  it("stays at the first point when motion is unwelcome", () => {
    seen.still = true
    view.pull(from, to, 4)
    run(5)
    expect(view.x).toBe(170)
  })

  it("sweeps from up close, and widens back to where it rests", () => {
    view.sweep(from, to, 4)
    expect(view).toMatchObject({ scale: CLOSE_ZOOM, x: 170 })
    run(5)
    expect(view.x).toBe(210)
    view.widen()
    run(5)
    expect(view.x).toBeCloseTo(200, 0)
    expect(view.scale).toBe(ZOOM)
  })

  it("pans from one face to another without moving out or back", () => {
    seen.face = from
    run(4)
    seen.face = null
    view.panOver(to, 3)
    let last = view.x
    for (let i = 0; i < 30; i++) {
      run(0.1)
      expect(view.scale).toBe(CLOSE_ZOOM)
      expect(view.x).toBeGreaterThanOrEqual(last)
      last = view.x
    }
    view.halt()
    const { x, y } = view
    expect(x).toBeCloseTo(210)
    seen.face = to
    run(1)
    expect(view.x).toBeCloseTo(x)
    expect(view.y).toBeCloseTo(y)
  })

  it("goes straight to another face when motion is unwelcome", () => {
    seen.still = true
    view.panOver(to, 3)
    expect(view).toMatchObject({ scale: ZOOM, x: 210 })
  })
})

describe("what is in view", () => {
  it("never shows where the scene ends", () => {
    view.panTo(-500)
    expect(view.x).toBe(COMPUTER.width / ZOOM / 2)
    view.panTo(5000)
    expect(view.x).toBe(WIDTH - COMPUTER.width / ZOOM / 2)
  })

  it("can be moved around where it is somewhere else", () => {
    seen.away = true
    view.setBase(ELSEWHERE)
    view.snap()
    const { x } = view
    view.look(-0.1)
    expect(view.x).toBeCloseTo(x - COMPUTER.width / ZOOM / 10)
  })

  it("leaves out the stove on a phone, and not whoever sits by the door", () => {
    view.setBase(INSIDE)
    view.snap()
    expect(view.x).toBe(COMPUTER.width / ZOOM / 2)
    Object.assign(seen, PHONE)
    view.snap()
    expect(view.x + PHONE.width / ZOOM / 2).toBe(185)
  })

  it("makes room for what lies over it, but not on film", () => {
    const { y } = view
    view.setInsets(10, 50, 160)
    view.snap()
    expect(view.y).toBe(y + 20)
    seen.filming = true
    view.snap()
    expect(view.y).toBe(y)
  })

  it("shows pixels of a whole size, however the canvas is made", () => {
    view.setDetail(2)
    view.focus({ x: 200, y: 120 }, 4)
    run(5)
    expect(view.scale).toBe(3)
  })

  it("comes no closer than there is height for", () => {
    expect(view.closest(90, 6)).toBe(6)
    seen.height = 360
    expect(view.closest(90, 6)).toBe(4)
    seen.height = 320
    view.setDetail(4)
    expect(view.closest(90, 6)).toBe(ZOOM)
  })
})
