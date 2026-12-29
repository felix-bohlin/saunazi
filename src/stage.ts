import { CARDS, NEXT_THURSDAY } from "./chapters.ts"
import { FLOOR_Y } from "./layout.ts"
import { accused, ending, type Flags } from "./paths.ts"
import { knownAt } from "./places.ts"
import type { Cast, Clogs, Held, LadlesScene, Point, Pose } from "./scene.ts"
import { BENCH, INSIDE, SPOT } from "./scenery.ts"
import type { Dark, Story } from "./story.ts"

/** What the night is told with: the page, or a stand-in where there is none. */
export type Telling = Pick<
  Story,
  | "answer"
  | "askName"
  | "bubble"
  | "caption"
  | "chapterCard"
  | "choose"
  | "clock"
  | "closeLine"
  | "closeup"
  | "cutIn"
  | "dark"
  | "date"
  | "end"
  | "film"
  | "flags"
  | "freeLook"
  | "gain"
  | "happened"
  | "has"
  | "hear"
  | "heat"
  | "learn"
  | "listen"
  | "mark"
  | "mode"
  | "music"
  | "name"
  | "narrate"
  | "nudge"
  | "observe"
  | "orTap"
  | "outburst"
  | "places"
  | "pick"
  | "radio"
  | "refute"
  | "relive"
  | "save"
  | "say"
  | "siren"
  | "sound"
  | "stillness"
  | "suspect"
  | "takeSides"
  | "task"
  | "thought"
  | "throwWater"
  | "ticking"
  | "title"
  | "unveil"
  | "veil"
  | "wait"
  | "walk"
  | "weigh"
  | "where"
  | "wherever"
  | "who"
>

export type Ctx = { scene: LadlesScene; story: Telling }

type Place = Point & { flip?: boolean; hold?: Held; pose?: Pose }

/**
 * The set as a chapter or beat opens. Whoever is not in `people` is taken off
 * it, and what is not mentioned is as it is for most of the night.
 */
export type Setting = {
  clock?: string
  /** Where Kallfors has his clogs. */
  clogs?: Clogs
  dark?: Dark
  date?: string
  /** Whether Tommy is in the water, as he is from 22:05 until the police come. */
  drowned?: boolean
  fire?: boolean
  glasses?: boolean
  ice?: Parameters<LadlesScene["setIce"]>[0]
  /** Whether the view rests inside the sauna. It follows the keeper if not. */
  inside?: boolean
  keeper?: Place
  /**
   * Whether it goes straight on from the beat before. Those who are on the set
   * already then walk to where they should be, while the story begins.
   */
  onward?: boolean
  /** The lamp on the deck, which needs the power to be on too. */
  lamp?: boolean
  people?: Partial<Record<Cast, Place>>
  power?: boolean
  /** The frozen prints of two who went to the ladder, and one who came back. */
  prints?: boolean
}

const CAST: Cast[] = [
  "agda",
  "tommy",
  "kallfors",
  "elseMarie",
  "kullberg",
  "kling",
  "pertti",
  "vivi",
]

export const lower = (index: number) => BENCH.lower[index] ?? BENCH.lower[0]!
export const upper = (index: number) => BENCH.upper[index] ?? BENCH.upper[0]!
export const floor = (x: number) => ({ x, y: FLOOR_Y })

/** What comes after sounds lighter only with someone to share it with. */
export const after = (flags: Flags) => {
  const result = ending(flags)
  return result === "all" || result === "three" ? "dawn" : "ice"
}

