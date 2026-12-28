import type { Cue } from "./acting.ts"
import type { Visitor } from "./ambient.ts"
import { FLOOR_Y, WIDTH } from "./layout.ts"
import type { Cast, LadlesScene, Pose } from "./scene.ts"
import { FIRE, SEAT_Y, SPOT, STONES } from "./scenery.ts"
import { sfx } from "./sound.ts"
import { FROST, SPARKS, WATER } from "./spray.ts"
import type { Ctx } from "./stage.ts"
import type { Point } from "./walker.ts"

/**
 * What people do with their whole bodies at certain moments of the night. All
 * of it runs on the scene's time, so a night that is played again from its
 * moves passes through here just as fast as through the rest.
 */

type Play = Cue<Pose>[]

/** Where the water is in Agda's hole, and where she stands on the ladder. */
const SURFACE = 165
const RUNG = { x: 246, y: 162 }

const splash = (scene: LadlesScene, at: Point, amount = 1) => {
  scene.burst({
    at,
    colors: WATER,
    count: Math.round(64 * amount),
    floor: SURFACE,
    over: 14,
    size: 2,
    spread: 46 * amount,
    up: 140 * Math.sqrt(amount),
  })
}

/** Agda goes at the ice with her elbow until there is a hole in it. */
export const breakIce = async (scene: LadlesScene, crash: () => void) => {
  const hit = (strength: 1 | 2 | 3) => () => {
    sfx(strength === 3 ? "ice" : "thud", strength / 3)
    if (strength === 3) sfx("splash", 0.4)
    scene.setIce(
      strength === 1 ? "chipped" : strength === 2 ? "cracked" : "hole",
    )
    scene.burst({
      at: { x: RUNG.x + 4, y: SURFACE - 4 },
      colors: strength === 3 ? [...FROST, ...WATER] : FROST,
      count: strength * strength * 4,
      floor: SURFACE + 2,
      over: strength * 5,
      size: strength === 3 ? 3 : 1,
      spread: 14 + strength * 12,
      up: 30 + strength * 18,
    })
    scene.shake(0.08 * strength)
    if (strength === 3) crash()
  }
  const blow = (strength: 1 | 2 | 3): Play => [
    { pose: "elbow0", s: strength === 3 ? 0.55 : 0.3 },
    { pose: "elbow1", run: hit(strength), s: 0.22 },
  ]
  await scene.perform("agda", [
    { flip: false, pose: "crouch", s: 0.2 },
    { arc: 5, s: 0.28, to: RUNG },
    ...blow(1),
    ...blow(2),
    ...blow(3),
    { s: 0.25 },
    { pose: "climb0", s: 0.16, to: { y: 156 } },
    { pose: "climb1", s: 0.16, to: { x: SPOT.ladder.x, y: FLOOR_Y } },
  ])
}

/** She jumps in from where she is. Her hat stays behind on the water. */
export const plunge = async (scene: LadlesScene, high = 22) => {
  const { x, y } = SPOT.agdaSwim
  await scene.perform("agda", [
    { flip: false, pose: "stand", s: 0.3 },
    { pose: "crouch", s: 0.3 },
    {
      arc: high,
      clip: SURFACE,
      late: "tuck",
      pose: "leap",
      run: () => sfx("whoosh", 0.4),
      s: 0.5 + high * 0.011,
      to: { x, y: SURFACE + 2 },
    },
    {
      run: () => {
        sfx("bigSplash")
        splash(scene, { x, y: SURFACE })
        scene.shake()
        scene.flap()
        void scene
          .toss(
            ["fur_hat"],
            { x, y: SURFACE - 8 },
            { x, y: SURFACE - 2 },
            {
              arc: 26,
              s: 0.75,
            },
          )
          .then(() => {
            scene.float("fur_hat", { x, y: SURFACE + 1 })
            splash(scene, { x, y: SURFACE }, 0.15)
          })
      },
      s: 0.16,
      to: { y: y + 34 },
    },
    { s: 0.9 },
    ...[0, 1, 2].map((blub) => ({
      run: () => {
        sfx("drip", 0.5)
        scene.burst({
          at: { x: x - 4 + blub * 4, y: SURFACE + 1 },
          colors: WATER,
          count: 3,
          floor: SURFACE + 1,
          spread: 6,
          up: 22,
        })
      },
      s: 0.24,
    })),
  ])
}

