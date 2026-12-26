import { NEXT_THURSDAY, THURSDAY } from "./chapters.ts"
import type { Reel, Shot } from "./film.ts"
import { FLOOR_Y } from "./layout.ts"
import {
  standing,
  suspected,
  type Crossroad,
  type Ending,
  type Flags,
  type SUSPECTS,
} from "./paths.ts"
import type { Elsewhere } from "./scene.ts"
import { ELSEWHERE, INSIDE, SPOT } from "./scenery.ts"
import { floor, lower, stage, upper, type Ctx, type Setting } from "./stage.ts"

type Suspect = (typeof SUSPECTS)[number]

/** Every scene that can come before the end card, in the order of the story. */
const ORDER = [
  "alone",
  "suspicion",
  "told",
  "oneVoiceShort",
  "overTheIce",
  "swam",
  "silentKullberg",
  "named",
  "signed",
  "murderInInk",
  "boat",
  "salon",
  "train",
  "inOrder",
  "knitting",
  "emptyCrate",
  "scarfOnDoor",
  "blueLamp",
  "emptyBench",
  "saidNo",
  "thirdLadle",
  "sameAsHim",
  "bunFromAgda",
  "bunFromPertti",
] as const

export type ShotId = (typeof ORDER)[number]

/** Something that the night led to: a line on the end card, and its scene. */
export type Outcome = { line: string; shot: ShotId }

/** The scenes for what happened, as the story had it rather than the card. */
export const program = (outcomes: Outcome[], flags: Flags): ShotId[] => {
  const shown = new Set<ShotId>(outcomes.map(({ shot }) => shot))
  if (suspected(flags)) shown.add("suspicion")
  return ORDER.filter((id) => shown.has(id))
}

/** A spot in a place away from the sauna, from the middle of it. */
const there = (x: number, y = FLOOR_Y) => ({ x: ELSEWHERE.x + x, y })

/** What they were really up to in the dark, whom the keeper suspected. */
const TRUTH: Record<
  Suspect,
  (ctx: Ctx) => {
    run: (reel: Reel) => Promise<void>
    set: () => void
    slug?: string
  }
> = {
  agda: ({ scene, story }) => ({
    run: async ({ wait }) => {
      await wait(900)
      for (const ms of [500, 500]) {
        scene.flashBlue(SPOT.agdaCorner.x - 3, 137, ms, 1.6)
        story.sound("click", 0.3)
        await wait(ms * 2)
      }
      await wait(900)
    },
    set: () => scene.setBase({ x: 309, y: ELSEWHERE.y }),
  }),
  kallfors: ({ scene, story }) => ({
    run: async ({ wait }) => {
      await wait(1300)
      scene.setShade("folded")
      await wait(1700)
      story.sound("click", 0.3)
      await wait(700)
      scene.setShade("turned")
      await wait(1300)
    },
    set: () => {
      scene.setBase({ x: SPOT.ladder.x + 6, y: 134 })
      story.dark("blackout")
      scene.setShade("open")
    },
  }),
  kullberg: ({ scene, story }) => ({
    run: async ({ say, wait }) => {
      story.sound("creak", 0.6)
      await wait(900)
      scene.hold("kullberg", "paper")
      story.sound("scratch", 0.5)
      await wait(900)
      await say("kullberg", "?")
    },
    set: () => {
      scene.cast("kullberg", SPOT.locker7, "work")
      scene.setBase({ x: SPOT.locker7.x, y: ELSEWHERE.y })
    },
  }),
  pertti: ({ scene, story }) => ({
    run: async ({ say, wait }) => {
      await wait(500)
      for (const count of ["1", "2", "3"]) {
        story.sound(count === "3" ? "steam" : "schhh", 0.6)
        await say("pertti", count)
      }
    },
    set: () => {
      scene.cast("pertti", SPOT.bucket, "stand", true)
      scene.hold("pertti", "ladle")
      scene.cast("vivi", upper(2))
      scene.setPose("vivi", "sit")
      scene.setBase(INSIDE)
    },
  }),
  vivi: ({ scene, story }) => ({
    run: async ({ say, wait }) => {
      await wait(900)
      story.sound("scratch", 0.5)
      await say("vivi", "?")
      scene.turn("left", "vivi")
      await say("vivi", "!")
    },
    set: () => {
      story.dark("none")
      scene.cast("vivi", SPOT.locker7)
      scene.hold("vivi", "paper")
      scene.setBase({ x: SPOT.locker7.x, y: ELSEWHERE.y })
    },
    // In the dark she was in the sauna. The poems came on other Thursdays.
    slug: "En tidigare torsdag, vid skåpen",
  }),
}

type Scenes = Record<ShotId, () => Shot>

