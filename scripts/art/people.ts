import { Canvas, type Frame } from "./canvas.ts"
import { mix, P, SKIN } from "./palette.ts"

export const PERSON_W = 28
export const PERSON_H = 34

export const POSES = [
  "bow",
  "braced",
  "caught",
  "climb0",
  "climb1",
  "cower",
  "crouch",
  "doze",
  "doze1",
  "drink",
  "elbow0",
  "elbow1",
  "flee0",
  "flee1",
  "fog",
  "hide",
  "hide0",
  "hide1",
  "hit",
  "idle",
  "idle1",
  "lean",
  "leap",
  "push0",
  "push1",
  "reach",
  "rest",
  "robbed",
  "scoop",
  "sit",
  "sit1",
  "sleep",
  "sleep1",
  "slip",
  "snap",
  "stand",
  "stand1",
  "startle",
  "stir",
  "stir1",
  "strain",
  "swim",
  "swim1",
  "tuck",
  "walk0",
  "walk1",
  "walk2",
  "windup0",
  "windup1",
  "wipe",
  "wipe1",
  "work",
  "write",
  "write1",
] as const

export type Pose = (typeof POSES)[number]

const TOMTE_RED = "#c8323a"
const TOMTE_SHADE = "#8e1f27"
const FUR = "#f2efe8"

type Pair = readonly [string, string]

type Hat =
  | "beanie"
  | "boss"
  | "candles"
  | "cap"
  | "felt"
  | "fur"
  | "helmet"
  | "jumpHelmet"
  | "parted"
  | "quiff"
  | "sailor"
  | "slick"
  | "swimCap"
  | "tinsel"
  | "tomte"
  | "tufts"
  | "turban"

type Top =
  | "camo"
  | "coat"
  | "none"
  | "robe"
  | "sack"
  | "stripes"
  | "swimsuit"
  /** A bath towel, wrapped under the arms and down over the hips. */
  | "towel"
  | "tank"
  | "vest"

type Extra =
  | "beard"
  | "bigBeard"
  | "blueLips"
  | "brows"
  | "handlebar"
  | "lipstick"
  | "monocle"
  | "pod"
  | "redNose"
  | "roundGlasses"
  | "scar"
  | "scarf"
  | "shades"
  | "stubble"
  | "tears"
  | "walrus"
  | "whiteBeard"

export type Look = {
  /** The linen, and its folds. It goes over whatever is worn. */
  apron?: Pair
  /** Has left the towel behind. */
  bare?: boolean
  belly?: number
  extras: Extra[]
  feet: "bare" | "boots" | "clogs" | "one clog" | "socks"
  /** What they do when they have sat still for a while, or stood up. */
  habit?: Habit
  habitUp?: Habit
  hair?: string
  hat: Hat
  hatColors: Pair
  hips?: number
  hold?: "candle" | "sack"
  medals?: boolean
  /** What shows of the hands, if they are not just skin. */
  palms?: string
  /** Something around the shoulders. */
  shawl?: Pair
  skin: Pair
  tall: number
  tattoo?: boolean
  tell?: Tell
  top: Top
  topColors?: Pair
  towel: Pair
  towelStripe?: string
  trim?: string
  /** Has a folded paper in the towel, which shows once it slips. */
  paper?: boolean
  watch?: string
  width: number
}

const FELD: Pair = [P.feld, P.feldDark]

const BASE = {
  agda: {
    extras: ["brows", "scarf"],
    feet: "bare",
    habit: "rub",
    habitUp: "rub",
    hair: "#d9d3c6",
    hat: "fur",
    hatColors: ["#9a8672", "#6a5a4a"],
    hips: 2,
    // Burnt by a rope.
    palms: "#d8584a",
    skin: SKIN.pale,
    tall: -3,
    tell: "cross",
    top: "swimsuit",
    topColors: ["#35508c", "#22345f"],
    towel: ["#35508c", "#22345f"],
    trim: "#c8463a",
    width: 7,
  },
  tommy: {
    extras: ["roundGlasses"],
    feet: "bare",
    hair: "#7a5434",
    hat: "parted",
    hatColors: ["#7a5434", "#53361f"],
    skin: SKIN.pale,
    tall: 0,
    top: "none",
    towel: [P.white, P.whiteShade],
    towelStripe: "#c8a040",
    width: 5,
  },
  birgitta: {
    extras: ["lipstick"],
    feet: "bare",
    hat: "swimCap",
    hatColors: ["#f07fb0", "#fff2a8"],
    hips: 2,
    skin: SKIN.pale,
    tall: -3,
    top: "swimsuit",
    topColors: ["#1f9c98", "#14686c"],
    towel: ["#1f9c98", "#14686c"],
    width: 6,
  },
  boss: {
    belly: 2,
    extras: ["handlebar", "monocle", "brows"],
    feet: "boots",
    hat: "boss",
    hatColors: FELD,
    medals: true,
    skin: SKIN.rosy,
    tall: 1,
    top: "coat",
    topColors: FELD,
    towel: [P.white, P.whiteShade],
    width: 8,
  },
  hipster: {
    extras: ["bigBeard", "roundGlasses"],
    feet: "bare",
    hair: "#5a3520",
    hat: "beanie",
    hatColors: ["#e8a52e", "#a86a1a"],
    skin: SKIN.fair,
    tall: 2,
    tattoo: true,
    top: "none",
    towel: ["#5a7f9c", "#3d5a74"],
    towelStripe: "#e8dcc0",
    width: 5,
  },
  host: {
    extras: ["beard"],
    feet: "bare",
    hair: "#6b4426",
    hat: "felt",
    hatColors: ["#efe4ca", "#bfae8a"],
    skin: SKIN.medium,
    tall: 1,
    top: "none",
    towel: [P.red, P.redDark],
    towelStripe: P.white,
    width: 7,
  },
  kallfors: {
    extras: ["brows", "scar"],
    feet: "clogs",
    habit: "count",
    habitUp: "count",
    hair: "#2a2a30",
    hat: "slick",
    hatColors: ["#34343e", "#1f1f27"],
    skin: SKIN.fair,
    tall: 2,
    tell: "hair",
    top: "none",
    towel: [P.birch, P.whiteShade],
    towelStripe: P.navy,
    width: 7,
  },
  elseMarie: {
    extras: [],
    feet: "boots",
    habit: "blow",
    habitUp: "blow",
    hair: "#c89a4a",
    hat: "beanie",
    hatColors: ["#d8a234", "#a87a20"],
    skin: SKIN.fair,
    tall: -1,
    tell: "collar",
    top: "coat",
    topColors: ["#5b7a52", "#3f573a"],
    towel: ["#3a3c44", "#2a2c32"],
    trim: "#d8d0b8",
    width: 6,
  },
  keeper: {
    apron: ["#ece2c8", "#b9a67e"],
    extras: [],
    feet: "boots",
    habitUp: "apron",
    hair: "#4a3322",
    hat: "cap",
    hatColors: ["#6a6a76", "#43434d"],
    skin: SKIN.medium,
    tall: 0,
    top: "coat",
    topColors: ["#80654c", "#574434"],
    towel: [P.steel, P.steelDark],
    trim: "#4f7f9a",
    width: 6,
  },
  kullberg: {
    belly: 3,
    extras: ["brows"],
    feet: "bare",
    habit: "fan",
    habitUp: "hug",
    hair: "#8a5a3a",
    hat: "tufts",
    hatColors: ["#8a5a3a", "#5f3c26"],
    paper: true,
    skin: ["#f0a088", "#cf7a62"],
    tall: 0,
    tell: "clutch",
    top: "none",
    towel: [P.white, P.whiteShade],
    towelStripe: P.brass,
    width: 8,
  },
  lucia: {
    extras: [],
    feet: "bare",
    hair: "#f2d27a",
    hat: "candles",
    hatColors: [P.wreath, "#d8433a"],
    hold: "candle",
    skin: SKIN.fair,
    tall: 0,
    top: "robe",
    topColors: [P.white, P.whiteShade],
    towel: [P.red, P.redDark],
    width: 6,
  },
  kling: {
    belly: 1,
    extras: ["walrus", "redNose"],
    feet: "boots",
    habitUp: "nose",
    hair: "#6b4426",
    hat: "cap",
    hatColors: ["#34497c", "#1e2c4c"],
    skin: SKIN.rosy,
    tall: 1,
    top: "coat",
    topColors: ["#34497c", "#1e2c4c"],
    towel: ["#1e2c4c", "#141e36"],
    trim: "#d9a43c",
    width: 8,
  },
  paratrooper: {
    extras: ["brows", "stubble"],
    feet: "boots",
    hat: "jumpHelmet",
    hatColors: ["#56643a", "#39432a"],
    skin: SKIN.medium,
    tall: 0,
    top: "camo",
    topColors: ["#7d8a4c", "#4a5530"],
    towel: ["#7d8a4c", "#4a5530"],
    width: 8,
  },
  pertti: {
    belly: 3,
    extras: ["walrus", "brows"],
    feet: "bare",
    habit: "tap",
    habitUp: "hug",
    hair: "#d9d3c6",
    hat: "tufts",
    hatColors: ["#d9d3c6", "#a8a196"],
    skin: SKIN.rosy,
    tall: -2,
    tell: "knees",
    top: "none",
    towel: [P.white, P.whiteShade],
    towelStripe: "#2f6fd0",
    width: 7,
  },
  sailor: {
    extras: ["brows"],
    feet: "socks",
    hat: "sailor",
    hatColors: [P.white, P.navy],
    skin: SKIN.pale,
    tall: -1,
    top: "stripes",
    topColors: [P.white, "#31549c"],
    towel: ["#31497f", P.navyDark],
    width: 6,
  },
  soldier: {
    extras: ["brows"],
    feet: "boots",
    hat: "helmet",
    hatColors: ["#7b8570", P.feldDark],
    skin: SKIN.fair,
    tall: 0,
    top: "tank",
    topColors: ["#dcd8ca", "#a9a696"],
    towel: FELD,
    width: 6,
  },
  techbro: {
    extras: ["pod"],
    feet: "bare",
    hair: "#f0cb52",
    hat: "quiff",
    hatColors: ["#f0cb52", "#b98a2c"],
    skin: SKIN.fair,
    tall: 1,
    top: "vest",
    topColors: ["#3a4a78", "#232d4e"],
    towel: ["#34343e", "#1f1f27"],
    watch: "#5ff0d8",
    width: 7,
  },
  tomte: {
    belly: 2,
    extras: ["whiteBeard"],
    feet: "boots",
    hat: "tomte",
    hatColors: [TOMTE_RED, TOMTE_SHADE],
    hold: "sack",
    skin: SKIN.rosy,
    tall: -2,
    top: "robe",
    topColors: [TOMTE_RED, TOMTE_SHADE],
    towel: [TOMTE_RED, TOMTE_SHADE],
    trim: FUR,
    width: 7,
  },
  vivi: {
    extras: ["lipstick"],
    feet: "bare",
    habit: "pat",
    habitUp: "hug",
    hat: "turban",
    hatColors: ["#c05a98", "#7d3560"],
    hips: 2,
    skin: SKIN.fair,
    tall: 1,
    tell: "throat",
    top: "towel",
    towel: [P.white, P.whiteShade],
    // Hers, by the colour of the turban.
    towelStripe: "#b04a88",
    width: 5,
  },
} satisfies Record<string, Look>