/** She comes up again, right under her hat. */
export const surface = async (scene: LadlesScene) => {
  const { x, y } = SPOT.agdaSwim
  await scene.perform("agda", [
    {
      pose: "swim",
      run: () => {
        scene.float(null)
        sfx("splash", 0.5)
        splash(scene, { x, y: SURFACE }, 0.3)
      },
      s: 0,
      to: { x, y: y + 11 },
    },
    { arc: 3, s: 0.35, to: { y } },
    { clip: null, s: 0 },
  ])
}

/** Up the ladder, and a shake that would do a dog proud. */
export const climbOut = async (scene: LadlesScene) => {
  const up = [177, 172, 167, 161, 155, FLOOR_Y]
  const shake = (way: -1 | 1) => () =>
    scene.burst({
      at: { x: RUNG.x, y: FLOOR_Y - 14 },
      colors: WATER,
      count: 5,
      floor: FLOOR_Y + 1,
      lean: way * 0.6,
      over: 10,
      spread: 44,
      up: 40,
    })
  await scene.perform("agda", [
    { flip: true, s: 0.5, to: { x: RUNG.x } },
    { clip: SURFACE, flip: false, s: 0 },
    ...up.map((y, step) => ({
      pose: step % 2 ? ("climb1" as const) : ("climb0" as const),
      run: () => {
        if (step % 2) sfx("drip", 0.4)
        splash(scene, { x: RUNG.x, y: Math.min(SURFACE, y) }, 0.12)
      },
      s: 0.17,
      to: { y },
    })),
    { clip: null, pose: "stand", s: 0.3 },
    ...[1, -1, 1, -1, 1, -1].map((way) => ({
      flip: way < 0,
      pose: "crouch" as const,
      run: shake(way as -1 | 1),
      s: 0.075,
    })),
    { flip: false, pose: "stand", s: 0.25 },
  ])
  scene.soak("agda", 6)
  scene.fume("agda")
}

/** Up through the hatch from under the deck, or down into it. */
export const throughHatch = async (
  scene: LadlesScene,
  id: Cast,
  way: "down" | "up",
) => {
  const deep = FLOOR_Y + 30
  const steps = [0, 1, 2, 3, 4].map((step) => FLOOR_Y + 24 - step * 6)
  const rungs = way === "up" ? steps : [...steps.toReversed(), deep]
  await scene.perform(id, [
    { clip: FLOOR_Y, flip: false, s: 0 },
    ...rungs.map((y, step) => ({
      pose: step % 2 ? ("climb1" as const) : ("climb0" as const),
      s: 0.16,
      to: { x: HATCH_X, y },
    })),
    ...(way === "up" ? [{ clip: null, pose: "stand" as const, s: 0.1 }] : []),
  ])
}
export const HATCH_X = 205

/** Gunde draws himself up in the water, and Kallfors sees him do it. */
export const menace = async (scene: LadlesScene) => {
  const at = scene.position("kallfors")
  if (!at) return
  await Promise.all([
    scene.performSwan([
      { flip: true, pose: "coil", s: 0.25 },
      {
        arc: 3,
        pose: "threat",
        run: () => {
          const { x } = scene.anchor("gunde")!
          splash(scene, { x, y: SURFACE }, 0.25)
        },
        s: 0.3,
      },
    ]),
    scene.perform("kallfors", [
      { flip: false, pose: "stand", s: 0.35 },
      { arc: 4, pose: "cower", s: 0.25, to: { x: at.x - 2 } },
      { s: 0.3 },
      { s: 0.25, to: { x: at.x - 4 } },
    ]),
  ])
}

/** How far from the middle of Gunde the tip of his beak is when he bites. */
const BEAK = 18
/** How far behind the middle of Kallfors his towel ends. */
const BEHIND = 4
/** Where Gunde stands to have his beak in the towel of someone at `x`. */
const behind = (x: number) => x + BEHIND + BEAK
/** How long he runs, how long Gunde is in the air, and each tug at the towel. */
const TURN = 0.3
const LEAP = 0.55
const YELP = 0.34
const TUG = 0.3

/**
 * Kallfors turns to run, but Gunde gets him by the towel. There is a tug of war
 * on the ice, which Gunde wins by letting go.
 */
