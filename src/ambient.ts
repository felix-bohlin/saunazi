import { FLOOR_Y, WIDTH } from "./layout.ts"
import type { Point } from "./walker.ts"

/**
 * What goes on around the sauna without anyone in the story taking notice: a
 * duck on the roof, a fox on the ice. None of it makes a sound, leaves a trace
 * or lights anything up, so that nobody takes it for a clue.
 */

/** Where something is drawn: far up in the sky, on a roof, on the ice or under it. */
export type Layer = "deep" | "ice" | "roof" | "sky" | "yard"

/** One picture. It stands on `x` and `y`, and faces right unless flipped. */
export type Sprite = Point & {
  alpha?: number
  flip?: boolean
  frame: string
  layer: Layer
}

/** A little something that flies up as it happens, and what it is. */
export type Puff = Point & {
  count: number
  floor: number
  kind: "snow" | "water"
  /** How far into the visit it comes, in seconds. */
  t: number
  up: number
}

export type Visit = {
  draw: (t: number) => Sprite[]
  puffs?: Puff[]
  /** How long it takes, in seconds. */
  s: number
  /** What Gunde looks like meanwhile, if it is about him. */
  swan?: (t: number) => string | null
}

/** What can be seen right now, from side to side. */
export type View = { left: number; right: number }

export type Visitor =
  "cat" | "duck" | "fish" | "fox" | "geese" | "preen" | "snow" | "star"

type Maker = (view: View, random: () => number) => Visit | null

const ease = (at: number) => at * at * (3 - 2 * at)
const between = (from: number, to: number, at: number) =>
  from + (to - from) * at
const pick = (from: number, to: number, random: () => number) =>
  Math.round(between(from, to, random()))

/** The roof of the sauna slopes both ways, and that of the hut is flat. */
const SAUNA = { eave: 76, left: 28, ridge: 114, right: 200, top: 56 }
const HUT = { left: 272, right: 368, top: 92 }

const onSauna = (x: number) => x > SAUNA.left && x < SAUNA.right

/** How high up the roof is at `x`. */
export const roofAt = (x: number) => {
  if (!onSauna(x)) return HUT.top
  const { eave, left, ridge, right, top } = SAUNA
  const up =
    x < ridge ? (x - left) / (ridge - left) : (right - x) / (right - ridge)
  return Math.round(eave - up * (eave - top))
}

/** What part of `from` to `to` can be seen, if there is room for anything. */
const seen = (view: View, from: number, to: number, room = 24) => {
  const left = Math.max(from, view.left + 14)
  const right = Math.min(to, view.right - 14)
  return right - left >= room ? { left, right } : null
}

/** The wings go up, out, down and out again, some times a second. */
const beat = (t: number, rate: number) =>
  [0, 1, 2, 1][Math.floor(t * rate) % 4] ?? 1

/** Comes in to land, potters about on the roof for a while, and is off. */
const duck: Maker = (view, random) => {
  const roof = seen(view, 50, 180) ?? seen(view, HUT.left + 12, HUT.right - 12)
  if (!roof) return null
  const way = random() < 0.5 ? 1 : -1
  // Room for a little walk in the same direction.
  const walk = 12
  const spot =
    way > 0
      ? pick(roof.left, roof.right - walk, random)
      : pick(roof.left + walk, roof.right, random)
  const start = { x: spot - way * 95, y: roofAt(spot) - 62 }
  const LANDS = 2.2
  const LEAVES = 14
  const at = (x: number): Point => ({ x, y: roofAt(Math.round(x)) + 1 })
  const doing = (t: number): { flip?: boolean; frame: string; x: number } => {
    if (t < 1) return { frame: "stand", x: spot }
    if (t < 3) {
      const step = Math.floor((t - 1) * 4)
      return {
        frame: step % 2 ? "stand" : "walk",
        x: spot + way * Math.min(walk, (t - 1) * 6),
      }
    }
    const x = spot + way * walk
    if (t < 4) return { frame: "stand", x }
    if (t < 5.6) return { frame: t % 0.5 < 0.3 ? "peck" : "stand", x }
    if (t < 6.6) return { flip: way > 0, frame: "stand", x }
    if (t < 9) return { flip: way > 0, frame: "preen", x }
    if (t < 10) return { flip: way > 0, frame: "stand", x }
    return { frame: "stand", x }
  }
  return {
    draw: (t) => {
      const flip = way < 0
      if (t < LANDS) {
        const down = ease(t / LANDS)
        const end = at(spot)
        return [
          {
            flip,
            // It brakes with its wings just before it lands.
            frame: `duck_fly_${beat(t, t > LANDS - 0.6 ? 16 : 11)}`,
            layer: "roof",
            x: between(start.x, end.x, 1 - (1 - t / LANDS) ** 1.4),
            y: between(start.y, end.y, down),
          },
        ]
      }
      if (t < LEAVES) {
        const { flip: other, frame, x } = doing(t - LANDS)
        return [
          {
            flip: other ?? flip,
            frame: `duck_${frame}`,
            layer: "roof",
            ...at(x),
          },
        ]
      }
      const away = t - LEAVES
      const from = at(spot + way * walk)
      return [
        {
          flip,
          frame: `duck_fly_${beat(away, 14)}`,
          layer: "roof",
          x: from.x + way * (away * 22 + away ** 2 * 22),
          y: from.y - away * 20 - away ** 2 * 6,
        },
      ]
    },
    puffs: [
      {
        ...at(spot),
        count: 9,
        floor: at(spot).y + 5,
        kind: "snow",
        t: LANDS,
        up: 24,
      },
      {
        ...at(spot + way * walk),
        count: 6,
        floor: at(spot).y + 5,
        kind: "snow",
        t: LEAVES,
        up: 18,
      },
    ],
    s: LEAVES + 3.4,
  }
}