type Base = keyof typeof BASE

/**
 * Extra outfits, so guests of the same kind can share a bench without being
 * clones. The build stays the same: the silhouette is what says who it is.
 */
const OUTFITS: Partial<Record<Base, Partial<Look>[]>> = {
  birgitta: [
    {
      hatColors: ["#f4efe0", "#e2504a"],
      topColors: ["#d2433f", "#8f2a2c"],
      towel: ["#d2433f", "#8f2a2c"],
    },
    {
      hatColors: ["#ffd24a", "#f4f1e8"],
      skin: SKIN.deep,
      topColors: ["#7a4bb0", "#51307c"],
      towel: ["#7a4bb0", "#51307c"],
    },
    {
      hatColors: ["#6cc4ea", "#ffffff"],
      skin: SKIN.medium,
      topColors: ["#ee8a32", "#b05c1c"],
      towel: ["#ee8a32", "#b05c1c"],
    },
  ],
  hipster: [
    {
      hair: "#b8562a",
      hatColors: ["#c8433c", "#842a2a"],
      skin: SKIN.pale,
      towel: ["#e4d8b8", "#b5a684"],
      towelStripe: "#3f7a5c",
    },
    {
      hair: "#1f1a1c",
      hatColors: ["#3f8a6c", "#285a48"],
      skin: SKIN.deep,
      towel: ["#d8a03a", "#9a6c20"],
      towelStripe: "#5a2f22",
    },
    {
      hair: "#33251f",
      hatColors: ["#8a6cc0", "#5a4488"],
      skin: SKIN.medium,
      towel: ["#d47a8c", "#9c4f62"],
      towelStripe: "#f4f1e8",
    },
  ],
  lucia: [
    { hair: "#7a4a2a", hat: "tinsel", hatColors: ["#dfe8f2", "#ffffff"] },
    {
      hair: "#2a1f20",
      hat: "tinsel",
      hatColors: ["#e2504a", "#ffd36b"],
      skin: SKIN.deep,
    },
    { hair: "#c8582e", hat: "tinsel", hatColors: ["#f0c85a", "#fff2a8"] },
  ],
  pertti: [
    {
      hair: "#c06a30",
      hatColors: ["#c06a30", "#8a451c"],
      towel: ["#3f8a5c", "#285c3e"],
      towelStripe: "#f4f1e8",
    },
    {
      hair: "#3a2a26",
      hatColors: ["#3a2a26", "#241a1a"],
      skin: SKIN.medium,
      towel: ["#e8b93a", "#a87e1c"],
      towelStripe: "#c8463a",
    },
    {
      hair: "#f4f1e8",
      hatColors: ["#f4f1e8", "#c9c3b5"],
      skin: SKIN.deep,
      towel: ["#d8603a", "#98391f"],
      towelStripe: "#ffd98a",
    },
  ],
  techbro: [
    {
      hair: "#4a2c20",
      hatColors: ["#5c3826", "#33201a"],
      topColors: ["#d86a34", "#9a4420"],
      towel: ["#e6e2d6", "#b0ac9f"],
    },
    {
      extras: ["pod", "shades"],
      hair: "#1c191f",
      hatColors: ["#2c2831", "#16141a"],
      skin: SKIN.deep,
      topColors: ["#c9ced8", "#8d94a4"],
      towel: ["#2f6f8f", "#1f4a62"],
    },
    {
      extras: ["pod", "stubble"],
      hair: "#d0582a",
      hatColors: ["#d8642e", "#94401c"],
      skin: SKIN.pale,
      topColors: ["#4c8f58", "#2e5c3a"],
      towel: ["#54466e", "#382e4c"],
    },
  ],
}

/** The first outfit has the plain name; the rest are numbered from 2. */
export const LOOKS: Record<string, Look> = Object.fromEntries(
  (Object.entries(BASE) as [Base, Look][]).flatMap(([name, base]) => [
    [name, base],
    ...(OUTFITS[name] ?? []).map((outfit, index): [string, Look] => [
      `${name}${index + 2}`,
      { ...base, ...outfit },
    ]),
  ]),
)

/** What someone changes into, and the poses they need it for. */
const CHANGES: Record<string, { look: Look; poses: readonly Pose[] }> = {
  // Clogs stay by the door of the sauna.
  "kallfors-barefoot": {
    look: { ...BASE.kallfors, feet: "bare" },
    poses: [
      "braced",
      "caught",
      "cower",
      "doze",
      "doze1",
      "flee0",
      "flee1",
      "hit",
      "lean",
      "sit",
      "slip",
      "stand",
      "startle",
      "strain",
      "walk0",
      "walk1",
      "work",
    ],
  },
  // Gunde has the other one.
  "kallfors-robbed": {
    look: { ...BASE.kallfors, feet: "one clog" },
    poses: ["cower", "hit", "stand", "walk0", "walk1", "work"],
  },
  // On his way out of the story.
  "kallfors-blanket": {
    look: { ...BASE.kallfors, feet: "bare", shawl: ["#a05a4a", "#e8dcc0"] },
    poses: ["sit"],
  },
  "kallfors-coat": {
    look: {
      ...BASE.kallfors,
      feet: "boots",
      top: "coat",
      topColors: ["#4a5064", "#2c3040"],
      trim: "#e8e1d0",
    },
    poses: ["sit", "stand"],
  },
  // Bullberg has run out without his towel.
  "kullberg-bare": {
    look: { ...BASE.kullberg, bare: true },
    poses: ["crouch", "stand", "walk0", "walk1"],
  },
  "kullberg-clogs": {
    look: { ...BASE.kullberg, feet: "clogs" },
    poses: ["sit", "stand", "walk0", "walk1", "work"],
  },
  "kullberg-sack": {
    look: {
      ...BASE.kullberg,
      extras: ["brows", "blueLips"],
      top: "sack",
      topColors: ["#a8834f", "#735530"],
    },
    poses: ["climb0", "climb1", "stand", "walk0", "walk1"],
  },
  "vivi-shawl": {
    look: { ...BASE.vivi, shawl: ["#e8dcc0", "#a8946c"] },
    poses: ["sit", "stand", "walk0", "walk1"],
  },
  "vivi-teary": {
    look: { ...BASE.vivi, extras: ["lipstick", "tears"] },
    poses: [
      "caught",
      "hide",
      "hide0",
      "hide1",
      "sit",
      "stand",
      "startle",
      "walk0",
      "walk1",
    ],
  },
}

/** What someone does with their hands when they are caught in a lie. */
type Tell = "clutch" | "collar" | "cross" | "hair" | "knees" | "throat"

/** What they do with them when there is nothing to do. */
type Habit =
  | "apron"
  | "blow"
  | "count"
  | "fan"
  | "hug"
  | "nose"
  | "pat"
  | "rub"
  | "tap"

type Arms =
  | Habit
  | Tell
  | "counter"
  | "down"
  | "drink"
  | "elbowDown"
  | "elbowUp"
  | "forward"
  | "guard"
  | "hide"
  | "raise"
  | "seated"
  | "stroke"
  | "swim"
  | "swing"
  | "up"
  | "wipe"
  | "write"

type Legs =
  | "asleep"
  | "crouch"
  | "jump"
  | "kick"
  | "lying"
  | "seated"
  | "stand"
  | "swim"
  | "walk0"
  | "walk1"
  | "walk2"

type Mood = "alarm" | "asleep" | "calm" | "grin" | "ouch" | "snoring"

type Rig = { arms: Arms; legs: Legs; mood: Mood }