/** Puts the set in order, and lets the view glide to it. */
export const arrange = (
  { scene, story }: Ctx,
  {
    clock,
    clogs = "worn",
    dark = "none",
    date,
    drowned = false,
    fire = true,
    glasses = false,
    ice = "broken",
    inside = false,
    keeper = SPOT.bucket,
    lamp = true,
    onward = false,
    people = {},
    power = true,
    prints = false,
  }: Setting,
) => {
  if (date) story.date(date)
  if (clock) story.clock(clock)
  for (const id of CAST) if (!people[id]) scene.remove(id)
  const enter = (id: Cast, at: Place, pose: Pose) => {
    const was = onward ? scene.whereIs(id) : null
    const moves = was && Math.hypot(was.x - at.x, was.y - at.y) > 2
    scene.cast(id, moves ? was : at, pose, moves ? was.flip : at.flip)
    if (at.hold) scene.hold(id, at.hold)
    if (moves) void story.walk(id, at, pose, at.flip)
  }
  for (const [id, at] of Object.entries(people) as [Cast, Place][])
    enter(id, at, at.pose ?? (at.y < FLOOR_Y - 1 ? "sit" : "stand"))
  // The keeper goes last, and stands where there is room.
  enter("keeper", keeper, "stand")
  scene.setClogs(clogs)
  scene.setDoor(false)
  scene.clearThings()
  scene.setBase(inside ? INSIDE : null)
  scene.lightFire(fire)
  scene.setSwitch(power)
  scene.setDeckLamp(power && lamp)
  scene.setBlueLamp(false)
  scene.setCityLights(true)
  scene.setIce(ice)
  scene.showGlasses(glasses)
  scene.showDrowned(drowned)
  scene.clearPrints()
  if (prints) {
    // The ladder is to the left. Nobody has stepped in anyone else's prints.
    const old = { age: 40, stride: 12 }
    scene.addPrints(286, 250, old)
    scene.addPrints(280, 256, { ...old, clog: true, near: true })
    scene.addPrints(252, 288, { ...old, clog: true })
  }
  scene.setHotspot(null)
  scene.widen()
  scene.showTowel(null)
  scene.setHatch(false)
  scene.setFrost(null)
  scene.setShade(null)
  scene.swanTo(null)
  story.dark(dark)
  story.heat(null)
  story.music(date === NEXT_THURSDAY ? after(story.flags) : "night")
}

/** Someone comes over the deck from the changing room, and in by the door. */
export const comeIn = (
  { scene, story }: Ctx,
  who: Cast,
  to: Point,
  hold?: Held,
) => {
  scene.cast(who, SPOT.hutDoor, "stand", true)
  if (hold) scene.hold(who, hold)
  return story.walk(who, to, "stand", true)
}

/** Someone leaves the sauna. The story goes on once they are out the door. */
export const goOut = async ({ scene, story }: Ctx, who: Cast) => {
  await story.walk(who, floor(SPOT.saunaDoor.x + 20))
  const gone = async () => {
    await story.walk(who, SPOT.hutDoor)
    // Unless a new set has put them somewhere else in the meantime.
    if (scene.position(who)?.x === SPOT.hutDoor.x) scene.remove(who)
  }
  void gone()
}

/** Cuts to a new set. */
export const stage = (ctx: Ctx, setting: Setting) => {
  arrange(ctx, setting)
  ctx.scene.snapCamera()
}

/** Opens a chapter with its card, in the sauna if nothing else is said. */
export const openChapter = async (
  ctx: Ctx,
  chapter: keyof typeof CARDS,
  setting: Setting,
) => {
  const { story } = ctx
  const { date, name, time, title } = CARDS[chapter]
  story.mode("play")
  story.date(date)
  story.clock(time)
  story.dark("black")
  await story.chapterCard(name, title, time)
  stage(ctx, { drowned: true, inside: true, ...setting })
  story.observe = {}
  story.places(knownAt(chapter, accused(story.flags)))
}

/** The sauna on any other Thursday, to rest the eyes on at the start. */
export const backdrop = (ctx: Ctx) => {
  ctx.story.mode("intro")
  stage(ctx, {
    ice: "hole",
    inside: true,
    keeper: SPOT.stove,
    people: {
      agda: upper(4),
      tommy: upper(2),
      kullberg: lower(3),
      pertti: upper(0),
      vivi: lower(1),
    },
  })
  ctx.scene.swanTo(INSIDE.x + 20)
}