/** Trots by on the ice, stops to smell it and look about, and trots on. */
const fox: Maker = (view, random) => {
  const middle = seen(view, 30, WIDTH - 30)
  if (!middle) return null
  const way = random() < 0.5 ? 1 : -1
  const stop = pick(middle.left + 8, middle.right - 8, random)
  const from = way > 0 ? view.left - 16 : view.right + 16
  const to = way > 0 ? view.right + 16 : view.left - 16
  const SPEED = 30
  const comes = Math.abs(stop - from) / SPEED
  const RESTS = 4.4
  const goes = Math.abs(to - stop) / SPEED
  return {
    draw: (t) => {
      const base = { flip: way < 0, layer: "ice" as const, y: ICE_Y }
      const rest = t - comes
      if (rest >= 0 && rest < RESTS)
        return [
          {
            ...base,
            // Looks back the way it came, and then goes on.
            flip: rest > 3 && rest < 3.9 ? way > 0 : way < 0,
            frame: rest > 0.5 && rest < 2.2 ? "fox_sniff" : "fox_look",
            x: stop,
          },
        ]
      const x =
        rest < 0 ? from + way * t * SPEED : stop + way * (rest - RESTS) * SPEED
      return [{ ...base, frame: `fox_run_${Math.floor(t * 7) % 2}`, x }]
    },
    s: comes + RESTS + goes,
  }
}
/** In front of the open water, and before the edge of the ice. */
const ICE_Y = 186

/** The cat of the baths goes along the roof of the hut, and sits for a bit. */
const cat: Maker = (view, random) => {
  const roof = seen(view, HUT.left + 14, HUT.right - 14, 40)
  if (!roof) return null
  const from = roof.right
  const to = roof.left + 6
  const seat = pick(to + 14, from - 14, random)
  const SPEED = 11
  const UP = 0.5
  const first = (from - seat) / SPEED
  const SITS = 7
  const second = (seat - to) / SPEED
  const y = HUT.top + 1
  const walking = (t: number, x: number): Sprite => ({
    frame: `cat_walk_${Math.floor(t * 4) % 2}`,
    layer: "roof",
    x,
    y,
  })
  return {
    draw: (t) => {
      // Up from behind the hut, and down again on the other side of it.
      if (t < UP) {
        const at = t / UP
        const high = Math.sin(at * Math.PI * 0.72) * 20
        return [{ frame: "cat_leap", layer: "yard", x: from, y: y + 13 - high }]
      }
      let left = t - UP
      if (left < first) return [walking(t, from - left * SPEED)]
      left -= first
      if (left < SITS) {
        const licks = left > 2.5 && left < 4.8
        const flick = left % 1.7 < 0.3 ? "_1" : ""
        return [
          {
            frame: licks ? "cat_lick" : `cat_sit${flick}`,
            layer: "roof",
            x: seat,
            y,
          },
        ]
      }
      left -= SITS
      if (left < second) return [walking(t, seat - left * SPEED)]
      const down = (left - second) / UP
      return [
        {
          frame: "cat_leap",
          layer: "yard",
          x: to - down * 4,
          y: y - Math.sin(down * Math.PI) * 5 + down * 22,
        },
      ]
    },
    s: UP * 2 + first + SITS + second,
  }
}

/** Late geese on their way south, in a line that is bent in the middle. */
const geese: Maker = (view, random) => {
  const high = pick(8, 26, random)
  const S = 15
  const flock = [0, 1, 2, 3, 4, 5, 6].map((index) => {
    const side = index % 2 ? 1 : -1
    const row = Math.ceil(index / 2)
    return { x: row * 7 + (side > 0 ? 1 : 0), y: row * 3 * side }
  })
  return {
    draw: (t) => {
      const lead = between(view.right + 8, view.left - 36, t / S)
      return flock.map(({ x, y }, index) => ({
        alpha: 0.75,
        frame: `goose_${beat(t + index * 0.13, 6)}`,
        layer: "sky",
        x: lead + x,
        y: high + 10 + y + Math.sin(t * 0.8 + index) * 0.6,
      }))
    },
    s: S,
  }
}

