import { HEIGHT, WIDTH } from "./layout.ts"
import { ELSEWHERE, INSIDE, SPOT } from "./scenery.ts"
import type { Point } from "./walker.ts"

/**
 * How large the art is at rest, and closer, next to each other. The canvas says
 * how many of its pixels that is, see `setDetail`.
 */
export const ZOOM = 3
export const CLOSE_ZOOM = 5
/** How far above and below the scene the view reaches. */
export const BEYOND = 240
/** From the roof to the ice, which is what there always should be room for. */
const ROOMY = 124
/** How far down the view goes at most, to show what is under the ice. */
const DEEPEST = 30
/** What is left of the sky above the roof then. */
const SOME_SKY = 16
/** Where whoever sits by the door ends. */
const INSIDE_END = 185
/** How fast it glides and moves in, in shares of what is left a second. */
const GLIDE = 3.2
const MOVE_IN = 3

/** What there is to look at just now, and what to look at it with. */
export type Sights = {
  /** Whether what goes on is somewhere else than at the sauna. */
  readonly away: boolean
  /** The face to move in on, if there is one. */
  readonly face: Point | null
  /** Whether it is on film, with nothing lying over the view. */
  readonly filming: boolean
  readonly keeper: (Point & { walking: boolean }) | null
  /** Whether motion is unwelcome. */
  readonly still: boolean
  /** The size of the canvas, in its own pixels. */
  readonly height: number
  readonly width: number
}

type Drift = { from: Point; s: number; t: number; to: Point }

const within = (at: number, from: number, to: number) =>
  Math.max(from, Math.min(Math.max(from, to), at))

/**
 * Where the view is, and what it moves to. The first of these that there is
 * has it: the player who has moved it, a face, a drift, a focus, and where it
 * rests.
 */
export class View {
  /** The middle of it, in the scene. */
  x = SPOT.woodshed.x
  y = 120
  /** How many pixels of the canvas a pixel of the art covers. */
  scale = ZOOM
  /** Whether the player may keep the view where they have moved it. */
  mayStay = () => true
  private readonly sights: () => Sights
  private base: Point | null = null
  private detail = ZOOM
  private drifting: Drift | null = null
  private focused: { at: Point; zoom: number | null } | null = null
  /** How much the view is lifted, to clear what lies over it. */
  private lift = 0
  /** Whether it is where the player has moved it. */
  private moved = false
  /** How much further down it rests where there is height to spare. */
  private sink = 0
  private zoom = ZOOM

  constructor(sights: () => Sights) {
    this.sights = sights
  }

  /** Where the player has moved the view to, if they have. */
  get pan() {
    return this.moved ? this.x : null
  }

  /** How much of the scene it shows from side to side, once it has settled. */
  get width() {
    return this.sights().width / this.inCanvas(this.zoom)
  }

  /** The player moves it sideways, by a share of how wide it is. */
  look(share: number) {
    const width = this.sights().width / this.scale
    this.panTo(this.x + share * width)
  }

  panTo(x: number) {
    this.put({ x, y: this.y })
    this.moved = true
  }

  /** Moves it to a point, and in on it with a `zoom`, until told otherwise. */
  focus(at: Point | null, zoom: number | null = null) {
    this.focused = at && { at, zoom }
    this.moved = false
  }

  /** Where it rests: at a point, or with the keeper. */
  setBase(point: Point | null) {
    this.base = point
  }

  /** How close it is when it does not move in on anything. */
  setZoom(zoom: number) {
    this.zoom = zoom
  }

  /** As close as it can be with this much in view from top to bottom. */
  closest(height: number, zoom: number) {
    const room = Math.floor(this.sights().height / height) * ZOOM
    return Math.min(zoom, Math.max(ZOOM, room / this.detail))
  }

  /** Moves slowly from one point to another, and rests at the first. */
  pull(from: Point, to: Point, seconds: number) {
    this.base = from
    this.snap()
    this.drift(from, to, seconds)
  }

  /** Glides from one point to another, closer than usual. */
  sweep(from: Point, to: Point, seconds: number) {
    this.zoom = CLOSE_ZOOM
    this.focus(to)
    this.snap()
    const rise = (this.rise * ZOOM) / CLOSE_ZOOM
    const lifted = ({ x, y }: Point) => ({ x, y: y + rise })
    this.put(lifted(from))
    this.drift(lifted(from), lifted(to), seconds)
  }