const RIGS: Record<Pose, Rig> = {
  bow: { arms: "down", legs: "stand", mood: "calm" },
  braced: { arms: "hair", legs: "stand", mood: "calm" },
  // The arms are each person's own, as their `tell` says.
  caught: { arms: "seated", legs: "seated", mood: "calm" },
  climb0: { arms: "raise", legs: "walk0", mood: "calm" },
  climb1: { arms: "down", legs: "walk1", mood: "calm" },
  cower: { arms: "guard", legs: "stand", mood: "alarm" },
  crouch: { arms: "swing", legs: "crouch", mood: "calm" },
  doze: { arms: "seated", legs: "seated", mood: "asleep" },
  doze1: { arms: "seated", legs: "seated", mood: "asleep" },
  drink: { arms: "drink", legs: "seated", mood: "calm" },
  elbow0: { arms: "elbowUp", legs: "crouch", mood: "calm" },
  elbow1: { arms: "elbowDown", legs: "crouch", mood: "asleep" },
  flee0: { arms: "up", legs: "walk0", mood: "ouch" },
  flee1: { arms: "up", legs: "walk1", mood: "ouch" },
  fog: { arms: "seated", legs: "seated", mood: "calm" },
  hide: { arms: "hide", legs: "seated", mood: "calm" },
  hide0: { arms: "hide", legs: "seated", mood: "asleep" },
  hide1: { arms: "hide", legs: "seated", mood: "calm" },
  hit: { arms: "up", legs: "jump", mood: "ouch" },
  // The arms are each person's own here too, as `habit` and `habitUp` say.
  idle: { arms: "seated", legs: "seated", mood: "calm" },
  idle1: { arms: "seated", legs: "seated", mood: "calm" },
  lean: { arms: "seated", legs: "seated", mood: "calm" },
  leap: { arms: "up", legs: "jump", mood: "grin" },
  push0: { arms: "down", legs: "lying", mood: "grin" },
  push1: { arms: "down", legs: "lying", mood: "ouch" },
  reach: { arms: "raise", legs: "stand", mood: "calm" },
  rest: { arms: "seated", legs: "seated", mood: "asleep" },
  robbed: { arms: "down", legs: "asleep", mood: "snoring" },
  scoop: { arms: "forward", legs: "crouch", mood: "calm" },
  sit: { arms: "seated", legs: "seated", mood: "calm" },
  sit1: { arms: "seated", legs: "seated", mood: "calm" },
  sleep: { arms: "down", legs: "asleep", mood: "snoring" },
  sleep1: { arms: "down", legs: "asleep", mood: "snoring" },
  slip: { arms: "up", legs: "kick", mood: "ouch" },
  snap: { arms: "forward", legs: "stand", mood: "grin" },
  stand: { arms: "down", legs: "stand", mood: "calm" },
  stand1: { arms: "down", legs: "stand", mood: "calm" },
  startle: { arms: "guard", legs: "seated", mood: "alarm" },
  stir: { arms: "down", legs: "stand", mood: "calm" },
  stir1: { arms: "down", legs: "stand", mood: "calm" },
  // Pulls for all he is worth, and gets nowhere.
  strain: { arms: "guard", legs: "seated", mood: "ouch" },
  swim: { arms: "swim", legs: "swim", mood: "calm" },
  swim1: { arms: "stroke", legs: "swim", mood: "calm" },
  tuck: { arms: "seated", legs: "seated", mood: "asleep" },
  walk0: { arms: "swing", legs: "walk0", mood: "calm" },
  walk1: { arms: "down", legs: "walk1", mood: "calm" },
  walk2: { arms: "counter", legs: "walk2", mood: "calm" },
  windup0: { arms: "raise", legs: "stand", mood: "grin" },
  windup1: { arms: "raise", legs: "stand", mood: "grin" },
  wipe: { arms: "wipe", legs: "seated", mood: "calm" },
  wipe1: { arms: "wipe", legs: "seated", mood: "calm" },
  work: { arms: "forward", legs: "stand", mood: "calm" },
  write: { arms: "write", legs: "stand", mood: "calm" },
  write1: { arms: "write", legs: "stand", mood: "calm" },
}

const CENTER = 14
const FOOT_Y = 32
const HEAD_H = 7
const TOWEL_H = 4

/** Where each part of a body goes, in canvas pixels. */
type Layout = {
  back: number
  front: number
  headX: number
  headY: number
  torsoH: number
  torsoY: number
  towelY: number
}

/** The poses in which someone has just breathed out, and what they are from. */
const EXHALED: readonly Pose[] = ["hide1", "sit1", "stand1"]

const layout = (look: Look, pose: Pose): Layout => {
  const at = inhaled(look, pose)
  if (!EXHALED.includes(pose)) return at
  // The head and the shoulders sink a little. The rest stays where it is.
  return {
    ...at,
    headY: at.headY + 1,
    torsoH: at.torsoH - 1,
    torsoY: at.torsoY + 1,
  }
}

const inhaled = (look: Look, pose: Pose): Layout => {
  const { legs } = RIGS[pose]
  const back = CENTER - Math.ceil(look.width / 2)
  const front = back + look.width - 1
  const headX = CENTER - 4
  if (legs === "lying") {
    const headY = pose === "push0" ? 23 : 25
    return {
      back,
      front,
      headX: 17,
      headY,
      torsoH: 4,
      torsoY: headY + 3,
      towelY: 0,
    }
  }
  if (legs === "asleep")
    return {
      back,
      front,
      headX: 18,
      headY: 25,
      torsoH: 5,
      torsoY: 28,
      towelY: 28,
    }
  if (legs === "swim")
    return {
      back,
      front,
      headX,
      headY: 20,
      torsoH: 2,
      torsoY: 27,
      towelY: 29,
    }
  if (legs === "seated") {
    const towelY = 28
    const torsoH = 4 + Math.max(-1, Math.min(1, look.tall))
    const torsoY = towelY - torsoH
    // The chin sinks towards the chest, and a little further with each breath.
    // Some would rather sink between their own shoulders.
    const sinks = pose === "caught" && look.tell === "knees"
    const nod = pose === "doze" ? 1 : pose === "doze1" || sinks ? 2 : 0
    return {
      back,
      front,
      headX: headX + (nod && 1),
      headY: torsoY - HEAD_H + nod,
      torsoH,
      torsoY,
      towelY,
    }
  }
  const lift = legs === "jump" ? 3 : legs === "walk1" ? 1 : 0
  const full = 4 + Math.floor(look.tall / 2)
  const legH = legs === "crouch" ? Math.max(1, full - 3) : full
  const torsoH = 5 + Math.ceil(look.tall / 2)
  const towelY = FOOT_Y - lift - legH - TOWEL_H
  const torsoY = towelY - torsoH
  return { back, front, headX, headY: torsoY - HEAD_H, torsoH, torsoY, towelY }
}

const outline = (c: Canvas, color: string) => {
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < c.width && y < c.height && c.get(x, y) > 0
  const edge: [number, number][] = []
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (solid(x, y)) continue
      if (
        solid(x - 1, y) ||
        solid(x + 1, y) ||
        solid(x, y - 1) ||
        solid(x, y + 1)
      )
        edge.push([x, y])
    }
  }
  for (const [x, y] of edge) c.set(x, y, color)
}

export const withOutline = (c: Canvas, color: string = P.outline) => {
  outline(c, color)
  return c
}

const light = (color: string) => mix(color, "#fff6e0", 0.35)
const dark = (color: string) => mix(color, P.outline, 0.35)

const footColor = (look: Look) =>
  look.feet === "bare"
    ? look.skin[1]
    : look.feet === "clogs" || look.feet === "one clog"
      ? "#b8803f"
      : P.black

const head = (c: Canvas, look: Look, at: Layout, mood: Mood) => {
  const { headX: x, headY: y } = at
  const [skin, shade] = look.skin
  c.hline(x + 1, y, 6, skin)
  c.rect(x, y + 1, 8, 5, skin)
  c.hline(x + 1, y + 6, 6, shade)
  c.vline(x, y + 1, 5, shade)
  // Ear, cheek and nose; the face looks to the right.
  c.set(x + 1, y + 3, dark(shade))
  c.set(x + 1, y + 4, shade)
  c.set(x + 3, y + 5, mix(skin, "#e8604a", 0.35))
  c.set(x + 8, y + 4, light(skin))
  if (mood === "ouch") {
    c.rect(x + 3, y + 2, 2, 2, P.white)
    c.rect(x + 6, y + 2, 2, 2, P.white)
    c.set(x + 4, y + 3, P.outline)
    c.set(x + 7, y + 3, P.outline)
    c.rect(x + 5, y + 5, 2, 2, P.outline)
    return
  }
  if (mood === "alarm") {
    c.rect(x + 2, y + 2, 2, 2, P.white)
    c.rect(x + 6, y + 2, 2, 2, P.white)
    c.set(x + 3, y + 3, P.outline)
    c.set(x + 7, y + 3, P.outline)
    c.rect(x + 5, y + 5, 1, 2, P.outline)
    return
  }
  if (mood === "asleep" || mood === "snoring") {
    // Closed lids. The brows are left out, or they look like sunglasses.
    const lid = mix(shade, P.outline, 0.6)
    c.hline(x + 2, y + 3, 2, lid)
    c.hline(x + 6, y + 3, 2, lid)
    c.hline(x + 2, y + 2, 2, light(skin))
    c.hline(x + 6, y + 2, 2, light(skin))
    if (mood === "snoring") c.rect(x + 5, y + 5, 2, 2, "#6e1f1c")
    else c.hline(x + 5, y + 5, 2, dark(shade))
    return
  }
  // Frowners get a brow in place of the top half of the eye.
  const eye = look.extras.includes("brows") ? 1 : 2
  c.vline(x + 3, y + 4 - eye, eye, P.outline)
  c.vline(x + 6, y + 4 - eye, eye, P.outline)
  if (mood === "grin") {
    c.hline(x + 4, y + 5, 4, P.outline)
    c.hline(x + 5, y + 5, 2, P.white)
  } else c.hline(x + 5, y + 5, 2, dark(shade))
}

