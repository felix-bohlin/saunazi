import { NEXT_THURSDAY } from "./chapters.ts"
import { daysOf } from "./days.ts"
import type { Shot } from "./film.ts"
import { FLOOR_Y } from "./layout.ts"
import type { Crossroad, Ending } from "./paths.ts"
import type { Elsewhere } from "./scene.ts"
import { ELSEWHERE, INSIDE, SPOT } from "./scenery.ts"
import { floor, stage, upper, type Ctx, type Setting } from "./stage.ts"

/** The scenes from the days after the night, in the order they happen. */
export const DAYS_AFTER = [
  "overTheIce",
  "silentKullberg",
  "named",
  "signed",
  "murderInInk",
  "boat",
  "salon",
  "train",
] as const

/** The scenes from later on the next Thursday, when the story is told. */
export const LAST_EVENING = [
  "emptyCrate",
  "blueLamp",
  "inOrder",
  "sameAsHim",
  "bunFromAgda",
  "bunFromPertti",
] as const

export type ShotId = (typeof DAYS_AFTER)[number] | (typeof LAST_EVENING)[number]

/**
 * Something that the night led to: a line on the end card, and its scene. What
 * the player has already seen happen has no scene.
 */
export type Outcome = { line: string; shot?: ShotId }

/** Which of these scenes to show, as time goes by rather than as on the card. */
export const program = (order: readonly ShotId[], outcomes: Outcome[]) =>
  order.filter((id) => outcomes.some(({ shot }) => shot === id))

/** A spot in a place away from the sauna, from the middle of it. */
const there = (x: number, y = FLOOR_Y) => ({ x: ELSEWHERE.x + x, y })

type Scenes = Record<ShotId, () => Shot>