export const slip = async (scene: LadlesScene, to: Point) => {
  const from = scene.position("kallfors")
  if (!from) return
  const caught = from.x - 3
  const close = { x: to.x + 4, y: FLOOR_Y - 16 }
  const pulls = [caught + 2, caught + 1, caught + 5, caught + 4, caught + 8]
  const run = (x: number, step: number): Play =>
    [0, 1].map((half) => ({
      // His feet go like drumsticks, but they get no hold on the ice.
      pose: (step + half) % 2 ? ("flee1" as const) : ("flee0" as const),
      run: () => {
        sfx("step", 0.4)
        scene.burst({
          at: { x: scene.position("kallfors")?.x ?? x, y: FLOOR_Y },
          colors: FROST,
          count: 4,
          floor: FLOOR_Y + 1,
          lean: 0.6,
          over: 8,
          spread: 30,
          up: 26,
        })
      },
      s: TUG / 2,
      to: { x: half ? x : x - 1 },
    }))
  const pool = scene.anchor("gunde")?.x ?? to.x + 18
  const gunde = scene.performSwan([
    { flip: true, pose: "coil", s: TURN },
    {
      arc: 15,
      pose: "fly",
      run: () => {
        sfx("whoosh")
        sfx("splash", 0.7)
        splash(scene, { x: pool, y: SURFACE }, 0.7)
        scene.ruffle()
        // Everyone has waited for this all night, so there is time to see it.
        scene.slowly(close, 0.45)
      },
      s: LEAP,
      to: { x: behind(caught), y: FLOOR_Y },
    },
    {
      pose: "bite",
      run: () => {
        sfx("snap")
        scene.slowly(close)
        scene.shake(0.12)
      },
      s: YELP,
    },
    ...pulls.map((x, index) => ({
      run: () => {
        if (index === 0) scene.slowly(close, 1)
        if (index % 2 === 0) sfx("whoosh", 0.3)
      },
      s: TUG,
      to: { x: behind(x) },
    })),
    // He lets go, and hops out of the way of what comes.
    {
      arc: 7,
      pose: "won",
      run: () => scene.ruffle(),
      s: 0.4,
      to: { x: to.x + 24 },
    },
    { s: 0.35 },
    { run: () => sfx("quack", 2), s: 1.1 },
    {
      arc: 9,
      s: 0.4,
      to: { x: pool, y: SURFACE + 3 },
    },
    {
      pose: "swim",
      run: () => {
        sfx("splash", 0.6)
        splash(scene, { x: pool, y: SURFACE }, 0.5)
      },
      s: 0.1,
    },
  ])
  const kallfors = scene.perform("kallfors", [
    { pose: "cower", s: TURN },
    { flip: true, pose: "flee0", s: LEAP / 2 },
    { pose: "flee1", s: LEAP / 2, to: { x: caught } },
    { arc: 6, pose: "hit", s: YELP },
    ...pulls.flatMap(run),
    {
      arc: 11,
      pose: "slip",
      run: () => sfx("whoosh", 0.5),
      s: 0.42,
      to,
    },
    {
      pose: "sit",
      run: () => {
        sfx("thud")
        scene.shake(0.3)
        scene.setFrost(to.x, 0)
        scene.burst({
          at: { x: to.x, y: FLOOR_Y - 1 },
          colors: FROST,
          count: 22,
          floor: FLOOR_Y + 1,
          over: 14,
          size: 2,
          spread: 48,
          up: 44,
        })
      },
      s: 0.7,
    },
    // The towel freezes to the deck, and he finds out bit by bit.
    ...[1, 2, 3].flatMap((bit): Play => [
      {
        arc: 4 - bit,
        pose: "strain",
        run: () => {
          sfx("ice", 0.15 + bit * 0.1)
          scene.setFrost(to.x, bit / 3)
          scene.burst({
            at: { x: to.x, y: FLOOR_Y - 3 },
            colors: FROST,
            count: 5,
            floor: FLOOR_Y + 1,
            over: 16,
            spread: 14,
            up: 26,
          })
        },
        s: 0.26,
      },
      { pose: "startle", s: 0.3 },
    ]),
    { pose: "sit", s: 0.4 },
    { run: () => scene.slowly(null), s: 0 },
  ])
  await Promise.all([gunde, kallfors])
}