const face = (c: Canvas, look: Look, at: Layout, mood: Mood) => {
  const { headX: x, headY: y } = at
  const hair = look.hair ?? P.outline
  const mouth = mood === "calm" ? dark(hair) : P.outline
  const asleep = mood === "asleep" || mood === "snoring"
  const brow = mood === "alarm" ? 1 : 2
  for (const extra of look.extras) {
    switch (extra) {
      case "beard":
        c.vline(x + 1, y + 3, 3, hair)
        c.rect(x + 2, y + 5, 6, 2, hair)
        c.hline(x + 3, y + 7, 4, dark(hair))
        c.set(x + 3, y + 5, light(hair))
        c.hline(x + 5, y + 5, 2, mouth)
        break
      case "bigBeard":
        c.vline(x + 1, y + 3, 4, hair)
        c.rect(x + 2, y + 5, 7, 3, hair)
        c.rect(x + 3, y + 8, 5, 2, hair)
        c.hline(x + 4, y + 10, 3, dark(hair))
        c.vline(x + 2, y + 6, 2, dark(hair))
        c.set(x + 4, y + 7, light(hair))
        c.set(x + 6, y + 8, light(hair))
        c.hline(x + 5, y + 5, 2, mouth)
        break
      case "blueLips":
        c.hline(x + 5, y + 5, 2, "#4a6ec0")
        break
      case "brows":
        if (asleep) break
        c.hline(x + 2, y + brow, 2, dark(hair))
        c.hline(x + 6, y + brow, 2, dark(hair))
        break
      case "handlebar":
        c.hline(x + 3, y + 5, 6, "#ded8c8")
        c.set(x + 2, y + 4, "#ded8c8")
        c.set(x + 9, y + 4, "#ded8c8")
        break
      case "lipstick":
        c.hline(
          x + 5,
          y + 5,
          2,
          mood === "ouch" || mood === "alarm" ? P.outline : "#d23c56",
        )
        if (!asleep) c.set(x + 2, y + brow, P.outline)
        break
      case "monocle":
        c.rect(x + 6, y + 2, 2, 2, "#dff3ff")
        c.set(x + 7, y + 3, P.outline)
        c.vline(x + 8, y + 2, 2, P.brass)
        c.set(x + 8, y + 6, P.brass)
        break
      case "pod":
        c.vline(x + 1, y + 3, 2, P.white)
        break
      case "roundGlasses":
        c.rect(x + 3, y + 2, 2, 2, "#cfeaff")
        c.rect(x + 6, y + 2, 2, 2, "#cfeaff")
        if (asleep) {
          c.hline(x + 3, y + 3, 2, dark(look.skin[1]))
          c.hline(x + 6, y + 3, 2, dark(look.skin[1]))
        } else {
          c.set(x + 4, y + 3, P.outline)
          c.set(x + 7, y + 3, P.outline)
        }
        c.hline(x + 1, y + 2, 2, P.outline)
        c.set(x + 5, y + 2, P.outline)
        c.set(x + 8, y + 2, P.outline)
        break
      case "redNose":
        c.hline(x + 6, y + 3, 2, "#e0443a")
        c.hline(x + 7, y + 4, 2, "#e0443a")
        break
      case "scar":
        c.set(x + 1, y + 3, "#fff6ee")
        c.set(x + 2, y + 4, "#fff6ee")
        c.set(x + 3, y + 5, "#fff6ee")
        break
      case "scarf":
        c.hline(x + 1, y + 7, 7, look.trim ?? P.red)
        c.vline(x + 2, y + 8, 3, look.trim ?? P.red)
        c.set(x + 2, y + 9, P.white)
        c.set(x + 4, y + 7, P.white)
        break
      case "shades":
        c.hline(x + 1, y + 2, 8, P.outline)
        c.rect(x + 3, y + 2, 2, 2, P.outline)
        c.rect(x + 6, y + 2, 2, 2, P.outline)
        c.set(x + 3, y + 2, "#7fb8ff")
        c.set(x + 6, y + 2, "#7fb8ff")
        break
      case "stubble":
        c.hline(x + 2, y + 6, 5, dark(look.skin[1]))
        c.set(x + 2, y + 5, dark(look.skin[1]))
        break
      case "tears":
        c.set(x + 2, y + 3, "#e0605a")
        c.hline(x + 3, y + 4, 2, "#e0605a")
        c.hline(x + 6, y + 4, 2, "#e0605a")
        break
      case "walrus":
        c.rect(x + 3, y + 4, 6, 2, hair)
        c.set(x + 2, y + 5, hair)
        c.set(x + 3, y + 6, hair)
        c.set(x + 8, y + 6, hair)
        c.hline(x + 5, y + 5, 2, dark(hair))
        c.set(x + 6, y + 4, light(look.skin[0]))
        break
      case "whiteBeard":
        c.vline(x + 1, y + 3, 3, FUR)
        c.rect(x + 2, y + 5, 7, 3, FUR)
        c.rect(x + 3, y + 8, 5, 2, FUR)
        c.hline(x + 4, y + 10, 3, P.whiteShade)
        c.hline(x + 3, y + 4, 6, FUR)
        c.vline(x + 2, y + 6, 2, P.whiteShade)
        c.set(x + 6, y + 4, light(look.skin[0]))
        c.hline(x + 5, y + 5, 2, mood === "ouch" ? P.outline : "#a8483a")
        break
    }
  }
}

const longHair = (c: Canvas, at: Layout, hair: string, length: number) => {
  c.rect(at.headX - 1, at.headY + 1, 2, length, hair)
  c.vline(at.headX - 1, at.headY + 3, length - 2, dark(hair))
  c.hline(at.headX + 1, at.headY + 1, 3, hair)
}

const hat = (c: Canvas, look: Look, at: Layout) => {
  const { headX: x, headY: y } = at
  const [a, b] = look.hatColors
  const hair = look.hair ?? a
  switch (look.hat) {
    case "beanie":
      c.rect(x, y - 3, 8, 2, a)
      c.hline(x + 1, y - 4, 6, a)
      c.vline(x, y - 3, 2, b)
      c.hline(x + 3, y - 4, 2, light(a))
      c.rect(x + 3, y - 6, 2, 2, light(light(a)))
      c.rect(x - 1, y - 1, 10, 2, b)
      for (let dx = 0; dx < 10; dx += 2) c.vline(x - 1 + dx, y - 1, 2, a)
      return
    case "boss":
      c.hline(x - 1, y - 5, 10, a)
      c.hline(x - 2, y - 4, 13, a)
      c.hline(x - 1, y - 3, 11, b)
      c.hline(x, y - 5, 6, light(a))
      c.rect(x, y - 2, 9, 2, P.red)
      c.hline(x, y - 1, 9, P.redDark)
      c.rect(x + 4, y - 4, 2, 2, P.brass)
      c.hline(x + 3, y, 8, P.black)
      c.hline(x + 5, y, 3, P.steelLight)
      return
    case "candles":
      longHair(c, at, hair, 10)
      c.rect(x - 1, y - 1, 10, 2, a)
      for (const dx of [0, 3, 6, 8]) c.set(x + dx, y, b)
      for (const dx of [1, 4, 7]) {
        c.vline(x + dx, y - 4, 3, P.white)
        c.set(x + dx, y - 5, P.fireHot)
        c.set(x + dx, y - 6, P.fire)
      }
      return
    case "cap":
      c.rect(x, y - 2, 8, 2, a)
      c.hline(x + 1, y - 3, 7, a)
      c.hline(x + 2, y - 3, 3, light(a))
      c.hline(x, y, 8, b)
      c.hline(x + 5, y + 1, 5, dark(b))
      c.set(x + 5, y - 1, look.trim ?? a)
      c.vline(x, y + 1, 2, hair)
      return
    case "felt":
      c.hline(x - 1, y + 1, 10, b)
      c.rect(x, y - 1, 8, 2, a)
      c.hline(x, y, 8, P.red)
      c.rect(x + 1, y - 4, 6, 3, a)
      c.hline(x + 2, y - 5, 4, a)
      c.vline(x, y - 1, 1, b)
      c.vline(x + 1, y - 4, 3, b)
      c.vline(x + 4, y - 4, 2, light(a))
      c.vline(x + 3, y - 7, 2, P.red)
      return
    case "fur":
      c.rect(x - 1, y - 3, 10, 4, a)
      c.hline(x, y - 4, 8, a)
      c.hline(x - 1, y, 10, b)
      for (let dx = 0; dx < 9; dx += 2) {
        c.set(x + dx, y - 3, light(a))
        c.set(x + dx - 1, y - 1, b)
      }
      c.vline(x, y + 1, 4, hair)
      return
    case "helmet":
      c.hline(x + 1, y - 4, 6, a)
      c.rect(x, y - 3, 8, 3, a)
      c.vline(x, y - 3, 3, b)
      c.hline(x + 3, y - 3, 3, light(a))
      c.hline(x - 1, y, 10, a)
      c.hline(x - 2, y + 1, 12, b)
      c.rect(x - 2, y + 2, 3, 2, b)
      c.vline(x + 1, y + 2, 4, "#4a3626")
      return
    case "jumpHelmet":
      c.hline(x + 1, y - 3, 6, a)
      c.rect(x, y - 2, 8, 3, a)
      c.rect(x, y + 1, 2, 3, b)
      c.vline(x, y - 2, 3, b)
      c.hline(x + 2, y - 3, 3, light(a))
      c.rect(x + 2, y - 1, 7, 2, "#2a2a30")
      c.rect(x + 3, y - 1, 2, 2, "#f0a03c")
      c.rect(x + 6, y - 1, 2, 2, "#f0a03c")
      c.set(x + 3, y - 1, "#ffe0a0")
      c.set(x + 6, y - 1, "#ffe0a0")
      c.vline(x + 2, y + 4, 2, "#2e2620")
      c.hline(x + 3, y + 6, 4, "#2e2620")
      return
    case "parted":
      c.rect(x, y - 1, 8, 2, a)
      c.hline(x + 1, y - 2, 6, a)
      c.vline(x, y + 1, 2, b)
      c.vline(x + 3, y - 2, 2, b)
      c.hline(x + 4, y - 2, 2, light(a))
      c.set(x + 7, y + 1, a)
      return
    case "quiff":
      c.rect(x, y - 1, 8, 2, a)
      c.hline(x + 1, y - 2, 8, a)
      c.hline(x + 3, y - 3, 7, a)
      c.hline(x + 6, y - 4, 4, a)
      c.vline(x, y, 3, b)
      c.hline(x + 1, y, 3, b)
      c.hline(x + 1, y - 1, 3, b)
      c.hline(x + 4, y - 2, 3, light(a))
      c.set(x + 7, y - 3, light(a))
      return
    case "sailor":
      c.hline(x - 1, y - 4, 9, a)
      c.rect(x - 2, y - 3, 11, 2, a)
      c.hline(x - 1, y - 2, 9, P.whiteShade)
      c.rect(x, y - 1, 8, 2, b)
      c.hline(x + 4, y - 1, 3, P.brass)
      c.set(x + 3, y - 5, P.red)
      c.rect(x - 1, y + 1, 1, 3, b)
      c.vline(x - 2, y + 2, 4, b)
      c.set(x - 3, y + 5, b)
      return
    case "slick":
      c.hline(x + 1, y - 1, 6, a)
      c.rect(x - 1, y, 6, 1, a)
      c.rect(x - 1, y + 1, 2, 3, b)
      c.hline(x + 2, y - 1, 3, light(a))
      c.set(x + 5, y, a)
      return
    case "swimCap":
      c.hline(x + 1, y - 3, 6, a)
      c.rect(x, y - 2, 8, 3, a)
      c.rect(x, y + 1, 2, 3, a)
      c.vline(x, y - 1, 4, mix(a, P.outline, 0.25))
      c.hline(x + 4, y - 3, 2, light(a))
      for (const [dx, dy] of [
        [1, -1],
        [4, -2],
        [6, 0],
      ] as const) {
        c.hline(x + dx - 1, y + dy, 3, light(b))
        c.vline(x + dx, y + dy - 1, 3, light(b))
        c.set(x + dx, y + dy, b === "#fff2a8" ? "#ffb43a" : b)
      }
      return
    case "tinsel":
      longHair(c, at, hair, 10)
      c.rect(x, y - 2, 8, 2, hair)
      c.hline(x + 2, y - 2, 3, light(hair))
      for (let dx = -1; dx < 9; dx++) c.set(x + dx, y, dx % 2 === 0 ? b : a)
      return
    case "tomte":
      c.rect(x - 1, y, 10, 2, FUR)
      c.rect(x, y - 2, 8, 2, a)
      c.hline(x, y - 3, 7, a)
      c.hline(x - 1, y - 4, 6, a)
      c.hline(x - 3, y - 5, 6, a)
      c.rect(x - 4, y - 4, 2, 3, b)
      c.rect(x - 5, y - 1, 3, 2, FUR)
      c.hline(x + 2, y - 3, 3, light(a))
      return
    case "tufts":
      c.rect(x - 1, y + 2, 2, 3, a)
      c.vline(x - 1, y + 3, 2, b)
      c.set(x + 1, y + 1, a)
      c.hline(x + 4, y, 2, light(light(look.skin[0])))
      return
    case "turban":
      c.rect(x - 1, y - 2, 10, 3, a)
      c.hline(x, y - 3, 8, a)
      c.hline(x + 1, y - 4, 5, a)
      c.hline(x - 1, y, 10, b)
      c.line(x + 1, y - 1, x + 4, y - 4, light(a))
      c.rect(x + 5, y - 3, 2, 2, P.brass)
      return
  }
}