export const scenesFor = (ctx: Ctx): Scenes => {
  const { scene, story } = ctx
  const clogs = story.flags.voice ? "swan" : "rack"

  /** A place away from the sauna, with nobody there yet. */
  const elsewhere = (place: Elsewhere, snow = false) => {
    stage(ctx, {})
    scene.goTo(place)
    scene.setSnow(snow)
  }
  const thursday = (setting: Setting) =>
    stage(ctx, { clock: "20:00", date: NEXT_THURSDAY, ...setting })
  const onDeck = (x: number) => scene.setBase({ x, y: ELSEWHERE.y })
  /** Kling writes at his desk, and `lines` is what he puts down. */
  const report = (lines: string[]): Shot => ({
    run: async ({ paper, wait }) => {
      await wait(1200)
      await paper(lines)
    },
    set: () => {
      elsewhere("office")
      scene.cast("kling", there(-6, FLOOR_Y - 6))
    },
    day: "after",
    slug: "Senare samma dag, hos polisen i Liljeholmen",
  })
  const bun = (who: "agda" | "pertti"): Shot => ({
    run: async ({ wait }) => {
      story.sound("steam")
      await wait(1500)
      scene.pull(INSIDE, { x: INSIDE.x, y: 34 }, 5)
      await wait(5600)
    },
    set: () => {
      thursday({ inside: true, people: { [who]: upper(1) } })
      scene.cast("keeper", upper(3), "sit", true)
      scene.put("held_bun", { x: SPOT.tommySeat.x, y: SPOT.tommySeat.y + 1 })
    },
    day: "week",
    slug: "Senare samma kväll, på laven",
  })

  return {
    blueLamp: () => ({
      run: async ({ wait, walk }) => {
        await wait(900)
        scene.flashBlue(SPOT.agdaCorner.x - 3, 137, 4600, 2)
        story.sound("click", 0.3)
        await wait(1400)
        scene.turn("left", "keeper")
        await wait(900)
        await walk("keeper", floor(290), "stand", true)
        await wait(1500)
      },
      set: () => {
        thursday({
          keeper: floor(326),
          people: { agda: floor(SPOT.agdaCorner.x - 13) },
        })
        story.dark("dusk")
        onDeck(309)
      },
      day: "week",
      slug: "Senare samma kväll, ute på däcket",
    }),
    boat: () => ({
      run: async ({ wait }) => {
        scene.depart(110, 16)
        await wait(2400)
        for (let blink = 0; blink < 2; blink++) {
          scene.flashBlue(ELSEWHERE.x + 52, 112, 500)
          await wait(1000)
        }
        await wait(2200)
      },
      set: () => {
        elsewhere("bay", true)
        scene.cast("elseMarie", there(-52, FLOOR_Y + 1), "sit", true)
        scene.cast("kallfors", there(-28, FLOOR_Y + 1), "sit", true)
        scene.dress("kallfors", "blanket")
        scene.board(
          "boat",
          ELSEWHERE.x - 40,
          FLOOR_Y + 9,
          "elseMarie",
          "kallfors",
        )
      },
      day: "after",
      slug: "Samma kväll, ute på fjärden",
    }),
    bunFromAgda: () => bun("agda"),
    bunFromPertti: () => bun("pertti"),
    emptyCrate: () => ({
      run: async ({ wait, walk }) => {
        await walk("keeper", floor(SPOT.agdaCrate.x - 17), "work")
        for (const _ of [1, 2, 3]) {
          story.sound("scratch", 0.5)
          await wait(600)
        }
        scene.setPose("keeper", "stand")
        await wait(1700)
      },
      set: () => {
        thursday({ keeper: floor(214) })
        scene.setSnow(true)
        onDeck(SPOT.agdaCrate.x - 10)
      },
      day: "week",
      slug: "Senare samma kväll, vid Agdas låda",
    }),
    inOrder: () => ({
      run: async ({ say, wait }) => {
        await wait(700)
        story.sound("scratch", 0.5)
        await wait(1200)
        await say("kallfors", "Allt är i sin ordning.")
      },
      set: () => {
        thursday({ keeper: SPOT.bucket, people: { kallfors: SPOT.ledger } })
        scene.setPose("kallfors", "work")
        scene.hold("kallfors", "book")
        onDeck(309)
      },
      day: "week",
      slug: "Senare samma kväll, vid loggboken",
    }),
    murderInInk: () => report(["Olycka.", "Olycka.", "Mord."]),
    named: () => report(["Badmästare:", "{name}", "En krona."]),
    overTheIce: () => ({
      run: async ({ wait, walk }) => {
        void walk("elseMarie", there(112))
        await walk("agda", there(92))
        await wait(900)
      },
      set: () => {
        elsewhere("ice", true)
        scene.cast("agda", there(-66))
        scene.cast("elseMarie", there(-46))
        scene.hold("elseMarie", "lantern")
      },
      day: "after",
      slug: "Samma morgon, ute på isen",
    }),
    salon: () => ({
      run: async ({ say, wait }) => {
        await wait(1500)
        await say("kallfors", "Da.")
        await wait(500)
        await say("kallfors", "Da, da.")
        await wait(900)
      },
      set: () => {
        elsewhere("salon")
        scene.cast("kallfors", there(0, FLOOR_Y - 9), "sit")
        scene.dress("kallfors", "coat")
      },
      day: "after",
      slug: "Samma kväll, på Östermalm",
    }),
    sameAsHim: () => ({
      run: async ({ say, wait }) => {
        await wait(700)
        story.sound("scratch", 0.5)
        await wait(1200)
        await say("keeper", "Allt är i sin ordning.")
      },
      set: () => {
        thursday({ keeper: SPOT.ledger })
        scene.setPose("keeper", "work")
        scene.hold("keeper", "book")
        onDeck(309)
      },
      day: "week",
      slug: "Senare samma kväll, vid loggboken",
    }),
    signed: () => report(["En olycka.", "Intygas:", "{name}"]),
    silentKullberg: () => ({
      run: async ({ say, wait, walk }) => {
        await walk("kullberg", floor(344))
        await wait(500)
        scene.turn("left", "kullberg")
        await wait(600)
        await say("kullberg", "…")
        scene.turn("right", "kullberg")
        await wait(300)
        await walk("kullberg", SPOT.gangway)
        await wait(700)
      },
      set: () => {
        stage(ctx, {
          clock: "07:00",
          clogs,
          keeper: floor(262),
          people: { kullberg: floor(290) },
        })
        scene.setSnow(true)
        onDeck(309)
      },
      day: "after",
      slug: "Samma morgon, vid landgången",
    }),
    train: () => ({
      run: async ({ paper, wait }) => {
        await wait(1300)
        story.sound("whistle")
        await wait(900)
        scene.depart(-420, 62)
        await wait(5200)
        await paper(["Kallfors, Sten", "Mord"])
      },
      set: () => {
        elsewhere("station", true)
        // By a window, so that he can be seen all the way out.
        scene.cast("kallfors", there(28, FLOOR_Y - 20), "sit", true)
        scene.dress("kallfors", "coat")
        scene.board("train", ELSEWHERE.x + 11, FLOOR_Y + 3, "kallfors")
      },
      day: "monday",
      slug: "Tre dagar senare, på Centralen",
    }),
  } satisfies Record<ShotId, () => Shot>
}

const shotsOf = (ctx: Ctx, order: readonly ShotId[], outcomes: Outcome[]) => {
  const all = scenesFor(ctx)
  return program(order, outcomes).map((id) => all[id]())
}

/** The days that this ending goes through. */
const daysIn = (ctx: Ctx, outcomes: Outcome[]) =>
  daysOf(shotsOf(ctx, DAYS_AFTER, outcomes).map(({ day }) => day))

/** Shows the days after the night, and then says that a week has passed. */
export const aWeekPasses = async (ctx: Ctx, outcomes: Outcome[]) => {
  const { story } = ctx
  const days = daysIn(ctx, outcomes)
  await story.film(shotsOf(ctx, DAYS_AFTER, outcomes), days)
  story.dark("black")
  await story.title(
    ["Torsdagen den 2 december 1943", "En vecka efter mordet", "16:00"],
    "Tryck för att fortsätta",
    "chapter",
    days,
  )
  stage(ctx, {
    clock: "16:00",
    date: NEXT_THURSDAY,
    fire: false,
    keeper: SPOT.woodshed,
  })
}

/** Shows how the last evening ends, and then tells it all on the end card. */
export const finish = async (
  ctx: Ctx,
  result: Ending,
  outcomes: Outcome[],
): Promise<Crossroad> => {
  await ctx.story.film(
    shotsOf(ctx, LAST_EVENING, outcomes),
    daysIn(ctx, outcomes),
  )
  return ctx.story.end(
    result,
    outcomes.map(({ line }) => line),
  )
}