export const scenesFor = (ctx: Ctx): Scenes => {
  const { scene, story } = ctx
  const { flags } = story
  const stands = standing(flags)
  const clogs = flags.voice ? "swan" : "rack"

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
  const report = (slug: string, lines: string[]): Shot => ({
    run: async ({ paper, wait }) => {
      await wait(1200)
      await paper(lines)
    },
    set: () => {
      elsewhere("office")
      scene.cast("kling", there(-6, FLOOR_Y - 6))
    },
    slug,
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
    slug: "Torsdag igen",
  })

  return {
    alone: () => ({
      past: true,
      run: async ({ say, wait, walk }) => {
        await wait(900)
        story.sound("splash", 0.6)
        await wait(500)
        await story.caption(
          "”{NAME}!”",
          { x: SPOT.ladder.x + 8, y: 132 },
          1500,
          "shout",
        )
        await walk("keeper", floor(SPOT.switch.x + 8))
        await wait(700)
        await say("keeper", "…")
        await walk("keeper", SPOT.woodshed, "stand", true)
        story.sound("creak", 0.6)
        await wait(1300)
      },
      set: () => {
        stage(ctx, {
          clock: "21:40",
          date: THURSDAY,
          keeper: SPOT.switch,
          power: false,
        })
        scene.setCityLights(false)
        story.dark("dusk")
        onDeck(SPOT.ladder.x - 8)
      },
      slug: "Torsdag, tjugo i tio",
    }),
    blueLamp: () => ({
      run: async ({ wait, walk }) => {
        await wait(900)
        scene.flashBlue(SPOT.agdaCorner.x - 3, 137, 4600, 1.6)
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
      slug: "En torsdag i december",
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
      slug: "Fredag kväll, ute på fjärden",
    }),
    bunFromAgda: () => bun("agda"),
    bunFromPertti: () => bun("pertti"),
    emptyBench: () => ({
      run: async ({ wait }) => {
        await wait(1500)
        scene.vanish("vivi")
        await wait(900)
        scene.vanish("pertti")
        await wait(2400)
      },
      set: () =>
        thursday({
          inside: true,
          people: { pertti: upper(1), vivi: upper(3) },
        }),
      slug: "Torsdag kväll, och varmt i bastun",
    }),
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
      slug: "Torsdag, vid Agdas låda",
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
      slug: "Torsdag, vid loggboken",
    }),
    knitting: () => ({
      run: async ({ wait, walk }) => {
        await walk("keeper", floor(SPOT.agdaCrate.x - 24))
        await wait(1100)
        scene.turn("right", "agda")
        await wait(1100)
        scene.turn("left", "keeper")
        await wait(1500)
      },
      set: () => {
        thursday({
          keeper: floor(206),
          people: { agda: { ...SPOT.agdaCrate, flip: true, hold: "knitting" } },
        })
        scene.setSnow(true)
        onDeck(SPOT.agdaCrate.x - 10)
      },
      slug: "Torsdag, vid Agdas låda",
    }),
    murderInInk: () =>
      report("Fredag, hos Söderpolisen", ["Olycka.", "Olycka.", "Mord."]),
    named: () =>
      report("Fredag, hos Söderpolisen", [
        "Badmästare:",
        "{name}",
        "En krona.",
      ]),
    oneVoiceShort: () => ({
      past: true,
      run: async ({ say, wait }) => {
        await wait(500)
        await say("keeper", "Får jag kasta på?")
        for (const who of ["pertti", "vivi", "kullberg", "agda"] as const)
          if (stands[who]) {
            scene.turn("left", who)
            await say(who, "Kasta på.")
          } else scene.setPose(who, who === "pertti" ? "sit" : "down")
        await wait(900)
        await say("keeper", "…")
      },
      set: () => {
        stage(ctx, {
          clock: "06:00",
          clogs,
          inside: true,
          people: {
            agda: upper(0),
            kallfors: lower(4),
            kullberg: lower(0),
            pertti: upper(2),
            vivi: upper(4),
          },
        })
        scene.hold("keeper", "ladle")
      },
      slug: "Fredag, klockan sex",
    }),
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
      slug: "Fredag morgon, ute på isen",
    }),
    saidNo: () => ({
      run: async ({ say, wait, walk }) => {
        await say("kallfors", "Badmästarn, får jag kasta på?")
        await wait(500)
        await say("keeper", "Nej.")
        await wait(1100)
        await say("kallfors", "…")
        await walk("kallfors", SPOT.saunaDoor)
      },
      set: () =>
        thursday({
          inside: true,
          people: { kallfors: { ...floor(SPOT.bucket.x + 26), flip: true } },
        }),
      slug: "Torsdag kväll, vid hinken",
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
      slug: "Sent på natten, Östermalm",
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
      slug: "Torsdag, vid loggboken",
    }),
    scarfOnDoor: () => ({
      run: async ({ wait, walk }) => {
        await walk("agda", floor(SPOT.saunaDoor.x + 24), "work", true)
        await wait(500)
        scene.hold("agda", null)
        scene.put("held_scarf", {
          x: SPOT.saunaDoor.x + 12,
          y: SPOT.deck.y - 14,
        })
        await wait(1100)
        await walk("agda", floor(290))
        await wait(1100)
      },
      set: () => {
        thursday({
          people: { agda: { ...floor(250), flip: true, hold: "scarf" } },
        })
        scene.setSnow(true)
        onDeck(SPOT.saunaDoor.x + 20)
      },
      slug: "Torsdag, vid bastudörren",
    }),
    signed: () =>
      report("Fredag, hos Söderpolisen", ["En olycka.", "Intygas:", "{name}"]),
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
      slug: "Fredag morgon, vid landgången",
    }),
    suspicion: () => {
      const who = suspected(flags) ?? "kallfors"
      const truth = TRUTH[who](ctx)
      return {
        past: true,
        run: async (reel) => {
          await reel.wait(700)
          await reel.say("keeper", "…")
          scene.closeUp = who
          await reel.wait(2200)
          await reel.cut(() => {
            scene.closeUp = null
            stage(ctx, {
              clock: "21:38",
              date: THURSDAY,
              ice: "hole",
              keeper: SPOT.woodshed,
              people:
                who === "agda" ? { agda: floor(SPOT.agdaCorner.x - 11) } : {},
              power: false,
            })
            scene.setCityLights(false)
            story.dark("dusk")
            truth.set()
            scene.snapCamera()
          }, truth.slug ?? "Lite tidigare, i mörkret")
          await truth.run(reel)
        },
        set: () =>
          stage(ctx, {
            clock: "23:00",
            date: THURSDAY,
            inside: true,
            people: {
              agda: upper(0),
              kallfors: lower(4),
              kullberg: lower(1),
              pertti: { ...upper(1), flip: true },
              vivi: upper(3),
            },
          }),
        slug: "Torsdag, klockan elva",
      }
    },
    swam: () => ({
      run: async ({ wait }) => {
        scene.glide("agda", 96, 24)
        await wait(5400)
        for (let blink = 0; blink < 2; blink++) {
          scene.flashBlue(ELSEWHERE.x + 52, 112, 600)
          await wait(1200)
        }
        await wait(1200)
      },
      set: () => {
        elsewhere("bay")
        scene.cast("agda", there(-50, FLOOR_Y + 8), "swim")
      },
      slug: "Fredag morgon, ute på fjärden",
    }),
    thirdLadle: () => ({
      run: async ({ wait, walk }) => {
        for (const throws of [1, 2, 3]) {
          story.sound(throws === 3 ? "megaSteam" : "steam")
          story.heat(throws + 1)
          await wait(1100)
        }
        await walk("kallfors", SPOT.saunaDoor)
        await wait(900)
      },
      set: () => {
        thursday({ inside: true, people: { kallfors: lower(3) } })
        scene.hold("keeper", "ladle")
        scene.turn("left", "keeper")
      },
      slug: "Torsdag kväll, tre skopor",
    }),
    told: () => ({
      past: true,
      run: async ({ say, wait, walk }) => {
        await say("keeper", "Det är hon som är Eisvogel.")
        await wait(700)
        scene.turn("left", "vivi", "pertti")
        await wait(800)
        void walk("pertti", floor(SPOT.saunaDoor.x - 40))
        await walk("vivi", floor(SPOT.saunaDoor.x - 20))
        story.sound("click", 0.4)
        scene.setDoor(false)
        await wait(900)
      },
      set: () => {
        stage(ctx, {
          clock: "03:30",
          keeper: floor(SPOT.ladder.x + 6),
          people: {
            agda: floor(SPOT.ladder.x - 12),
            kallfors: { ...floor(SPOT.ladder.x + 26), flip: true },
            pertti: floor(SPOT.saunaDoor.x - 10),
            vivi: floor(SPOT.saunaDoor.x + 5),
          },
        })
        scene.setDoor(true)
        onDeck(SPOT.ladder.x - 22)
      },
      slug: "Klockan tre, vid stegen",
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
      slug: "Måndag kväll, Centralen",
    }),
  } satisfies Record<ShotId, () => Shot>
}

/** Shows what the night led to, and then tells it on the end card. */
export const finish = async (
  ctx: Ctx,
  result: Ending,
  outcomes: Outcome[],
): Promise<Crossroad> => {
  const { story } = ctx
  const all = scenesFor(ctx)
  await story.film(program(outcomes, story.flags).map((id) => all[id]()))
  return story.end(
    result,
    outcomes.map(({ line }) => line),
  )
}