/**
 * Where Gunde stands with what he took, so that it is seen against the dark and
 * not the firewood. The keeper takes it back from the other side of the ladder.
 */
const LOOT_X = 216
/** Where he swims afterwards, and where Kallfors waits on one foot. */
const POOL_X = 194
export const ROBBED_X = 286
export const TUG_AT = { x: LOOT_X + BEAK + 15, y: FLOOR_Y }

/** Gunde has waited years for this. He takes the clog off Kallfors's foot. */
export const stealClog = async (scene: LadlesScene) => {
  const from = scene.position("kallfors")
  if (!from) return
  const pool = scene.anchor("gunde")?.x ?? POOL_X
  const bites = from.x - 3 - BEAK
  await Promise.all([
    scene.performSwan([
      { flip: false, pose: "coil", s: TURN },
      {
        arc: 13,
        pose: "fly",
        run: () => {
          sfx("whoosh")
          sfx("splash", 0.7)
          splash(scene, { x: pool, y: SURFACE }, 0.7)
          scene.ruffle()
        },
        s: LEAP,
        to: { x: bites, y: FLOOR_Y },
      },
      {
        pose: "bite",
        run: () => {
          sfx("snap")
          scene.shake(0.12)
        },
        s: YELP,
      },
      {
        run: () => {
          scene.setClogs("beak")
          sfx("clog")
        },
        s: 0.1,
      },
      { arc: 9, pose: "won", s: 0.45, to: { x: LOOT_X } },
      { run: () => sfx("quack", 2), s: 0.9 },
    ]),
    scene.perform("kallfors", [
      { flip: true, pose: "stand", s: TURN + LEAP },
      { arc: 6, pose: "hit", s: YELP },
      { arc: 5, s: 0.3, to: { x: from.x + 6 } },
      ...[0.3, 0.65, 1].map((part) => ({
        arc: 5,
        pose: "cower" as const,
        run: () => sfx("clog", 0.6),
        s: 0.3,
        to: { x: Math.round(from.x + (ROBBED_X - from.x) * part) },
      })),
      { s: 0.5 },
      // Whatever has happened, he stands up straight.
      { pose: "stand", s: 0.3 },
    ]),
  ])
}

/** One pull of it, back or forth. */
const pull = (x: number, index: number) => ({
  run: () => {
    if (index % 2 === 0) sfx("whoosh", 0.3)
  },
  s: 0.2,
  to: { x },
})

/** A tug at the clog. Gunde tugs back, unless it is the last one. */
export const tugClog = async (scene: LadlesScene, last: boolean) => {
  const pulls = last ? [2, 0, 3, 1, 5] : [3, -2, 1, -3, 0]
  await Promise.all([
    scene.performSwan([
      { flip: false, pose: "bite", s: 0.1 },
      ...pulls.map((by, index) => pull(LOOT_X + by, index)),
    ]),
    scene.perform("keeper", [
      { flip: true, pose: "work", s: 0.1 },
      ...pulls.map((by) => ({ s: 0.2, to: { x: TUG_AT.x + by } })),
    ]),
  ])
  if (!last) return
  scene.setClogs("keeper")
  sfx("snap")
  scene.ruffle()
  const pool = POOL_X
  await Promise.all([
    scene.perform("keeper", [
      { arc: 5, pose: "crouch", s: 0.35, to: { x: TUG_AT.x + 9 } },
      { pose: "work", s: 0.3 },
    ]),
    scene.performSwan([
      { arc: 7, pose: "won", s: 0.4, to: { x: LOOT_X - 4 } },
      { run: () => sfx("quack", 2), s: 0.8 },
      { arc: 9, s: 0.4, to: { x: pool, y: SURFACE + 3 } },
      {
        pose: "swim",
        run: () => {
          sfx("splash", 0.6)
          splash(scene, { x: pool, y: SURFACE }, 0.5)
        },
        s: 0.1,
      },
    ]),
  ])
}

/** The clog goes back to where it belongs. */
export const returnClog = async (scene: LadlesScene) => {
  const from = scene.position("keeper")
  const to = scene.position("kallfors")
  if (from && to) {
    await scene.perform("keeper", [{ flip: true, pose: "work", s: 0.35 }])
    await scene.perform("keeper", [{ pose: "crouch", s: 0.25 }])
  }
  scene.setClogs("worn")
  sfx("clog")
  await scene.perform("keeper", [{ pose: "stand", s: 0.15 }])
}

