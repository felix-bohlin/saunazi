import type { Lies } from "./drowned.ts"
import { FLOOR_Y, WIDTH } from "./layout.ts"
import type { Point } from "./walker.ts"

/**
 * What goes on around the sauna without anyone in the story taking notice: a
 * duck on the roof, a fox on the ice. Some of them would like a piece of Tommy. None of it makes a sound, leaves a trace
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
  /** How far Tommy is pulled along by whoever has hold of him. */
  tug?: (t: number) => Point
}

/** What can be seen right now, from side to side, and where Tommy is if he is. */
export type View = { left: number; right: number; tommy?: Lies | null }

export type Visitor =
  | "cat"
  | "duck"
  | "fish"
  | "fox"
  | "geese"
  | "hawk"
  | "preen"
  | "snow"
  | "star"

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

/** Whether he can be reached from above the ice. */
const inReach = (tommy: Lies) =>
  tommy.look === "afloat" || tommy.look === "awash"

/** The end of him that is nearest to the edge of the ice: his feet. */
const FEET = 19
const STILL: Point = { x: 0, y: 0 }

/** Someone who has hold of him pulls, and pulls again, and gets a little way. */
const pull = (t: number, tugs: number, s: number, reach: number) => {
  const at = Math.max(0, Math.min(tugs, t / s))
  const part = at % 1
  const jerk = part < 0.35 ? part / 0.35 : 1 - (part - 0.35) * 0.6
  return at >= tugs ? 0 : ((Math.floor(at) + jerk) / tugs) * reach
}

/** Sets its teeth in his foot. Either it gets a bit of him, or it sits down. */
const bite = (view: View, { x, y }: Lies, random: () => number): Visit => {
  const spot = { x: x + FEET + 13, y: y + 5 }
  const from = { x: view.right + 16, y: ICE_Y - 4 }
  const wins = random() < 0.65
  const far = Math.hypot(from.x - spot.x, from.y - spot.y)
  // It has further to go on a wide screen, but nobody waits longer for it.
  const comes = Math.min(far / 32, 3.2)
  const leaves = Math.min(far / (wins ? 48 : 26), wins ? 2.4 : 3.4)
  const LOOKS = 0.9
  const TUGS = { count: 5, s: 0.5 }
  const pulls = comes + LOOKS
  const loose = pulls + TUGS.count * TUGS.s
  const RESTS = wins ? 0.7 : 2.4
  const goes = loose + RESTS
  const BACK = 5
  const tug = (t: number) =>
    t < pulls || t >= loose ? 0 : pull(t - pulls, TUGS.count, TUGS.s, 5)
  return {
    draw: (t) => {
      const base = { flip: true, layer: "ice" as const }
      const end = { x: spot.x + BACK, y: spot.y }
      if (t < comes) {
        const at = t / comes
        return [
          {
            ...base,
            frame: `fox_run_${Math.floor(t * 7) % 2}`,
            x: between(from.x, spot.x, at),
            y: between(from.y, spot.y, at),
          },
        ]
      }
      if (t < loose) {
        // A look around first, in case there is someone who minds.
        const frame = t < pulls - 0.35 ? "fox_look" : "fox_sniff"
        return [{ ...base, frame, x: spot.x + tug(t), y: spot.y }]
      }
      if (t < goes) {
        const since = t - loose
        const over = !wins && since < 1.3
        const hop = over ? Math.sin(Math.min(1, since / 0.3) * Math.PI) * 5 : 0
        const at = { x: end.x, y: end.y - hop }
        return [
          { ...base, ...at, frame: over ? "fox_over" : "fox_look" },
          ...(wins ? [carried(at.x - 11, at.y - 7)] : []),
        ]
      }
      const away = end.x + ((t - goes) / leaves) * (far + 8)
      const run = {
        ...base,
        flip: false,
        frame: `fox_run_${Math.floor(t * (wins ? 10 : 6)) % 2}`,
        x: away,
        y: end.y,
      }
      return wins ? [run, carried(away + 11, end.y - 5)] : [run]
    },
    puffs: [
      splash({ x: x + FEET, y: y + 2 }, loose, 12),
      ...(wins
        ? []
        : [
            {
              count: 8,
              floor: spot.y,
              kind: "snow" as const,
              t: loose + 0.3,
              up: 20,
              x: spot.x + BACK,
              y: spot.y,
            },
          ]),
    ],
    s: goes + leaves,
    tug: (t) => ({ x: Math.round(tug(t)), y: 0 }),
  }
}

const carried = (x: number, y: number): Sprite => ({
  frame: "morsel",
  layer: "ice",
  x,
  y,
})

const splash = ({ x, y }: Point, t: number, count: number): Puff => ({
  count,
  floor: y + 3,
  kind: "water",
  t,
  up: 26,
  x,
  y,
})

/**
 * Comes down on his back, helps itself, and then has a go at all of him. He is
 * a grown man and it is a hawk, so it has to make do with less.
 */
