import type { Cue } from "./acting.ts"
import { FLOOR_Y } from "./layout.ts"
import { SPOT, type Cast, type LadlesScene, type Pose } from "./scene.ts"
import { FIRE, STONES } from "./scenery.ts"
import { sfx } from "./sound.ts"
import { FROST, SPARKS, WATER } from "./spray.ts"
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

/** The swan strikes, and Kallfors goes down on his own wet towel. */
export const slip = async (scene: LadlesScene, to: Point) => {
  await scene.perform("kallfors", [
    { flip: false, pose: "stand", s: 0.1 },
    {
      arc: 7,
      pose: "hit",
      run: () => {
        scene.lungeAt(to.x)
        sfx("snap")
      },
      s: 0.35,
    },
    { run: () => sfx("whoosh", 0.5), pose: "slip", s: 0.12 },
    { arc: 11, s: 0.42, to },
    {
      pose: "sit",
      run: () => {
        sfx("thud")
        scene.shake(0.3)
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
      s: 0.5,
    },
  ])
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
export const give = async (scene: LadlesScene, from: Cast, what: "bun") => {
  const giver = scene.position(from)
  const keeper = scene.position("keeper")
  scene.hold(from, null)
  if (!giver || !keeper) return
  const way = Math.sign(keeper.x - giver.x) || 1
  await scene.toss(
    [`held_${what}`],
    { x: giver.x + way * 9, y: giver.y - 13 },
    { x: keeper.x, y: keeper.y - 11 },
    { arc: 5, s: 0.45 },
  )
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
  "fill" | "light" | "look" | "pull" | "ring" | "scrape" | "stoke"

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