/** Someone tosses the keeper what they pay with, a coin at a time. */
export const pay = async (scene: LadlesScene, from: Cast, coins = 1) => {
  const giver = scene.position(from)
  const keeper = scene.position("keeper")
  if (!giver || !keeper) return sfx("plink")
  const way = Math.sign(keeper.x - giver.x) || 1
  for (let coin = 0; coin < coins; coin++) {
    await scene.toss(
      ["coin_0", "coin_1", "coin_2", "coin_1"],
      { x: giver.x + way * 8, y: giver.y - 14 },
      { x: keeper.x - way * 2, y: keeper.y - 9 },
      { arc: 16, s: 0.55 },
    )
    sfx("plink")
  }
}

/** Hands something over, from one pair of hands to the next. */
export const give = async (
  scene: LadlesScene,
  from: Cast,
  what: "book" | "bun" | "scarf",
  to: Cast = "keeper",
) => {
  const giver = scene.position(from)
  const taker = scene.position(to)
  scene.hold(from, null)
  if (giver && taker) {
    const way = Math.sign(taker.x - giver.x) || 1
    const high = (id: Cast) => (scene.isSeated(id) ? 9 : 13)
    await scene.toss(
      [`held_${what}`],
      { x: giver.x + way * 9, y: giver.y - high(from) },
      { x: taker.x - way * 6, y: taker.y - high(to) },
      { arc: 5, s: 0.45 },
    )
  }
  scene.hold(to, what)
}

/** A coin put down on the bench, for the trouble. */
export const layCoin = async (scene: LadlesScene, from: Cast) => {
  const giver = scene.position(from)
  if (!giver) return
  const at = { x: giver.x + 14, y: SEAT_Y[0] }
  await scene.perform(from, [{ flip: false, pose: "work", s: 0.35 }])
  await scene.toss(
    ["coin_0", "coin_1", "coin_2", "coin_1"],
    { x: giver.x + 9, y: giver.y - 15 },
    { x: at.x, y: at.y - 3 },
    { arc: 3, s: 0.3 },
  )
  sfx("plink")
  scene.put("coin_1", at)
  await scene.perform(from, [{ s: 0.4 }, { flip: true, pose: "stand", s: 0.1 }])
}

/** Her hat goes the same way as she did. */
export const sinkHat = async (scene: LadlesScene) => {
  const { x } = SPOT.agdaSwim
  scene.float(null)
  sfx("drip", 0.6)
  splash(scene, { x, y: SURFACE }, 0.12)
  await scene.toss(
    ["fur_hat"],
    { x, y: SURFACE - 3 },
    { x, y: SURFACE + 2 },
    { arc: 0, s: 0.4 },
  )
}

/** How someone jumps when the truth is held up in front of them. */
const STARTLES: Partial<Record<Cast, { hops: number; s: number }>> = {
  agda: { hops: 1, s: 0.2 },
  elseMarie: { hops: 3, s: 0.24 },
  // He would rather that nobody saw it.
  kallfors: { hops: 0, s: 0.2 },
  kullberg: { hops: 7, s: 0.36 },
  pertti: { hops: 1, s: 0.3 },
  vivi: { hops: 2, s: 0.24 },
}

/**
 * Someone has been caught in a lie. They jump, and then each does what they do
 * when they would rather not be looked at. It takes them a while to stop.
 */
export const caught = async (scene: LadlesScene, id: Cast) => {
  const { hops, s } = STARTLES[id] ?? { hops: 2, s: 0.24 }
  const at = scene.position(id)
  if (!at) return
  if (scene.isSeated(id))
    await scene.perform(id, [
      { arc: hops, pose: "startle", run: () => sfx("tell", 0.5), s },
      { run: () => hops > 5 && sfx("thud", 0.4), s: 0.4 },
      { pose: "caught", s: 0.8 },
    ])
  else
    await scene.perform(id, [
      { arc: 2, pose: "stand", run: () => sfx("tell", 0.5), s: 0.2 },
      { s: 0.25 },
      { pose: id === "kallfors" ? "braced" : "stand", s: 0.8 },
    ])
  scene.unsettle(id, 5)
}