const topColor = (look: Look, dx: number, y: number): string | null => {
  const [a, b] = look.topColors ?? look.skin
  switch (look.top) {
    case "camo": {
      const spot = (dx * 5 + y * 3) % 8
      return spot < 2 ? "#a5763e" : spot === 4 || spot === 5 ? b : a
    }
    case "none":
      return null
    case "stripes":
      return y % 2 === 0 ? a : b
    case "towel":
      return look.towel[0]
    default:
      return a
  }
}

const torso = (c: Canvas, look: Look, at: Layout) => {
  const { back, front, torsoH: h, torsoY: y } = at
  const [skin, shade] = look.skin
  for (let dy = 0; dy < h; dy++)
    for (let x = back; x <= front; x++) {
      const color = topColor(look, x - back, y + dy) ?? skin
      const edge = color === skin ? shade : mix(color, P.outline, 0.25)
      c.set(x, y + dy, x === back ? edge : color)
    }
  // A belly hangs over the front of the towel.
  const belly = look.belly ?? 0
  const bellyColor = look.topColors?.[0] ?? skin
  for (let dx = 1; dx <= belly; dx++)
    c.vline(front + dx, y + dx, h - dx, bellyColor)

  switch (look.top) {
    case "coat":
      c.hline(front - 2, y, 3, look.trim ?? P.red)
      if (look.medals) c.hline(back, y, 3, P.brass)
      c.vline(front - 1, y + 1, h - 1, look.topColors?.[1] ?? skin)
      for (let dy = 1; dy < h; dy += 2) c.set(front, y + dy, P.brass)
      if (look.medals) {
        c.set(front - 3, y + 2, "#e8e4d8")
        c.set(front - 4, y + 2, P.red)
      }
      break
    case "none":
      c.hline(front - 3, y + 2, 3, shade)
      if (belly > 0) {
        c.set(front + 1, y + h - 1, dark(shade))
        c.set(front - 1, y + 1, look.hair ?? shade)
      }
      break
    case "stripes":
      c.hline(back, y, look.width, look.towel[0])
      c.set(front - 1, y + 1, P.red)
      c.set(front - 1, y + 2, P.red)
      break
    case "swimsuit":
      c.hline(back + 1, y, look.width - 3, skin)
      c.set(front - 1, y, look.topColors?.[0] ?? skin)
      break
    case "tank":
      c.hline(back + 2, y, look.width - 4, skin)
      c.vline(back + 1, y, h, "#6b4a2e")
      c.vline(front, y, h, "#6b4a2e")
      break
    case "towel":
      // Bare shoulders, a rolled edge, and the end of the towel down the front.
      c.set(back, y, shade)
      c.hline(back + 1, y, look.width - 1, skin)
      c.hline(back, y + 1, look.width, light(look.towel[0]))
      c.hline(back, y + 2, look.width, look.towel[1])
      c.vline(front - 1, y + 3, h - 3, look.towel[1])
      // The corner that is tucked in.
      c.set(front - 1, y + 2, look.towelStripe ?? look.towel[0])
      break
    case "vest": {
      const [a, b] = look.topColors ?? look.skin
      for (let dy = 1; dy < h; dy += 2) c.hline(back, y + dy, look.width, b)
      c.set(back + 2, y, light(a))
      c.set(back + 2, y + 2, light(a))
      c.rect(front - 1, y, 1, h, skin)
      break
    }
  }
}

const lyingBody = (c: Canvas, look: Look, at: Layout) => {
  const y = at.torsoY
  const [skin, shade] = look.skin
  const [towel, towelShade] = look.towel
  for (let x = 9; x < 17; x++)
    for (let dy = 0; dy < 4; dy++)
      c.set(x, y + dy, topColor(look, x - 9, y + dy) ?? skin)
  c.hline(9, y + 3, 8, mix(look.topColors?.[1] ?? shade, P.outline, 0.1))
  if (look.belly) c.hline(11, y + 4, 5, look.topColors?.[0] ?? skin)
  c.rect(5, y, 5, 4, towel)
  c.hline(5, y + 3, 5, towelShade)
  c.rect(1, y + 1, 4, 2, look.feet === "boots" ? P.black : skin)
  c.vline(1, y + 3, 2, footColor(look))
  c.vline(16, y + 4, FOOT_Y + 1 - (y + 4), skin)
}

/** Flat on the back on a bench, with the feet to the left. */
const sleepingBody = (c: Canvas, look: Look, at: Layout) => {
  const y = at.torsoY
  const [skin, shade] = look.skin
  const [towel, towelShade] = look.towel
  c.rect(2, y + 2, 5, 3, look.feet === "boots" ? P.black : skin)
  c.hline(2, y + 4, 5, shade)
  c.vline(1, y, 5, footColor(look))
  for (let x = 11; x < 18; x++)
    for (let dy = 0; dy < 5; dy++)
      c.set(x, y + dy, topColor(look, x - 11, y + dy) ?? skin)
  c.hline(11, y + 4, 7, mix(look.topColors?.[1] ?? shade, P.outline, 0.1))
  for (let up = 1; up <= (look.belly ?? 0); up++)
    c.hline(10 + up, y - up, 8 - up * 2, look.topColors?.[0] ?? skin)
  c.rect(6, y, 5, 5, towel)
  c.hline(6, y + 4, 5, towelShade)
  if (look.towelStripe) c.vline(7, y, 5, look.towelStripe)
  // An arm rests along the side.
  c.hline(12, y + 2, 5, shade)
  c.set(11, y + 2, light(skin))
  if (look.paper) {
    c.rect(7, y - 4, 3, 5, P.white)
    c.vline(7, y - 4, 5, P.whiteShade)
  }
}

/** The head lying on its back: the face up and the crown to the right. */
const sleepingHead = (c: Canvas, look: Look, at: Layout, mood: Mood) => {
  const upright = new Canvas(PERSON_W, PERSON_H)
  const x = 10
  const y = 12
  const there = { ...at, headX: x, headY: y }
  head(upright, look, there, mood)
  hat(upright, look, there)
  face(upright, look, there, mood)
  c.blit(upright.crop(x - 2, y - 6, 13, 15).laid(), at.headX - 2, at.headY - 3)
}