/** A fish wants a look at the air, and hits its head on the ice. */
const fish: Maker = (view, random) => {
  const x = pick(view.left + 24, view.right - 24, random)
  const [deep, ice] = [232, 205]
  const S = 5
  return {
    draw: (t) => {
      const up = Math.min(1, t / 1.4)
      const down = Math.max(0, t - 3.2) / (S - 3.2)
      // It bounces, and then has to think about it.
      const bump = t > 1.4 && t < 1.7 ? 2 : 0
      return [
        {
          alpha: Math.min(1, t * 2, (S - t) * 2),
          flip: down > 0,
          frame: up < 1 ? "fish_up" : "fish_over",
          layer: "deep",
          x: x + up * 9 - down * 16,
          y: deep - up * up * (deep - ice) + bump + down * down * 26,
        },
      ]
    },
    s: S,
  }
}

/** A star falls, and is gone before anyone has thought of a wish. */
const star: Maker = (view, random) => {
  const x = pick(view.left + 30, view.right - 10, random)
  const y = pick(-10, 14, random)
  return {
    draw: (t) =>
      Array.from({ length: 9 }, (_, tail) => {
        const at = t * 95 - tail * 1.6
        return {
          alpha: Math.max(0, (1 - tail / 9) * (1 - t / 0.6) * (at > 0 ? 1 : 0)),
          frame: "pixel",
          layer: "sky" as const,
          x: x - at,
          y: y + at * 0.42,
        }
      }),
    s: 0.6,
  }
}

/** Loose snow slides off a roof, and falls as dust. */
const snow: Maker = (view, random) => {
  const eaves = [
    { x: SAUNA.right - 3, y: SAUNA.eave + 6 },
    { x: HUT.left + 2, y: HUT.top + 7 },
  ].filter(({ x }) => x > view.left + 6 && x < view.right - 6)
  const eave = eaves[Math.floor(random() * eaves.length)]
  if (!eave) return null
  return {
    draw: () => [],
    puffs: Array.from({ length: 9 }, (_, index) => ({
      ...eave,
      count: index < 5 ? 6 : 2,
      floor: FLOOR_Y,
      kind: "snow",
      t: index * 0.13,
      up: 2,
    })),
    s: 2.4,
  }
}

/** Gunde sees to his feathers, and has a look at what goes on below. */
const preen: Maker = (_, random) => {
  const dips = random() < 0.5
  return {
    draw: () => [],
    s: dips ? 3.4 : 4.6,
    swan: (t) => {
      if (!dips) return `swan_preen_${Math.floor(t * 3.4) % 2}`
      return t < 1.4 || (t > 2 && t < 3.2) ? "swan_dip" : null
    },
  }
}

export const VISITORS: Record<Visitor, Maker> = {
  cat,
  duck,
  fish,
  fox,
  geese,
  preen,
  snow,
  star,
}

/** The duck comes round more often than the rest. */
const TURNS: Visitor[] = [
  "duck",
  "preen",
  "fish",
  "fox",
  "duck",
  "snow",
  "cat",
  "star",
  "geese",
  "preen",
]

/** How long it is quiet in between, in seconds. */
const FIRST = 7
const QUIET = { from: 13, to: 26 }

/** Decides who comes by, one at a time and not the same twice in a row. */
export class Ambient {
  private readonly random: () => number
  private visit: Visit | null = null
  private last: Visitor | null = null
  private t = 0
  private wait = FIRST

  constructor(random: () => number = Math.random) {
    this.random = random
  }

  get busy() {
    return !!this.visit
  }

  /** What Gunde looks like, when it is he who is up to something. */
  get swan() {
    return this.visit?.swan?.(this.t) ?? null
  }

  get sprites() {
    return this.visit?.draw(this.t) ?? []
  }

  /** Has someone come by now, if there is room for them in the view. */
  invite(who: Visitor, view: View) {
    const visit = VISITORS[who](view, this.random)
    if (!visit) return false
    this.visit = visit
    this.last = who
    this.t = 0
    return true
  }

  /** Moves on, and says what flies up on the way. */
  step(dt: number, view: View): Puff[] {
    if (!this.visit) {
      this.wait -= dt
      if (this.wait > 0) return []
      const others = TURNS.filter((who) => who !== this.last)
      const who = others[Math.floor(this.random() * others.length)]
      this.wait = this.invite(who!, view) ? 0 : 1
      if (!this.visit) return []
      return this.puffs(-1, 0)
    }
    const from = this.t
    this.t += dt
    const puffs = this.puffs(from, this.t)
    if (this.t >= this.visit.s) this.rest()
    return puffs
  }

  private puffs(from: number, to: number) {
    return (this.visit?.puffs ?? []).filter(({ t }) => t > from && t <= to)
  }

  private rest() {
    this.visit = null
    this.wait = between(QUIET.from, QUIET.to, this.random())
  }

  /** Everyone is gone at once, as when it gets dark. */
  clear() {
    if (this.visit) this.rest()
  }
}