/** People look one way, or back again, but not all at the same moment. */
export const lookAway = (
  scene: LadlesScene,
  way: "left" | "right",
  ...ids: Cast[]
) =>
  Promise.all(
    ids.map((id, index) =>
      scene.perform(id, [
        { s: 0.15 + index * 0.3 },
        { flip: way === "left", s: 0.1 },
      ]),
    ),
  )

/** The keeper bends down and takes the paper from the one who sleeps on it. */
export const takePaper = async (scene: LadlesScene) => {
  const from = scene.position("kullberg")
  const keeper = scene.position("keeper")
  if (!from || !keeper) return
  const flip = from.x < keeper.x
  await scene.perform("keeper", [
    { flip, pose: "crouch", s: 0.45 },
    { pose: "scoop", s: 0.5 },
    {
      run: () => {
        sfx("scratch", 0.5)
        scene.setPose("kullberg", "robbed")
        scene.hold("keeper", "paper")
      },
      s: 0.35,
    },
    { pose: "work", s: 0.4 },
  ])
  await scene.perform("kullberg", [
    { s: 0.4 },
    { arc: 7, pose: "startle", run: () => sfx("thud", 0.5), s: 0.34 },
    { s: 0.35 },
    // He feels for it, but there is only towel.
    { pose: "caught", s: 0.5 },
    { flip: !flip, s: 0.35 },
    { flip: false, s: 0.3 },
  ])
  scene.unsettle("kullberg", 5)
}

/** Vivi draws the towel up over her face, or lets it down again. */
export const hideFace = (scene: LadlesScene, on: boolean) =>
  scene.perform(
    "vivi",
    on
      ? [
          { pose: "caught", s: 0.6 },
          { pose: "hide0", s: 0.35 },
          { pose: "hide", s: 0.3 },
        ]
      : [
          { pose: "hide0", s: 0.5 },
          { pose: "sit", s: 0.1 },
        ],
  )

/** A line in the logbook, then the blotter, and the book is shut. */
export const writeLog = (scene: LadlesScene) =>
  scene.perform("kallfors", [
    ...[0, 1, 2].flatMap(() => [
      { pose: "write" as const, run: () => sfx("scratch", 0.25), s: 0.9 },
      { pose: "bow" as const, s: 0.25 },
    ]),
    { pose: "work", s: 0.35 },
    { pose: "bow", run: () => sfx("thud", 0.4), s: 0.45 },
    { pose: "stand", s: 0.5 },
    // The clock is behind him.
    { flip: false, s: 0.9 },
    { flip: true, s: 0.1 },
  ])

/** Far enough down to see what has become of Tommy, on every screen. */
const BELOW = { x: SPOT.ladder.x + 7, y: 240 }

/**
 * The view goes down to Tommy under the ice, and then up again. A scene can
 * also open down there.
 */
export const lookDown = async ({ scene, story }: Ctx, opens = false) => {
  story.closeLine()
  scene.focus(BELOW)
  if (opens) scene.snapCamera()
  await story.wait(opens ? 2000 : 2800)
  scene.focus(null)
  await story.wait(900)
}

/** Someone hungry comes for Tommy, and there is time to see how it goes. */
export const comeFor = async (
  { scene, story }: Ctx,
  who: Extract<Visitor, "fox" | "hawk">,
) => {
  story.closeLine()
  scene.focus({ x: SPOT.ladder.x + 14, y: 154 })
  await story.wait(1100)
  const seconds = scene.visit(who)
  // The story goes on as they leave.
  if (seconds) await story.wait((seconds - 1) * 1000)
  scene.focus(null)
}

/** Down from the deck, and away over the ice until nobody can see them. */
export const overIce = async (scene: LadlesScene, id: Cast) => {
  const from = scene.position(id)
  if (!from) return
  const steps = Math.ceil((WIDTH + 20 - from.x) / 7)
  const feet = ["walk0", "walk1", "walk2", "walk1"] as const
  await scene.perform(id, [
    { flip: false, pose: "crouch", s: 0.3 },
    {
      arc: 6,
      pose: "walk0",
      s: 0.4,
      to: { x: from.x + 12, y: FLOOR_Y + 14 },
    },
    { pose: "crouch", run: () => sfx("ice", 0.3), s: 0.25 },
    ...Array.from({ length: steps }, (_, step) => ({
      pose: feet[step % feet.length]!,
      run: () => {
        if (step % 2 === 0) sfx("step", 0.4)
      },
      s: 0.17,
      to: { x: from.x + 12 + (step + 1) * 7 },
    })),
  ])
}