const lowerBody = (c: Canvas, look: Look, at: Layout, legs: Legs) => {
  const [skin, shade] = look.skin
  const sack = look.top === "sack"
  const robe = look.top === "robe" || sack
  const swimsuit = look.top === "swimsuit"
  const [wrap, wrapShade] =
    (robe || swimsuit ? look.topColors : undefined) ?? look.towel
  const hips = look.hips ?? 0
  const y = at.towelY
  const left = at.back - Math.ceil(hips / 2)
  const width =
    look.width + hips + (look.belly ? 1 : 0) + (look.width < 6 ? 1 : 0)
  const boot = P.black

  if (legs === "seated") {
    const right = left + width
    c.rect(left, y, width, 3, wrap)
    c.hline(left, y + 2, width, wrapShade)
    c.vline(left, y, 3, wrapShade)
    const thigh = robe || look.top === "camo" ? wrap : skin
    c.rect(right, y + 1, 2, 2, thigh)
    if (look.towelStripe) c.hline(left, y + 1, width, look.towelStripe)
    if (robe) c.hline(left, y, width, look.trim ?? P.red)
    if (look.top === "coat") c.rect(left, y, 3, 3, look.topColors?.[0] ?? wrap)
    const shin = robe ? wrap : look.feet === "boots" ? P.black : skin
    c.rect(right, y + 3, 2, 2, shin)
    if (look.feet === "socks") c.set(right, y + 4, P.black)
    c.hline(right, y + 5, 3, footColor(look))
    return
  }

  const footY = legs === "jump" ? FOOT_Y - 3 : FOOT_Y
  if (robe) {
    for (let row = y; row < footY; row++) {
      const flare = row > y + 3 ? 1 : 0
      c.hline(left - flare, row, width + flare * 2, wrap)
      c.set(left - flare, row, wrapShade)
    }
    c.vline(left + 3, y + 2, footY - y - 2, wrapShade)
    if (sack) {
      // A knotted rope, and a patch.
      c.hline(left, y, width, "#e0cc98")
      c.vline(left + width - 3, y + 1, 2, "#e0cc98")
      c.rect(left + 1, y + 3, 2, 2, "#c9a56c")
    } else if (look.trim) {
      c.hline(left, y, width, P.black)
      c.set(left + width - 3, y, P.brass)
      c.hline(left - 1, footY - 1, width + 2, look.trim)
    } else {
      c.hline(left, y, width, P.red)
      c.vline(left + width - 2, y + 1, 3, P.red)
    }
    c.hline(left + (legs === "walk1" ? 2 : 1), footY, 2, footColor(look))
    c.hline(left + (legs === "walk0" ? 5 : 4), footY, 2, footColor(look))
    return
  }

  const wrapH = swimsuit ? 2 : TOWEL_H
  c.rect(left, y, width, wrapH, look.bare ? skin : wrap)
  if (look.bare) {
    // Seen from the side, with nothing to see but a round behind.
    c.vline(left - 1, y, wrapH - 1, skin)
    c.hline(left - 1, y + wrapH - 1, 3, shade)
  } else {
    c.hline(left, y + wrapH - 1, width, wrapShade)
    c.vline(left, y, wrapH, wrapShade)
  }
  if (!swimsuit && !look.bare) {
    c.hline(left + 1, y, width - 1, light(wrap))
    c.vline(left + width - 3, y + 1, wrapH - 1, wrapShade)
  }
  if (look.towelStripe && !look.bare)
    c.hline(
      left,
      y + (look.top === "towel" ? wrapH - 2 : 1),
      width,
      look.towelStripe,
    )
  // It does not quite reach around, so it opens over the leg.
  if (look.top === "towel") c.vline(left + width - 2, y + wrapH - 2, 2, skin)
  if (look.top === "coat") {
    const [coat, coatShade] = look.topColors ?? look.towel
    c.rect(left, y, 3, wrapH, coat)
    c.vline(left, y, wrapH, coatShade)
    c.rect(left + width - 2, y, 2, wrapH, coat)
    c.hline(at.back, y, look.width, "#4a3020")
    c.set(at.front - 2, y, P.brass)
  }

  const start = y + wrapH
  const leg = (x: number, shaded: boolean) => {
    for (let row = start; row < footY; row++) {
      const sock = look.feet === "socks" && row >= footY - 2
      const base = look.feet === "boots" || sock ? boot : skin
      c.hline(x, row, 2, base)
      if (base === skin && shaded) c.set(x, row, shade)
    }
    const lost = look.feet === "one clog" && !shaded
    c.hline(x, footY, 3, lost ? shade : footColor(look))
    if (look.feet === "boots") c.set(x + 1, footY - 1, P.steelLight)
  }
  const inner = left + 1
  const outer = left + width - (look.width < 6 ? 2 : 3)
  switch (legs) {
    case "jump":
      leg(left - 1, true)
      leg(left + width - 1, false)
      break
    case "walk0":
      leg(left, true)
      leg(left + width - 2, false)
      break
    case "walk1":
      leg(inner + 1, true)
      leg(inner + 2, false)
      break
    case "walk2":
      leg(left + width - 2, true)
      leg(left, false)
      break
    case "crouch":
      // The knees go forward over the feet.
      leg(inner, true)
      leg(outer + 1, false)
      c.set(outer + 3, start - 1, skin)
      break
    case "kick":
      // Both legs fly out in front, with the soles to the right.
      for (const [dy, color] of [
        [0, shade],
        [1, look.feet === "boots" ? boot : skin],
        [2, look.feet === "boots" ? boot : skin],
      ] as const)
        c.hline(left + width - 1, start - 2 + dy, 7, color)
      c.vline(left + width + 6, start - 3, 4, footColor(look))
      break
    default:
      leg(inner, true)
      leg(outer, false)
  }
}

/** A bib and a skirt that covers the knees, tied at the back. */
const apron = (c: Canvas, look: Look, at: Layout, legs: Legs) => {
  if (!look.apron) return
  const [linen, fold] = look.apron
  const { back, front, torsoH: h, torsoY: y, towelY } = at
  const tie = dark(fold)
  if (legs === "swim") return
  if (legs === "lying") {
    c.rect(6, y + 2, 10, 2, linen)
    c.hline(6, y + 3, 10, fold)
    c.vline(10, y, 3, tie)
    return
  }
  const bib = front - 3
  c.rect(bib, y + 1, 4, h - 1, linen)
  c.vline(bib, y + 1, h - 1, fold)
  c.set(bib, y, linen)
  c.set(front, y, linen)
  c.hline(back, towelY, front - back + 1, tie)
  if (legs === "seated") {
    // It lies in the lap and hangs over the knee.
    c.rect(bib, towelY + 1, front + 3 - bib, 2, linen)
    c.rect(front + 1, towelY + 3, 2, 1, fold)
    return
  }
  const skirt = TOWEL_H + 1
  c.rect(bib - 1, towelY + 1, 5, skirt, linen)
  c.vline(bib - 1, towelY + 1, skirt, fold)
  c.hline(bib - 1, towelY + skirt, 5, fold)
  // The pocket, where everything ends up.
  c.hline(bib + 1, towelY + 2, 2, tie)
  c.rect(bib + 1, towelY + 3, 2, 1, fold)
  // The ends of the bow stick out behind.
  c.vline(back - 1, towelY + 1, 2, linen)
}