const hawk: Maker = (view, random) => {
  const { tommy } = view
  if (!tommy || !inReach(tommy)) return null
  if (tommy.x < view.left + 14 || tommy.x > view.right - 14) return null
  const way = random() < 0.5 ? 1 : -1
  const spot = { x: tommy.x + 2, y: tommy.y - 1 }
  const from = { x: spot.x - way * 105, y: spot.y - 125 }
  const LANDS = 1.7
  const PECKS = LANDS + 0.8
  const LIFTS = PECKS + 1.35
  const DROPS = LIFTS + 2.4
  const LEAVES = DROPS + 1.7
  const heaved = (t: number) =>
    t < LIFTS || t >= DROPS ? 0 : pull(t - LIFTS, 4, (DROPS - LIFTS) / 4, 5)
  /** He goes under a little when it lands, and when it has to let go. */
  const dips = (t: number) => {
    if (t > LANDS && t < LANDS + 0.3) return 2
    const fell = t - DROPS
    return fell < 0 || fell > 0.45
      ? 0
      : between(-4, 2, Math.min(1, fell / 0.15))
  }
  const tug = (t: number) => Math.round(dips(t) - heaved(t))
  return {
    draw: (t) => {
      const base = { flip: way < 0, layer: "ice" as const }
      if (t < LANDS) {
        const at = t / LANDS
        return [
          {
            ...base,
            // Wings out on the way down, and then it brakes.
            frame: `hawk_fly_${at < 0.7 ? 1 : beat(t, 14)}`,
            x: between(from.x, spot.x, 1 - (1 - at) ** 1.3),
            y: between(from.y, spot.y, ease(at)),
          },
        ]
      }
      const on = { x: spot.x, y: spot.y + tug(t) }
      if (t < LIFTS) {
        const frame = t > PECKS && t % 0.45 < 0.27 ? "hawk_peck" : "hawk_sit"
        return [{ ...base, ...on, frame }]
      }
      if (t < DROPS)
        return [
          { ...base, ...on, frame: `hawk_fly_${beat(t, 17)}`, y: on.y - 1 },
        ]
      if (t < LEAVES) {
        const since = t - DROPS
        // Looks both ways, to see whether anyone saw.
        const flip = since > 0.5 && since < 1.1 ? way > 0 : way < 0
        const frame = since > 1.4 ? "hawk_peck" : "hawk_sit"
        return [{ ...base, ...on, flip, frame }]
      }
      const away = t - LEAVES
      const x = spot.x + way * (away * 24 + away ** 2 * 20)
      const y = spot.y - away * 26 - away ** 2 * 10
      return [
        { ...base, frame: `hawk_fly_${beat(away, 12)}`, x, y },
        carried(x - way, y + 2),
      ]
    },
    puffs: [
      splash(spot, LANDS, 9),
      splash(spot, DROPS, 18),
      splash(spot, LEAVES, 6),
    ],
    s: LEAVES + 2.2,
    tug: (t) => ({ x: 0, y: tug(t) }),
  }
}

/** Can smell him down there, and scratches at the ice above him. */
const dig = (view: View, { x }: Lies): Visit => {
  const spot = x - 9
  const from = view.left - 16
  const SPEED = 30
  const comes = (spot - from) / SPEED
  const DIGS = 1.2
  const RESTS = 6
  const goes = comes + RESTS
  return {
    draw: (t) => {
      const base = { layer: "ice" as const, y: ICE_Y }
      const rest = t - comes
      if (rest >= 0 && rest < RESTS) {
        const digs = rest > DIGS && rest < 4.4
        const looks = rest < 0.5 || rest >= 4.8
        return [
          {
            ...base,
            flip: rest > 5.3,
            frame: looks ? "fox_look" : "fox_sniff",
            x: spot + (digs && Math.floor(t * 9) % 2 ? 1 : 0),
          },
        ]
      }
      const way = rest < 0 ? 1 : -1
      const trotted = rest < 0 ? t : rest - RESTS
      return [
        {
          ...base,
          flip: way < 0,
          frame: `fox_run_${Math.floor(t * 7) % 2}`,
          x: (rest < 0 ? from : spot) + way * trotted * SPEED,
        },
      ]
    },
    puffs: Array.from({ length: 8 }, (_, index) => ({
      count: 3,
      floor: ICE_Y,
      kind: "snow",
      t: comes + DIGS + index * 0.4,
      up: 16,
      x: spot + 6,
      y: ICE_Y,
    })),
    s: goes + comes,
  }
}

/** Trots by on the ice, stops to smell it and look about, and trots on. */
const fox: Maker = (view, random) => {
  const { tommy } = view
  if (tommy && tommy.x > view.left + 24 && tommy.x + FEET < view.right - 24)
    return inReach(tommy) ? bite(view, tommy, random) : dig(view, tommy)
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
  hawk,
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
  "hawk",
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

  /** How far Tommy has been pulled from where he lies. */
  get tug() {
    return this.visit?.tug?.(this.t) ?? STILL
  }

  /** How long whoever is here stays in all, in seconds. */
  get stay() {
    return this.visit?.s ?? 0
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

  /** Whoever has hold of Tommy is gone, as when he is moved. */
  letGo() {
    if (this.visit?.tug) this.rest()
  }

  /** Everyone is gone at once, as when it gets dark. */
  clear() {
    if (this.visit) this.rest()
  }
}