/** Kling bends down with the cuffs, one wrist and then the other. */
export const cuff = async (scene: LadlesScene) => {
  const held = scene.position("kallfors")
  if (!held) return
  await scene.walk("kling", { x: held.x + 17, y: FLOOR_Y }, "stand", true)
  scene.hold("kling", "cuffs")
  await scene.perform("kling", [
    { flip: true, s: 0.4 },
    { pose: "scoop", s: 0.35 },
    { run: () => sfx("click", 0.8), s: 0.3 },
    {
      run: () => {
        sfx("click")
        scene.hold("kling", null)
        scene.hold("kallfors", "cuffs")
      },
      s: 0.35,
    },
    { pose: "stand", s: 0.2 },
  ])
}

/** Warm water over the ice, until Kallfors and his towel come loose. */
export const thaw = async (scene: LadlesScene) => {
  const stuck = scene.position("kallfors")
  if (!stuck) return
  scene.hold("keeper", "bucket")
  await scene.walk("keeper", { x: stuck.x - 17, y: FLOOR_Y }, "stand", false)
  const drips = Array.from({ length: 7 }, (_, step) => ({
    run: () => {
      if (step % 3 === 0) sfx("schhh", 0.6)
      scene.burst({
        at: { x: stuck.x - 3, y: FLOOR_Y - 9 },
        colors: WATER,
        count: 9,
        floor: FLOOR_Y + 1,
        lean: 0.3,
        over: 6,
        size: 2,
        spread: 16,
        up: 8,
      })
      if (step === 3) scene.fume("kallfors")
    },
    s: 0.16,
  }))
  await scene.perform("keeper", [
    { flip: false, pose: "work", s: 0.3 },
    { run: () => scene.hold("keeper", "bucket_tipped"), s: 0 },
    ...drips,
    { run: () => scene.hold("keeper", "bucket"), s: 0.3 },
  ])
  await scene.perform("kallfors", [
    { arc: 1, run: () => sfx("ice", 0.3), s: 0.2 },
    { s: 0.4 },
    { arc: 1, run: () => sfx("ice", 0.4), s: 0.2 },
    { s: 0.4 },
    {
      arc: 5,
      pose: "stand",
      run: () => {
        sfx("snap", 0.6)
        scene.setFrost(null)
        scene.burst({
          at: { x: stuck.x, y: FLOOR_Y - 2 },
          colors: FROST,
          count: 18,
          floor: FLOOR_Y + 1,
          over: 12,
          size: 2,
          spread: 40,
          up: 40,
        })
      },
      s: 0.35,
    },
  ])
  scene.hold("keeper", null)
}

/** The keeper dips the ladle and throws. The water lands as this ends. */
export const throwLadle = async (scene: LadlesScene, force: number) => {
  scene.hold("keeper", "ladle")
  await scene.perform("keeper", [
    { flip: true, pose: "scoop", s: 0.22 },
    { pose: "reach", s: 0.14 },
    { pose: "work", run: () => ontoStones(scene, force), s: FLIGHT },
  ])
}
const FLIGHT = 0.3

/** The keeper throws in code by themselves, so that nobody has to know it. */
export const throwCode = async ({ scene, story }: Ctx, code: string) => {
  // On a phone the keeper is out of view while a line is up.
  story.closeLine()
  for (const sign of code) {
    const long = sign === "-"
    await throwLadle(scene, long ? 1 : 0.5)
    story.sound("schhh", long ? 1 : 0.4)
    scene.puff(long ? 2 : 1)
    await story.wait(long ? 500 : 120)
  }
  scene.hold("keeper", null)
  scene.setPose("keeper", "stand")
}

/** Just the water, from the ladle to the stones. */
export const ontoStones = (scene: LadlesScene, force: number) => {
  const keeper = scene.position("keeper")
  if (keeper)
    scene.pour(
      { x: keeper.x - 13, y: keeper.y - 16 },
      { x: STONES.x, y: STONES.y - 2 },
      FLIGHT,
      force > 1 ? 26 : force < 1 ? 7 : 14,
    )
}