const arms = (c: Canvas, look: Look, at: Layout, pose: Pose) => {
  const own =
    pose === "caught"
      ? look.tell
      : pose === "idle" || pose === "idle1"
        ? look.habit
        : pose === "stir" || pose === "stir1"
          ? look.habitUp
          : undefined
  const arm = own ?? RIGS[pose].arms
  /** The second picture of a habit, a pixel or so from the first. */
  const beat = pose === "idle1" || pose === "stir1" ? 1 : 0
  const [skin, shade] = look.skin
  const sleeved = ["camo", "coat", "robe", "stripes"].includes(look.top)
  const [sleeve, sleeveShade] = sleeved
    ? look.top === "stripes"
      ? look.towel
      : (look.topColors ?? look.skin)
    : look.skin
  const y = at.torsoY
  const rear = at.back - 1
  const near = at.front + 1
  const hand = look.palms ?? light(skin)
  const reach = Math.max(4, at.torsoH)

  const drop = (x: number, length: number, color: string, tip: string) => {
    c.vline(x, y + (sleeved ? 0 : 1), length - (sleeved ? 0 : 1), color)
    c.set(x, y + length, tip)
  }
  const lift = (x: number, color: string, tip: string) => {
    c.vline(x, at.headY + 1, HEAD_H, color)
    c.set(x, at.headY, tip)
  }
  // A big belly pushes the near arm in front of the body.
  const armX = look.belly ? at.front - 1 : near
  const edge = (length: number) => {
    if (look.belly) c.vline(armX - 1, y + 1, length, shade)
  }

  switch (arm) {
    case "down":
      drop(rear, reach, sleeveShade, shade)
      edge(reach)
      drop(armX, reach, sleeve, hand)
      if (look.tattoo) {
        c.set(armX, y + 2, "#3f5f86")
        c.set(armX, y + 4, "#3f5f86")
      }
      if (look.watch) c.set(armX, y + reach - 1, look.watch)
      break
    case "drink": {
      drop(rear, reach - 1, sleeveShade, shade)
      edge(2)
      c.vline(armX, y + 1, 2, sleeve)
      c.hline(armX, y + 1, at.headX + 9 - armX, sleeve)
      const glass = at.headX + 9
      c.rect(glass, at.headY + 5, 3, 4, P.beerGlass)
      c.vline(glass + 1, at.headY + 6, 2, "#f0b050")
      c.hline(glass, at.headY + 4, 3, P.white)
      c.set(glass, y + 1, hand)
      break
    }
    case "forward": {
      drop(rear, reach, sleeveShade, shade)
      const from = look.belly ? near + 1 : near
      c.hline(from, y + 1, 3, sleeve)
      c.hline(from, y + 2, 2, sleeveShade)
      c.set(from + 3, y + 1, hand)
      break
    }
    case "hide":
      // Both hands hold the towel up to the face.
      drop(rear, reach - 1, sleeveShade, shade)
      c.vline(armX, y - 1, 3, sleeve)
      break
    case "raise":
      drop(rear, reach, sleeveShade, shade)
      lift(at.headX + 9, sleeve, hand)
      break
    case "seated":
      drop(rear, reach - 1, sleeveShade, shade)
      edge(2)
      drop(armX, 3, sleeve, hand)
      c.set(armX + 1, y + 3, hand)
      if (look.watch) c.set(armX, y + 2, look.watch)
      if (look.tattoo) c.set(armX, y + 1, "#3f5f86")
      break
    case "apron":
      // Dries the hands on it, one over the other.
      drop(rear, reach - 1, sleeveShade, shade)
      c.vline(near, y + 1, 3, sleeve)
      c.hline(near - 2, y + 4 + beat, 3, sleeve)
      c.rect(near - 4 + beat, y + 4 + beat, 2, 2, hand)
      c.set(near - 3 + beat, y + 6 + beat, shade)
      break
    case "blow":
      // Warm breath into cold hands.
      drop(rear, 2, sleeveShade, shade)
      c.line(near, y + 2, near + 1, y, sleeve)
      c.rect(at.headX + 8, at.headY + 5 - beat, 2, 2, hand)
      c.set(at.headX + 9, at.headY + 7 - beat, shade)
      break
    case "count":
      // On the fingers, so that nothing is left out.
      drop(rear, reach - 1, sleeveShade, shade)
      c.line(near, y + 2, near + 2, y + 1, sleeve)
      c.rect(near + 2, y - 1, 2, 2, hand)
      c.set(near + 2 + beat, y - 2, hand)
      break
    case "fan":
      drop(rear, reach - 1, sleeveShade, shade)
      c.line(armX, y + 1, at.headX + 10, y - 1, sleeve)
      c.rect(at.headX + 10, at.headY + 3 + beat * 2, 1, 3, hand)
      break
    case "hug":
      // Rubs the arms, up and down.
      c.vline(rear, y + 1, 3, shade)
      c.vline(near, y + 1, 3, skin)
      c.hline(at.back, y + 2, look.width, dark(shade))
      c.hline(at.back, y + 3, look.width, skin)
      c.rect(at.back, y + 1 + beat, 1, 2, hand)
      c.rect(at.front, y + 2 - beat, 1, 2, hand)
      break
    case "nose":
      drop(rear, reach, sleeveShade, shade)
      c.line(near, y + 1, near + 1, y - 1, sleeve)
      c.rect(at.headX + 8, at.headY + 4 + beat, 2, 2, hand)
      break
    case "pat":
      // The turban has to sit just so.
      drop(rear, reach - 1, sleeveShade, shade)
      c.line(near, y + 1, near + 2, y - 2, sleeve)
      c.line(near + 2, y - 3, at.headX + 9, at.headY, sleeve)
      c.rect(at.headX + 8, at.headY - 1 - beat, 2, 2, hand)
      break
    case "rub":
      // The palms still sting.
      drop(rear, reach - 1, sleeveShade, shade)
      c.vline(near, y + 1, 2, skin)
      c.hline(near, y + 3, 2, skin)
      c.rect(near + 1 + beat, y + 2, 2, 1, hand)
      c.rect(near + 2 - beat, y + 3, 2, 1, hand)
      break
    case "tap":
      // Short and long, with one finger on the knee.
      drop(rear, reach - 1, sleeveShade, shade)
      c.line(armX, y + 1, armX + 2, y + 3 - beat, sleeve)
      c.rect(armX + 3, y + 3 - beat, 2, 1, hand)
      break
    case "clutch":
      // Both hands press the towel, and what is in it, to the belly.
      drop(rear, 2, sleeveShade, shade)
      c.line(rear, y + 2, armX - 2, y + 3, shade)
      c.rect(armX - 2, y + 1, 5, 5, look.towel[0])
      c.vline(armX - 2, y + 1, 5, look.towel[1])
      c.hline(armX, y + 5, 3, look.towel[1])
      c.vline(armX - 3, y + 1, 2, sleeve)
      c.rect(armX - 1, y + 2, 2, 1, hand)
      c.rect(armX + 1, y + 4, 2, 1, hand)
      break
    case "collar":
      // Pulls the collar up over the chin.
      drop(rear, reach - 1, sleeveShade, shade)
      c.vline(near, y, 3, sleeve)
      c.set(near, y - 1, sleeve)
      break
    case "counter":
      // The near arm goes back while the far one goes forward.
      c.set(near, y + 1, sleeveShade)
      c.set(near + 1, y + 2, shade)
      edge(reach - 1)
      drop(armX - 1, reach - 1, sleeve, hand)
      c.set(armX - 2, y + reach - 1, hand)
      break
    case "cross":
      // The palms go in under the arms, where nobody sees them.
      c.vline(rear, y + 1, 2, shade)
      c.vline(near, y + 1, 2, skin)
      c.rect(at.back, y + 2, look.width, 2, skin)
      c.hline(at.back, y + 4, look.width, dark(shade))
      c.line(at.back + 1, y + 3, at.front - 1, y + 2, dark(shade))
      break
    case "guard":
      // Both hands fly up in front of the chest.
      c.line(rear, y + 2, rear - 1, y, sleeveShade)
      c.set(rear - 1, y - 1, shade)
      c.line(armX, y + 2, armX + 2, y, sleeve)
      c.rect(armX + 2, y - 2, 1, 2, hand)
      break
    case "hair":
      // Every hair back in its place.
      drop(rear, reach - 1, sleeveShade, shade)
      c.line(near, y + 1, near + 2, y - 2, sleeve)
      c.line(near + 2, y - 3, at.headX + 8, at.headY, sleeve)
      c.rect(at.headX + 5, at.headY - 1, 3, 1, hand)
      break
    case "knees":
      drop(rear, reach - 1, sleeveShade, shade)
      // The shoulders come up to the ears.
      c.hline(at.back, y - 1, 2, skin)
      c.hline(at.front - 1, y - 1, 2, skin)
      c.line(armX, y + 1, armX + 3, y + 4, sleeve)
      c.rect(armX + 3, y + 4, 2, 1, hand)
      break
    case "throat":
      drop(rear, reach - 1, sleeveShade, shade)
      c.vline(near, y, 3, sleeve)
      c.hline(at.front - 1, y, 2, hand)
      c.hline(at.front - 2, y - 1, 2, hand)
      break
    case "write":
      // The pen goes to and fro over the page.
      drop(rear, reach, sleeveShade, shade)
      c.hline(near, y + 2, pose === "write" ? 3 : 4, sleeve)
      c.set(near + (pose === "write" ? 3 : 4), y + 2, hand)
      c.line(
        near + (pose === "write" ? 3 : 4),
        y + 3,
        near + (pose === "write" ? 4 : 5),
        y + 1,
        "#e8dcc0",
      )
      break
    case "elbowDown":
      // The elbow is the lowest point, with the fist tucked in above it.
      drop(rear, reach - 1, sleeveShade, shade)
      c.line(near, y + 1, near + 2, y + 5, sleeve)
      c.vline(near + 3, y + 4, 2, sleeve)
      c.line(near + 3, y + 3, near + 1, y, light(skin))
      c.set(near + 1, y, hand)
      break
    case "elbowUp":
      drop(rear, reach - 1, sleeveShade, shade)
      c.line(near, y + 1, near + 3, y - 2, sleeve)
      c.vline(near + 3, y - 1, 2, sleeve)
      c.set(near + 2, y + 1, hand)
      break
    case "stroke":
      c.hline(at.back - 2, y + 2, 2, skin)
      c.hline(at.front + 1, y + 2, 2, skin)
      break
    case "swim":
      c.hline(at.back - 3, y + 1, 3, skin)
      c.hline(at.front + 1, y + 1, 3, skin)
      break
    case "swing":
      drop(rear, reach - 1, sleeveShade, shade)
      c.set(rear - 1, y + reach - 1, shade)
      edge(reach - 1)
      drop(armX, reach - 1, sleeve, hand)
      c.set(armX + 1, y + reach - 1, hand)
      if (look.watch) c.set(armX, y + reach - 2, look.watch)
      break
    case "wipe":
      if (look.extras.includes("roundGlasses")) {
        // Holds them out in front, and rubs one glass and then the other.
        const glass = pose === "wipe1" ? 3 : 0
        drop(rear, 2, sleeveShade, shade)
        c.hline(near, y + 1, 3, sleeve)
        c.rect(near + 3, y - 1, 2, 2, "#cfeaff")
        c.rect(near + 6, y - 1, 2, 2, "#cfeaff")
        c.set(near + 5, y - 1, P.outline)
        c.hline(near + 1, y + 2, 3 + glass, sleeve)
        c.rect(near + 3 + glass, y, 2, 3, look.towelStripe ?? look.towel[0])
        c.set(near + 3 + glass, y + 2, hand)
        break
      }
      drop(rear, reach - 1, sleeveShade, shade)
      c.vline(at.headX + 10, at.headY + 3, y + 2 - at.headY - 3, sleeve)
      c.hline(armX, y + 1, at.headX + 11 - armX, sleeve)
      break
    case "up":
      lift(at.headX - 2, sleeveShade, shade)
      lift(at.headX + 10, sleeve, hand)
      break
  }

  const [towel, towelShade] = look.towel
  if (pose === "windup0" || pose === "windup1") {
    const x = at.headX + 9
    const top = at.headY
    if (pose === "windup0") {
      c.hline(x - 2, top - 5, 6, towel)
      c.vline(x + 4, top - 4, 3, towelShade)
      c.vline(x - 3, top - 4, 2, towel)
      c.hline(x - 2, top - 2, 2, towelShade)
      c.set(x, top - 1, towel)
    } else {
      c.vline(x, top - 5, 5, towel)
      c.hline(x + 1, top - 5, 3, towelShade)
      c.vline(x + 4, top - 4, 3, towel)
      c.set(x - 1, top - 3, towelShade)
    }
  }
  if (pose === "snap") {
    const x = near + (look.belly ? 5 : 4)
    c.hline(x, y + 1, 3, towel)
    c.hline(x + 1, y, 3, towelShade)
    c.set(x + 4, y - 1, P.white)
    c.set(x + 5, y - 2, P.white)
  }
  if (look.hold === "sack" && (arm === "down" || arm === "swing")) {
    c.rect(rear - 6, y - 2, 7, 8, "#a06c3e")
    c.vline(rear - 6, y - 2, 8, "#6b4426")
    c.hline(rear - 5, y + 5, 6, "#6b4426")
    c.hline(rear - 4, y - 1, 2, "#c08a56")
    c.rect(rear - 3, y - 4, 3, 2, "#c08a56")
  }
  if (look.hold === "candle" && (arm === "down" || arm === "swing")) {
    c.vline(near + 1, y + 1, 3, P.white)
    c.set(near + 1, y, P.fireHot)
    c.set(near + 1, y - 1, P.fire)
    c.set(near, y + 3, hand)
  }
}