  /**
   * Moves over to a point from where it is, as close as it is to a face all the
   * way. It sets off and stops gently, and goes straight there where motion is
   * unwelcome.
   */
  panOver(to: Point, seconds: number) {
    if (this.sights().still) {
      this.focus(to)
      return this.snap()
    }
    this.focus(to, CLOSE_ZOOM)
    const rise = (this.rise * this.detail) / this.inCanvas(CLOSE_ZOOM)
    this.drift({ x: this.x, y: this.y }, { x: to.x, y: to.y + rise }, seconds)
  }

  /** Stops a glide where it is. */
  halt() {
    this.drifting = null
  }

  /** Lets go of all that it was told to look at. */
  widen() {
    this.halt()
    this.zoom = ZOOM
    this.focus(null)
  }

  /** Goes at once to where it otherwise would have glided. */
  snap() {
    const to = this.resting
    this.scale = this.inCanvas(this.zoom)
    this.put(to ? { x: to.x, y: to.y + this.rise } : this)
  }

  /** What lies over the view above and below, and how high it is. */
  setInsets(top: number, bottom: number, height: number) {
    this.lift = (bottom - top) / 2
    const spare = height - top - bottom - ROOMY - SOME_SKY
    this.sink = Math.max(0, Math.min(DEEPEST, spare / 2))
  }

  /** How many pixels of the canvas the art is drawn with at rest. */
  setDetail(detail: number) {
    if (detail === this.detail) return
    this.detail = detail
    this.scale = this.inCanvas(this.zoom)
  }

  /** Moves on by `dt` seconds, `shaken` up or down by so much. */
  step(dt: number, shaken = 0) {
    const { face, keeper } = this.sights()
    if (keeper?.walking || !this.mayStay()) this.moved = false
    // The screen may have been turned since it was put there.
    if (this.moved) return this.put(this)
    this.moveIn(face ? CLOSE_ZOOM : (this.focused?.zoom ?? this.zoom), dt)
    if (this.drifting && !face) return this.driftOn(this.drifting, dt)
    const to = face ?? this.resting
    if (!to) return this.put(this)
    const part = Math.min(1, dt * GLIDE)
    const y = to.y + (this.rise * this.detail) / this.scale
    this.put({
      x: this.x + (to.x - this.x) * part,
      y: this.y + (y - this.y) * part + shaken,
    })
  }

  private moveIn(zoom: number, dt: number) {
    const to = this.inCanvas(zoom)
    const next = this.scale + (to - this.scale) * Math.min(1, dt * MOVE_IN)
    this.scale = Math.abs(next - to) < 0.01 ? to : next
  }

  private drift(from: Point, to: Point, seconds: number) {
    this.drifting = this.sights().still ? null : { from, s: seconds, t: 0, to }
  }

  private driftOn(drift: Drift, dt: number) {
    const { from, s, to } = drift
    drift.t = Math.min(s, drift.t + dt)
    const at = drift.t / s
    const eased = at * at * (3 - 2 * at)
    this.put({
      x: from.x + (to.x - from.x) * eased,
      y: from.y + (to.y - from.y) * eased,
    })
  }

  /** Puts it there, or as near as it can be without showing where it ends. */
  private put({ x, y }: Point) {
    const { away, height, width } = this.sights()
    const end = away ? ELSEWHERE.x + ELSEWHERE.width / 2 : WIDTH
    const across = width / this.scale / 2
    const down = height / this.scale / 2
    this.x = within(x, across, end - across)
    this.y = within(y, down - BEYOND, HEIGHT + BEYOND - down)
  }

  private get rise() {
    return this.sights().filming ? 0 : this.lift
  }

  /** Whole numbers, so that every pixel of the art is as large as the next. */
  private inCanvas(zoom: number) {
    return Math.max(1, Math.round((zoom * this.detail) / ZOOM))
  }

  /** Where the view is when it does not look at a face. */
  private get resting() {
    if (this.focused) return this.focused.at
    const { away, filming, keeper, width } = this.sights()
    const sink = away || filming ? 0 : this.sink
    if (this.base === INSIDE) {
      // Where it is too narrow, it is the stove that is left out, not people.
      const half = width / this.detail / 2
      return { x: Math.max(INSIDE.x, INSIDE_END - half), y: INSIDE.y + sink }
    }
    if (this.base) return this.base
    return keeper && { x: keeper.x, y: 122 + sink }
  }
}
