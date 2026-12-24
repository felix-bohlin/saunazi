import type { Point } from "./walker.ts"

/** One stretch of an act: what someone looks like, and where they get to. */
export type Cue<Pose extends string = string> = {
  /** How high they fly on the way, in pixels. */
  arc?: number
  /** The waterline or an edge that hides what is below it. Null is nothing. */
  clip?: number | null
  flip?: boolean
  /** What they look like from halfway, if it is something else. */
  late?: Pose
  pose?: Pose
  /** Happens as the stretch begins, such as a sound or a splash. */
  run?: () => void
  /** How long it takes, in seconds. */
  s: number
  to?: Partial<Point>
}

/** What an act moves. */
export type Body<Pose extends string = string> = Point & {
  clip: number | null
  flip: boolean
  lift: number
  pose: Pose
}

/** Someone who does something with their whole body, a cue at a time. */
export class Act<Pose extends string = string> {
  private readonly body: Body<Pose>
  private readonly cues: Cue<Pose>[]
  private readonly done: () => void
  private from: Point
  private time = 0

  constructor(body: Body<Pose>, cues: Cue<Pose>[], done: () => void) {
    this.body = body
    this.cues = [...cues]
    this.done = done
    this.from = { x: body.x, y: body.y }
    this.begin()
  }

  get over() {
    return this.cues.length === 0
  }

  private begin() {
    const { body } = this
    const cue = this.cues[0]
    if (!cue) return
    this.from = { x: body.x, y: body.y }
    if (cue.pose) body.pose = cue.pose
    if (cue.flip !== undefined) body.flip = cue.flip
    if (cue.clip !== undefined) body.clip = cue.clip
    cue.run?.()
  }

  step(dt: number) {
    this.time += dt
    for (;;) {
      const cue = this.cues[0]
      if (!cue) return
      const { body, from } = this
      const at = cue.s > 0 ? Math.min(1, this.time / cue.s) : 1
      const { x = from.x, y = from.y } = cue.to ?? {}
      body.x = from.x + (x - from.x) * at
      body.y = from.y + (y - from.y) * at
      body.lift = (cue.arc ?? 0) * 4 * at * (1 - at)
      if (cue.late && at >= 0.5) body.pose = cue.late
      if (at < 1) return
      // What is left of the time goes to the next cue, so that none is lost.
      this.time -= cue.s
      this.cues.shift()
      this.begin()
      if (this.over) this.end()
    }
  }

  /** Cuts it short. They end up where they were going, without the rest. */
  stop() {
    if (this.over) return
    for (const { clip, flip, late, pose, to } of this.cues) {
      const end = late ?? pose
      if (end) this.body.pose = end
      if (flip !== undefined) this.body.flip = flip
      if (clip !== undefined) this.body.clip = clip
      Object.assign(this.body, to)
    }
    this.cues.length = 0
    this.end()
  }

  private end() {
    this.body.lift = 0
    this.done()
  }
}