/** What is over the face, or around the shoulders. */
const cloth = (c: Canvas, look: Look, at: Layout, pose: Pose) => {
  const { back, front, headX, headY, torsoY } = at
  const [towel, fold] = look.towel
  const hand = look.palms ?? light(look.skin[0])
  if (pose === "caught" && look.tell === "collar") {
    const [coat, shade] = look.topColors ?? look.towel
    c.rect(headX, torsoY - 3, 9, 4, coat)
    c.hline(headX, torsoY - 3, 9, look.trim ?? light(coat))
    c.vline(headX, torsoY - 2, 3, shade)
    c.rect(headX + 7, torsoY - 2, 2, 2, hand)
  }
  if (pose === "hide0") {
    // On its way up from the lap.
    c.rect(headX + 3, torsoY - 1, 6, 5, P.white)
    c.vline(headX + 5, torsoY, 4, P.whiteShade)
    c.set(headX + 8, torsoY, hand)
    c.set(headX + 3, torsoY, hand)
  }
  if (pose === "hide" || pose === "hide1") {
    const [linen, shade] = [P.white, P.whiteShade]
    c.rect(headX + 2, headY + 1, 7, 8, linen)
    c.vline(headX + 4, headY + 3, 6, shade)
    c.vline(headX + 7, headY + 2, 6, shade)
    c.rect(headX + 3, headY + 4, 2, 2, hand)
    c.rect(headX + 7, headY + 4, 2, 2, hand)
  }
  if (pose === "wipe" && !look.extras.includes("roundGlasses")) {
    c.rect(headX + 5, headY, 6, 3, towel)
    c.hline(headX + 5, headY + 2, 5, fold)
    c.rect(headX + 9, headY + 1, 2, 2, hand)
  }
  if (look.shawl) {
    const [wool, shade] = look.shawl
    c.rect(back - 1, torsoY, front - back + 3, 3, wool)
    c.hline(back - 2, torsoY + 2, front - back + 5, wool)
    c.hline(back - 2, torsoY + 3, front - back + 5, shade)
    c.vline(front - 1, torsoY + 1, 5, wool)
    c.vline(front, torsoY + 1, 5, shade)
    for (let x = back - 2; x <= front + 2; x += 2) c.set(x, torsoY + 4, wool)
  }
}

/** Bends someone forward from the towel up, or back. */
const bent = (c: Canvas, at: Layout, way: -1 | 1 = 1) => {
  const out = new Canvas(c.width, c.height)
  const rows = at.towelY - at.headY
  for (let y = 0; y < c.height; y++) {
    const up = at.towelY - y
    const by = up <= 0 ? 0 : Math.min(4, Math.ceil((up / rows) * 4))
    out.blit(c.crop(0, y, c.width, 1), by * way, y + (by > 2 ? 1 : 0))
  }
  return out
}

export const drawPerson = (look: Look, pose: Pose) => {
  const { legs, mood } = RIGS[pose]
  const at = layout(look, pose)
  const c = new Canvas(PERSON_W, PERSON_H)
  if (pose === "robbed") look = { ...look, paper: false }
  if (legs === "asleep") {
    const belly = (look.belly ?? 0) - (pose === "sleep1" ? 1 : 0)
    sleepingBody(c, { ...look, belly }, at)
    sleepingHead(c, look, at, mood)
    return withOutline(c)
  }
  if (legs === "lying") {
    lyingBody(c, look, at)
    apron(c, look, at, legs)
  } else {
    if (legs !== "swim") lowerBody(c, look, at, legs)
    torso(c, look, at)
    apron(c, look, at, legs)
    arms(c, look, at, pose)
  }
  const up = new Canvas(PERSON_W, PERSON_H)
  const away = pose === "caught" && look.tell === "throat"
  const polishing = pose === "wipe" || pose === "wipe1"
  const bared = polishing
    ? {
        ...look,
        extras: look.extras.filter((extra) => extra !== "roundGlasses"),
      }
    : look
  head(up, bared, at, mood)
  // Hats sit over hair and brows, but beards and glasses sit over both.
  hat(up, bared, at)
  face(up, bared, at, mood)
  if (pose === "fog")
    for (const x of [3, 6])
      up.rect(at.headX + x, at.headY + 2, 2, 2, P.whiteShade)
  // A head that looks away turns around its own middle.
  if (away) c.blit(up.mirrored(), at.headX * 2 + 8 - PERSON_W, 0)
  else c.blit(up, 0, 0)
  cloth(c, look, at, pose)
  if (pose === "slip") return withOutline(bent(c, at, -1))
  const bows = ["bow", "lean", "write", "write1"].includes(pose)
  return withOutline(bows ? bent(c, at) : c)
}

const layer = (draw: (c: Canvas) => void) => {
  const c = new Canvas(PERSON_W, PERSON_H)
  draw(c)
  return c
}

/**
 * What a close portrait is made of, one layer at a time and without outlines:
 * a face with nothing on it yet, what is on the head, and what is below it.
 */
export const bust = (look: Look) => {
  const at = layout(look, "stand")
  return {
    body: layer((c) => {
      lowerBody(c, look, at, RIGS.stand.legs)
      torso(c, look, at)
      apron(c, look, at, RIGS.stand.legs)
      arms(c, look, at, "stand")
      if (look.extras.includes("scarf"))
        face(c, { ...look, extras: ["scarf"] }, at, "calm")
    }),
    hat: layer((c) => hat(c, look, at)),
  }
}

export const headAt = (look: Look, pose: Pose) => {
  const { headX, headY } = layout(look, pose)
  return { x: headX, y: headY }
}

/** Those who are in the night, and not only in the old game. */
export const NIGHT = [
  "agda",
  "tommy",
  "elseMarie",
  "kallfors",
  "keeper",
  "kling",
  "kullberg",
  "pertti",
  "vivi",
]

const RESTLESS = NIGHT.filter((name) => name !== "tommy")

/** Poses that only some have a use for, which keeps the atlas small. */
const ONLY: Partial<Record<Pose, readonly string[]>> = {
  bow: ["kallfors"],
  braced: [],
  caught: ["agda", "elseMarie", "kallfors", "kullberg", "pertti", "vivi"],
  climb0: ["agda", "elseMarie"],
  climb1: ["agda", "elseMarie"],
  cower: ["kallfors"],
  crouch: NIGHT,
  doze: ["agda", "kullberg", "vivi"],
  doze1: ["agda", "vivi"],
  elbow0: ["agda"],
  elbow1: ["agda"],
  // Kallfors runs too, but only without his clogs.
  flee0: [],
  flee1: [],
  fog: ["tommy"],
  hide: [],
  hide0: [],
  hide1: [],
  hit: [],
  idle: RESTLESS.filter((name) => name !== "keeper" && name !== "kling"),
  idle1: RESTLESS.filter((name) => name !== "keeper" && name !== "kling"),
  lean: [],
  leap: ["agda"],
  push0: [],
  push1: [],
  reach: ["keeper"],
  rest: ["tommy"],
  robbed: ["kullberg"],
  scoop: ["keeper", "kling"],
  sit1: NIGHT,
  sleep: ["kullberg", "pertti"],
  sleep1: ["kullberg", "pertti"],
  slip: [],
  snap: [],
  stand1: NIGHT,
  startle: ["agda", "elseMarie", "kallfors", "kullberg", "pertti", "vivi"],
  stir: RESTLESS,
  stir1: RESTLESS,
  strain: ["kallfors"],
  swim1: ["agda"],
  tuck: ["agda"],
  walk2: NIGHT,
  wipe: ["tommy", "kullberg"],
  wipe1: ["tommy"],
  write: ["kallfors"],
  write1: ["kallfors"],
}

/** What goes with a pose in another outfit, so that it moves as well. */
const ALONG: Partial<Record<Pose, readonly Pose[]>> = {
  sit: ["sit1", "crouch", "idle", "idle1"],
  stand: ["stand1", "stir", "stir1"],
  walk0: ["walk2"],
}

const frame = (name: string, look: Look, pose: Pose): Frame => ({
  canvas: drawPerson(look, pose),
  head: headAt(look, pose),
  name: `${name}_${pose}`,
})

export const peopleFrames = (): Frame[] => [
  ...Object.entries(LOOKS).flatMap(([name, look]) =>
    POSES.filter((pose) => ONLY[pose]?.includes(name) ?? true).map((pose) =>
      frame(name, look, pose),
    ),
  ),
  ...Object.entries(CHANGES).flatMap(([name, { look, poses }]) =>
    [...new Set(poses.flatMap((pose) => [pose, ...(ALONG[pose] ?? [])]))].map(
      (pose) => frame(name, look, pose),
    ),
  ),
]