export type Chore =
  | "fill"
  | "light"
  | "look"
  | "pull"
  | "ring"
  | "scrape"
  | "stoke"

/** What the keeper does once at the place of a task. */
const CHORES: Record<Chore, (scene: LadlesScene) => Promise<void>> = {
  fill: async (scene) => {
    scene.hold("keeper", "bucket")
    await scene.perform("keeper", [
      { flip: false, pose: "work", s: 0.25 },
      {
        pose: "scoop",
        run: () => {
          sfx("splash", 0.4)
          splash(scene, { x: SPOT.ladder.x + 10, y: SURFACE }, 0.3)
        },
        s: 0.45,
      },
      { pose: "work", s: 0.35 },
    ])
    scene.hold("keeper", null)
  },
  /** A match that takes at the third try. */
  light: async (scene) => {
    const strike = (count: number) => () => {
      sfx("scratch", 0.4)
      scene.burst({
        at: { x: FIRE.x + 13, y: FIRE.y + 6 },
        colors: SPARKS,
        count,
        floor: FLOOR_Y,
        size: 2,
        spread: 20,
        up: 42,
      })
    }
    await scene.perform("keeper", [
      { flip: true, pose: "crouch", s: 0.3 },
      ...[4, 5, 16].flatMap((count) => [
        { pose: "scoop" as const, run: strike(count), s: 0.18 },
        { pose: "crouch" as const, s: count > 3 ? 0.1 : 0.2 },
      ]),
    ])
  },
  look: (scene) =>
    scene.perform("keeper", [
      { pose: "crouch", s: 0.5 },
      { flip: true, s: 0.35 },
      { flip: false, s: 0.35 },
    ]),
  pull: (scene) =>
    scene.perform("keeper", [
      { pose: "reach", s: 0.32 },
      { pose: "work", s: 0.12 },
    ]),
  ring: (scene) =>
    scene.perform("keeper", [
      { flip: false, pose: "reach", s: 0.25 },
      { pose: "work", run: () => scene.ring(), s: 0.15 },
      { pose: "reach", s: 0.2 },
      { pose: "work", s: 0.15 },
    ]),
  /** From one end of the prints to the other, a push at a time. */
  scrape: async (scene) => {
    const start = scene.position("keeper")
    if (!start) return
    const { left, right } = scene.printed ?? {
      left: start.x - 4,
      right: start.x + 10,
    }
    const from = left - 16
    const pushes = Math.max(4, Math.ceil((right + 6 - left) / 7))
    const by = (right + 6 - left) / pushes
    await scene.walk("keeper", { x: from, y: FLOOR_Y }, "stand", false)
    scene.focus({ x: (left + right) / 2, y: 130 }, 4)
    scene.scrape(true)
    const push = (step: number): Play => [
      { pose: "crouch", s: 0.12 },
      {
        pose: "scoop",
        run: () => {
          sfx("scratch", 0.7)
          scene.burst({
            at: { x: from + step * by + 16, y: FLOOR_Y },
            colors: FROST,
            count: 16,
            floor: FLOOR_Y + 2,
            lean: 0.5,
            over: 7,
            size: 2,
            spread: 42,
            up: 52,
          })
        },
        s: 0.3,
        to: { x: from + (step + 1) * by },
      },
    ]
    await scene.perform("keeper", [
      { s: 0.1, to: { x: from } },
      ...Array.from({ length: pushes }, (_, step) => push(step)).flat(),
      { pose: "stand", s: 0.2 },
    ])
    scene.scrape(false)
    scene.focus(null)
  },
  stoke: (scene) =>
    scene.perform("keeper", [
      { flip: true, pose: "crouch", s: 0.2 },
      {
        pose: "scoop",
        run: () => {
          sfx("log", 0.6)
          scene.burst({
            at: { x: FIRE.x + 8, y: FIRE.y + 6 },
            colors: SPARKS,
            count: 12,
            floor: FLOOR_Y,
            spread: 22,
            up: 52,
          })
        },
        s: 0.4,
      },
      { pose: "crouch", s: 0.15 },
    ]),
}

export const chore = (scene: LadlesScene, what: Chore) => CHORES[what](scene)
