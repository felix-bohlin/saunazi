import { lessMotion } from "./motion.ts"
import Phaser from "phaser"
import { Act, type Body, type Cue } from "./acting.ts"
import {
  BUCKET,
  DEEP_Y,
  DOOR,
  ELSEWHERE,
  FIRE,
  INTERIOR_LAMP,
  LOWER_BENCH_X,
  SEAT_Y,
  SPOT,
  STONES,
} from "./scenery.ts"
import { asset } from "./asset.ts"
import { Ambient, type Layer, type Visitor } from "./ambient.ts"
import { Breath } from "./breath.ts"
import type { BridgeState } from "./bridge.ts"
import { drownedAt, nibblesAt, nibbling, type Nibble } from "./drowned.ts"
import { iceStrips, type IceState } from "./ice.ts"
import { FLOOR_Y, HEIGHT, WIDTH } from "./layout.ts"
import { headAt } from "./people.ts"
import { crackle, sfx, shelter } from "./sound.ts"
import { drawShed, PASSING, pressed, type Outside } from "./shed.ts"
import { FROST, Spray, WATER, type Burst } from "./spray.ts"
import { shine, stars } from "./stars.ts"
import { nearestFree, stepAll, Walker, type Point } from "./walker.ts"
import { BEYOND, CLOSE_ZOOM, View, ZOOM } from "./view.ts"
import {
  SHED_ROOF,
  snowCaps,
  underRoof,
  weatherAt,
  type Weather,
} from "./weather.ts"

export const ATLAS = "sprites"
/** The faces beside the lines, see `faceAt`. */
export const FACES = "faces"
export type Cast =
  | "agda"
  | "tommy"
  | "kallfors"
  | "elseMarie"
  | "keeper"
  | "kullberg"
  | "kling"
  | "pertti"
  | "vivi"

export type Pose =
  | "bow"
  | "braced"
  | "caught"
  | "climb0"
  | "climb1"
  | "cower"
  | "crouch"
  | "doze"
  | "down"
  | "drink"
  | "elbow0"
  | "elbow1"
  | "flee0"
  | "flee1"
  | "fog"
  | "hide"
  | "hide0"
  | "hit"
  | "idle"
  | "lean"
  | "leap"
  | "reach"
  | "rest"
  | "robbed"
  | "scoop"
  | "sit"
  | "sleep"
  | "slip"
  | "stand"
  | "startle"
  | "stir"
  | "strain"
  | "swim"
  | "tuck"
  | "walk0"
  | "walk1"
  | "walk2"
  | "wipe"
  | "work"
  | "write"

/**
 * What someone has changed into. Kallfors leaves in a "blanket" or a "coat",
 * Bullberg goes "bare" or in a "sack" for want of a towel, and Vivi has a
 * "shawl" on, or is "teary". They only have the poses they need.
 */
export type Outfit = "bare" | "blanket" | "coat" | "sack" | "shawl" | "teary"

/** What someone has in their hands. */
export type Held =
  | "book"
  | "bucket"
  | "bucket_tipped"
  | "bun"
  | "cuffs"
  | "knitting"
  | "ladle"
  | "lamp"
  | "lantern"
  | "pad"
  | "paper"
  | "scarf"
  | "scraper"
  | "thermos"
  | "towel"

/** What someone has put down. */
type Thing = "blanket" | "coin_1" | "held_bun" | "held_scarf" | "held_thermos"

/**
 * Where Kallfors has his clogs: on his feet, or by the door while he is in the
 * sauna. Early in the evening Gunde takes one of them, and the keeper takes it
 * back. By morning they are in the rack, or under the swan.
 */
export type Clogs = "beak" | "keeper" | "rack" | "swan" | "worn"

/** One of them is gone, and he stands on the other. */
const ROBBED: Clogs[] = ["beak", "keeper"]

/** Where the tip of Gunde's beak is, from between his feet. */
const BEAK_AT: Partial<Record<Swanning, Point>> = {
  bite: { x: 20, y: 6 },
  fly: { x: 20, y: 7 },
  won: { x: 12, y: 19 },
}

export type { Point }

const DEPTH = {
  /** In front of the ice, but behind the swan. */
  acting: 5.03,
  body: 6,
  bench: 3,
  deep: -4.79,
  hut: -4.5,
  lower: 4,
  marker: 9,
  moving: 4.5,
  night: 20,
  props: 1,
  sky: -9.5,
  upper: 2,
  water: 5,
}

/** In front of what each kind of visitor is in front of. */
const LAYERS: Record<Layer, number> = {
  deep: DEPTH.deep + 0.02,
  ice: DEPTH.water + 0.12,
  roof: -4.4,
  sky: DEPTH.sky + 0.1,
  // Behind the hut, but in front of the city.
  yard: -4.65,
}

/** How much of its speed time keeps in slow motion. */
const SLOW = 0.24
/** How much room someone needs so as not to stand in front of another. */
const ELBOW_ROOM = 14
/** Those on the upper bench sit high enough to be seen over a shoulder. */
const LEG_ROOM = 8
/** Someone asleep on their back takes up more of the bench. */
const BED_ROOM = 20
const SHADE_X = 246
/** It hangs beside the lockers of the changing room. */
const BELL = { x: 285, y: 104 }
/** Those who swim under the ice: how far, how fast and from where. */
const SHOAL = [
  { frame: "perch", from: 0.3, roam: 210, speed: 7, y: 211 },
  { frame: "perch", from: 0.35, roam: 210, speed: 7, y: 216 },
  { frame: "perch", from: 0.39, roam: 210, speed: 7, y: 209 },
  { frame: "perch", from: 0.43, roam: 210, speed: 7, y: 214 },
  { frame: "pike", from: 0.7, roam: 290, speed: 4, y: 228 },
] as const
const SHOAL_X = { perch: 54, pike: 40 }
/** The funnel of the steamer that is stuck at the bridge. */
const FUNNEL = { x: 237, y: 93 }
/** How far under the ice Tommy comes up from, and how long it takes him. */
const RISE = { deep: 24, s: 2.2 }
/** The swan keeps to the water between the sauna and the ladder. */
const SWAN_X = 194
const SWAN_ROAM = 14
const SWAN_Y = 168
/** How long he flaps, in seconds, and the wings up, out, down and out again. */
const FLAP = 1.3
const WINGBEAT = [0, 1, 2, 1]

/**
 * What Gunde does when it is his turn: draws himself up, gathers himself,
 * flies, bites, and has won. Swimming is what he does the rest of the time.
 */
export type Swanning = "bite" | "coil" | "fly" | "swim" | "threat" | "won"

/** Which pictures each of it is, and how many of them a second. */
const SWANNING: Record<
  Exclude<Swanning, "swim">,
  { fps: number; frames: readonly number[] }
> = {
  bite: { fps: 14, frames: WINGBEAT },
  coil: { fps: 1, frames: [0] },
  fly: { fps: 14, frames: WINGBEAT },
  threat: { fps: 5, frames: [0, 1] },
  won: { fps: 9, frames: WINGBEAT },
}
const SHADE_ZOOM = 6
/** How much of the woodshed has to be in view, from top to bottom. */
const SHED_ROOM = 90
/** How long he takes to fold a pair of glasses, and to turn his head. */
const FOLDS = 1.9
const TURNS = 0.8

export type Shade = "empty" | "folded" | "open" | "turned" | "watching"
/** With nothing in his hands, as he is before the story gets that far. */
const BARE: Shade[] = ["empty", "watching"]

/** How a place is drawn: what is behind people, and what is in front. */
const PLACES = {
  bay: ["place_bay"],
  ice: ["place_ice"],
  office: ["place_office", "place_office_front"],
  salon: ["place_salon", "place_salon_front"],
  station: ["place_station", "place_station_front"],
} as const

export type Elsewhere = keyof typeof PLACES

/** What people travel by. `inside` is what is seen behind them. */
const RIDES = {
  boat: { frame: "rowboat", inside: null },
  train: { frame: "carriage", inside: "carriage_inside" },
} as const

type Shown = Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle

type Ride = {
  aboard: Cast[]
  images: Phaser.GameObjects.Image[]
  oar: Phaser.GameObjects.Image | null
  /** How far it has left to go, how fast it goes and how fast it can. */
  left: number
  speed: number
  top: number
}

/** How dark it gets. In the "dusk" of a memory, people can be made out. */
const DARKNESS = { black: 1, blackout: 0.96, city: 0.9, dusk: 0.62, none: 0 }

/** A blink of the light across the bay, the dark after it, and the rest. */
const SIGNAL = { off: 0.4, on: 0.8, rest: 0.9 }

const SNOWFLAKES = 46
/** The most of them in the air at once, in the worst of the night. */
const SNOWSTORM = 560
/** The piece of sky they are spread over, which is more than is ever seen. */
const SNOWSCAPE = { h: 320, w: 420 }

const blend = (from: number, to: number, part: number) =>
  from + (to - from) * part

/** Where something is that comes back in on the other side. */
const wrap = (at: number, size: number, from: number) =>
  from + ((((at - from) % size) + size) % size)

class Actor extends Walker {
  held: { image: Phaser.GameObjects.Image; what: Held } | null = null
  outfit: Outfit | "" = ""
  /** How high they are in the air, and the edge that hides what is below it. */
  lift = 0
  clip: number | null = null
  /** How long they go on dripping, in seconds. */
  wet = 0
  /** How long until they have pulled themselves together, in seconds. */
  shaken = 0
  /** Which breath they are on, so that each is only seen once. */
  breaths = 0
  private act: Act<Pose> | null = null

  constructor(
    readonly look: Cast,
    readonly image: Phaser.GameObjects.Image,
    at: Point,
    public pose: Pose,
  ) {
    super(at)
  }

  get acting() {
    return !!this.act && !this.act.over
  }

  perform(cues: Cue<Pose>[]) {
    this.stop()
    return new Promise<void>((resolve) => {
      this.act = new Act<Pose>(this, cues, resolve)
    })
  }

  play(dt: number) {
    this.act?.step(dt)
  }

  /** Cuts short what they are doing, and leaves them where it would end. */
  rest() {
    this.act?.stop()
    this.act = null
  }

  override stop() {
    this.rest()
    super.stop()
  }
}

/** Something that flies through the air by itself, such as a coin. */
type Flight = {
  arc: number
  done: () => void
  frames: string[]
  from: Point
  image: Phaser.GameObjects.Image
  s: number
  t: number
  to: Point
}

/** The walk: a foot forward, past each other, the other foot, and past. */
const WALK = [0, 1, 2, 1] as const
/** Where a hand is in some poses, from the feet: how far out and how high. */
const HANDS: Partial<Record<Pose, readonly [number, number]>> = {
  reach: [9, 23],
  scoop: [9, 9],
}
/** How near the door someone on foot has to be for it to be open. */
const DOORWAY = 12

/** How long each needle takes, in seconds, and when Agda counts instead. */
const STITCH = 0.17
const COUNTS = 0.2
/** How often someone who has nothing to do gets restless, and for how long. */
const RESTLESS = { every: 11, s: 2.6 }
/** Pertti's finger keeps the code going: short, short, long. */
const CODE = [1, 0, 1, 0, 1, 1, 1, 0, 0, 0]
/** The hut on the deck, where the cold does not get in. */
const HUT = { left: 279, right: 361 }
/** The places away from the sauna that are out in the cold. */
const OUTDOORS: Elsewhere[] = ["bay", "ice"]

/** Tommy's glasses fog over, and he wipes them, as often as this. */
const POLISH = { every: 15, fog: 2.4, wipe: 2.2 }

const SEATED: Pose[] = [
  "caught",
  "doze",
  "down",
  "drink",
  "fog",
  "hide",
  "hide0",
  "idle",
  "lean",
  "rest",
  "sit",
  "startle",
  "strain",
  "wipe",
]

/** How high the ice climbs over a towel that freezes to the deck. */
const RIME = [1, 2, 2, 3, 4, 3, 5, 4, 3, 5, 4, 3, 3, 4, 2, 2, 1]

/** The runs of a magnifying glass, as x, y and width. */
const LENS = [
  [1, 0, 5],
  [0, 1, 2],
  [5, 1, 2],
  [0, 2, 1],
  [6, 2, 1],
  [0, 3, 1],
  [6, 3, 1],
  [0, 4, 1],
  [6, 4, 1],
  [0, 5, 2],
  [5, 5, 2],
  [1, 6, 6],
  [6, 7, 2],
  [7, 8, 2],
] as const

const isSeated = ({ pose }: Actor) => SEATED.includes(pose)

/**
 * How far down someone is drawn when they sit. Their feet are the lowest part
 * of the picture, and hang over the edge so that they rest on the seat itself.
 * On the floor there is less room for that.
 */
const sinks = (actor: Actor) =>
  !isSeated(actor) || actor.walking ? 0 : actor.y < FLOOR_Y ? 2 : 1

const isAsleep = ({ pose, walking }: Actor) =>
  !walking && (pose === "doze" || pose === "sleep")

const isInside = ({ x }: Actor) => x < DOOR.x

/** How long a sleeper takes to breathe in and out, in seconds. */
const BREATH = 3.2
/** A z, a pixel at a time. */
const LETTER_Z = [
  [0, 0],
  [1, 0],
  [2, 0],
  [3, 0],
  [2, 1],
  [1, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 3],
] as const

/** A number that is each person's own, so that no two move together. */
const own = ({ look }: Actor) => look.length * 1.7 + look.charCodeAt(0) * 0.31

const sits = (actor: Actor) =>
  actor.x < 190 && !actor.walking && isSeated(actor)

/** How near someone has to stand to share the light of the lantern. */
const BESIDE = 20

/** Where someone's head is, or the air above it, for each way to rest. */
const above = (actor: Actor, seated: number, standing: number, lying: number) =>
  actor.pose === "sleep"
    ? { x: actor.x + (actor.flip ? -8 : 8), y: actor.y - lying }
    : {
        x: actor.x,
        y: actor.y + sinks(actor) - (isSeated(actor) ? seated : standing),
      }

/** What the view looks at when it is close to someone. */
const faceOf = (actor: Actor) => above(actor, 10, 18, 5)

/** Where the parts of a print are, from its middle and forward. */
const TREADS = {
  bare: [
    [-2, 1],
    [0, 2],
  ],
  clog: [
    [-2, 1],
    [0, 3],
  ],
} as const

type Print = {
  age: number
  clog: boolean
  flip: boolean
  /** Which way the toes point. */
  way: 1 | -1
  x: number
  /** Whose it is, until they have come far enough to leave it. */
  yet: Cast | null
}

export type Pick =
  | { kind: "actor"; id: Cast | "gunde" }
  | { kind: "hotspot" }
  | null

export class LadlesScene extends Phaser.Scene {
  ready: () => void = () => {}
  speaker: Cast | null = null
  /** Whom to mark as someone to look at, while the player learns to. */
  sights: (Cast | "gunde")[] = []
  /** Whether it is too dark to see who is there. */
  private pitchDark = false
  /** Whether they are still speaking, so that their mouth moves. */
  talking = false
  private readonly spray = new Spray()
  private sprayLayer!: Phaser.GameObjects.Graphics
  private readonly breath = new Breath()
  private breathLayer!: Phaser.GameObjects.Graphics
  private place: Elsewhere | null = null
  private readonly ambient = new Ambient()
  private visitors: Phaser.GameObjects.Image[] = []
  /** Whether it is dark, and there is something to listen for. */
  private hushed = false
  /** Whether there is only the light of the lantern to see by. */
  private byLantern = false
  private readonly stars = stars()
  private starLayer!: Phaser.GameObjects.Graphics
  private starsDrawn = -1
  private ripples!: Phaser.GameObjects.Graphics
  private flights: Flight[] = []
  private floating: Phaser.GameObjects.Image | null = null
  private bell!: Phaser.GameObjects.Image
  private rung = 0
  private jolt = 0
  /** Whether the keeper's scraper takes the prints it comes to. */
  private scraping = false
  private doorHeld = false
  private doorway = 0
  /** Who the view has moved in on. */
  closeUp: Cast | null = null
  private actors = new Map<Cast, Actor>()
  private deckLamp!: Phaser.GameObjects.Image
  private fire!: Phaser.GameObjects.Image
  private listening = false
  private stride = 0
  private shadow: { fold: number; pose: Shade; turn: number } | null = null
  private shade!: Phaser.GameObjects.Graphics
  private shadeGlow!: Phaser.GameObjects.Graphics
  /** The woodshed from inside, and who goes by on the other side of it. */
  private shed!: Phaser.GameObjects.Container
  private shedWall!: Phaser.GameObjects.Graphics
  private outside: { at: Outside; s: number; to: Outside } | null = null
  /** In front of all of it, for when the view fades to black. */
  private curtain!: Phaser.GameObjects.Rectangle
  private veiling = { seconds: 1, to: 0 }
  private glasses!: Phaser.GameObjects.Graphics
  private hotspot: Point | null = null
  private ice!: Phaser.GameObjects.Graphics
  private iceState: IceState = "whole"
  /** What the ice was last drawn as. It is only drawn again if it changes. */
  private iceDrawn = ""
  private bridge: BridgeState = "closed"
  private land!: Phaser.GameObjects.Image
  private smoke!: Phaser.GameObjects.Graphics
  private lit = false
  private markers!: Phaser.GameObjects.Graphics
  private prints: Print[] = []
  private trampling = false
  private printLayer!: Phaser.GameObjects.Graphics
  private stones!: Phaser.GameObjects.Image
  private swan!: Phaser.GameObjects.Image
  private swanHiss = 0
  private swanFlap = 0
  /** How long he has been swimming about, which says where he is. */
  private swanSwum = 0
  private swanTarget: number | null = null
  /** Which way he looks once he is there, if it matters. */
  private swanFaces: "left" | "right" | null = null
  private swanAct: Act<Swanning> | null = null
  private readonly swanBody: Body<Swanning> = {
    clip: null,
    flip: false,
    lift: 0,
    pose: "swim",
    x: SWAN_X,
    y: SWAN_Y,
  }
  /** Where he was last in the water, which is where it stays open. */
  private poolX = SWAN_X
  private drowned!: Phaser.GameObjects.Image
  /** How far up Tommy has come, from 0 to 1, or nothing if he is not there. */
  private risen: number | null = null
  private hour = "16:00"
  private sweat: Phaser.GameObjects.Image[] = []
  private heat = 0
  private haze!: Phaser.GameObjects.Rectangle
  private props!: Phaser.GameObjects.Graphics
  private towel: Point | null = null
  private clogs: Clogs = "worn"
  private clogPair!: Phaser.GameObjects.Image
  private door!: Phaser.GameObjects.Image
  private snores!: Phaser.GameObjects.Graphics
  private lids!: Phaser.GameObjects.Graphics
  /** How each picture shuts its eyes, or nothing if it cannot. */
  private skins = new Map<string, { row: number; skin: number } | null>()
  private things: Phaser.GameObjects.Image[] = []
  private hatch = false
  /** How far up the hatch is, from 0 to 1. */
  private hatchAt = 0
  private frost: { grown: number; x: number } | null = null
  private rime!: Phaser.GameObjects.Graphics
  private switchBox!: Phaser.GameObjects.Graphics
  private switchOn = true
  private cityLights!: Phaser.GameObjects.Image
  private cityAbove!: Phaser.GameObjects.Image
  private cityGlow!: Phaser.Textures.DynamicTexture
  private fish: Phaser.GameObjects.Image[] = []
  private night!: Phaser.GameObjects.Rectangle
  private blueLamp!: Phaser.GameObjects.Image
  /** How many times the light across the bay blinks before it rests. */
  private signal: { blinks: number; since: number } | null = null
  private ember!: Phaser.GameObjects.Image
  /** Time stands still in the scene, except through `advance`. */
  frozen = false
  /** How fast time goes, where 1 is as usual and less is slow motion. */
  private pace = 1
  /** How many times faster everyone moves, for who skips ahead. */
  haste = 1
  /** The view is a film's: in the middle of the screen, with nothing below. */
  private filming = false
  private sets: Phaser.GameObjects.Image[] = []
  private ride: Ride | null = null
  private snow!: Phaser.GameObjects.Graphics
  private snowing = false
  private duskSky: Shown[] = []
  private lightSky: Shown[] = []
  /** The snow that lies on the roofs. */
  private caps!: Phaser.GameObjects.Graphics
  private weather = weatherAt("16:00")
  /** What the weather is on its way to. */
  private forecast = this.weather
  private weatherDrawn = ""
  /** Where to look. The camera only shows what it says, once a frame. */
  readonly view = new View(() => {
    const keeper = this.actors.get("keeper")
    return {
      away: this.place !== null,
      face: this.nearFace,
      filming: this.filming,
      height: this.scale.height,
      keeper: keeper ?? null,
      still: lessMotion(),
      width: this.scale.width,
    }
  })
  private skew = 0
  private time0 = 0

  constructor() {
    super("ladles")
  }

  preload() {
    this.load.atlas(ATLAS, asset("sprites.png"), asset("sprites.json"))
    this.load.image(FACES, asset("faces.png"))
  }

  create() {
    const image = (x: number, y: number, frame: string, depth: number) =>
      this.add.image(x, y, ATLAS, frame).setOrigin(0, 0).setDepth(depth)
    const sky = (frame: string, over: number, depth: number) => [
      this.add
        .rectangle(0, -BEYOND, WIDTH, BEYOND, over)
        .setOrigin(0, 0)
        .setDepth(depth),
      image(0, 0, frame, depth),
    ]
    sky("sky_night", 0x080c1c, -10)
    // The day lies over the night, and shows as much of itself as there is.
    this.duskSky = sky("sky_evening", 0x18213d, -9.9)
    this.lightSky = sky("sky_first", 0x0c1226, -9.8)
    this.starLayer = this.add.graphics().setDepth(DEPTH.sky)
    this.land = image(0, 0, "land_dusk", -5).setTint(0xb8c0e0)
    this.smoke = this.add.graphics().setDepth(-4.78)
    this.add
      .rectangle(0, HEIGHT, WIDTH, BEYOND, 0x070b1a)
      .setOrigin(0, 0)
      .setDepth(-5)
    this.cityLights = image(0, 0, "lights", -4.8).setAlpha(0.55)
    image(0, DEEP_Y, "deep", DEPTH.deep)
    this.fish = SHOAL.map(({ frame }) =>
      this.add.image(0, 0, ATLAS, `${frame}_0`).setDepth(DEPTH.deep + 0.01),
    )
    this.add.image(113, 115.5, ATLAS, "interior").setDepth(-4.7)
    this.add
      .image(INTERIOR_LAMP.x, INTERIOR_LAMP.y, ATLAS, "glow_lamp")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2)
      .setAlpha(0.3)
    this.stones = this.add
      .image(STONES.x, STONES.y, ATLAS, "glow_stones")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
    this.fire = this.add
      .image(FIRE.x, FIRE.y, ATLAS, "fire_0")
      .setOrigin(0, 0)
      .setDepth(DEPTH.props)
      .setVisible(false)
    this.add
      .image(BUCKET.x, BUCKET.y, ATLAS, "bucket_full")
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.props)
    this.door = this.add
      .image(DOOR.x, DOOR.y, ATLAS, "door_closed")
      .setOrigin(0, 0)
      .setDepth(DEPTH.props)
    this.add
      .image(LOWER_BENCH_X, SEAT_Y[0], ATLAS, "bench_front")
      .setOrigin(0, 0)
      .setDepth(DEPTH.bench)
    this.drawWoodshed()
    this.drawHut()
    this.add
      .image(SPOT.agdaCrate.x, FLOOR_Y, ATLAS, "crate_0")
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.props)
    this.caps = this.add.graphics().setDepth(DEPTH.hut + 0.05)
    this.drawLampPost()
    this.ice = this.add.graphics().setDepth(DEPTH.water)
    this.printLayer = this.add.graphics().setDepth(DEPTH.props + 0.5)
    this.ripples = this.add.graphics().setDepth(DEPTH.water - 0.06)
    this.breathLayer = this.add.graphics().setDepth(DEPTH.water + 0.3)
    this.sprayLayer = this.add.graphics().setDepth(DEPTH.water + 0.2)
    this.bell = this.add
      .image(BELL.x, BELL.y, ATLAS, "bell_1")
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.props)
    this.glasses = this.add.graphics().setDepth(DEPTH.water + 0.1)
    this.swan = this.add
      .image(SWAN_X, SWAN_Y, ATLAS, "swan_0")
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.water + 0.05)
    // In front of the ladder, and behind the ice.
    this.drowned = this.add
      .image(0, 0, ATLAS, "drowned_afloat")
      .setDepth(DEPTH.water - 0.07)
      .setVisible(false)
    this.props = this.add.graphics().setDepth(DEPTH.props + 0.6)
    this.rime = this.add.graphics().setDepth(DEPTH.acting + 0.005)
    this.haze = this.add
      .rectangle(40, 81, 146, 69, 0xf4f1e8)
      .setOrigin(0, 0)
      .setDepth(DEPTH.lower + 0.45)
      .setAlpha(0)
    // They show the way in the dark too.
    this.markers = this.add.graphics().setDepth(DEPTH.night + 2)
    this.snores = this.add.graphics().setDepth(DEPTH.marker - 0.1)
    this.lids = this.add.graphics().setDepth(DEPTH.marker - 0.1)
    this.clogPair = this.add
      .image(0, 0, ATLAS, "clogs")
      .setOrigin(0.5, 1)
      .setVisible(false)
    this.night = this.add
      .rectangle(0, -BEYOND, WIDTH, HEIGHT + BEYOND * 2, 0x020308)
      .setOrigin(0, 0)
      .setDepth(DEPTH.night)
      .setVisible(false)
    this.cityGlow = this.textures.addDynamicTexture("city", WIDTH, FLOOR_Y)!
    this.cityAbove = this.add
      .image(0, 0, this.cityGlow)
      .setOrigin(0, 0)
      .setDepth(21)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false)
    this.blueLamp = this.add
      .image(SPOT.agdaCorner.x, 132, ATLAS, "glow_blue")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(21)
      .setVisible(false)
    this.ember = this.add
      .image(FIRE.x + 6, FIRE.y + 4, ATLAS, "glow_lamp")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xff7a2a)
      .setScale(0.6)
      .setAlpha(0.35)
      .setDepth(21)
      .setVisible(false)
    this.shadeGlow = this.add.graphics().setDepth(21).setVisible(false)
    for (let radius = 12; radius <= 44; radius += 4)
      this.shadeGlow
        .fillStyle(0x4f86d8, 0.045)
        .fillCircle(SHADE_X, FLOOR_Y - 18, radius)
    this.shade = this.add.graphics().setDepth(22)
    this.shedWall = this.add.graphics()
    this.shed = this.add
      .container(0, 0, [
        this.shedWall,
        this.add
          .image(SPOT.woodshed.x + 23, FLOOR_Y + 9, ATLAS, "woodpile_4")
          .setOrigin(0.5, 1)
          .setTint(0x2a3452),
        this.add
          .image(SPOT.woodshed.x - 16, FLOOR_Y + 12, ATLAS, "keeper_crouch")
          .setOrigin(0.5, 1)
          .setTint(0x46557c),
      ])
      .setDepth(22)
      .setVisible(false)
    this.curtain = this.add
      .rectangle(0, -BEYOND, WIDTH, HEIGHT + BEYOND * 2, 0x020308)
      .setOrigin(0, 0)
      .setDepth(23)
      .setAlpha(0)
    this.snow = this.add.graphics().setDepth(DEPTH.marker)
    this.ready()
  }

  private drawWoodshed() {
    const g = this.add.graphics().setDepth(-4.6)
    g.fillStyle(0x4c3220).fillRect(198, 114, 30, 36)
    for (let x = 200; x < 228; x += 4)
      g.fillStyle(0x3c2618).fillRect(x, 114, 1, 36)
    const { eaves, from, to, top } = SHED_ROOF
    for (let x = from; x <= to; x++) {
      const y = top(x)
      g.fillStyle(x % 3 ? 0x87bca8 : 0x7bae9b).fillRect(x, y, 1, eaves)
      g.fillStyle(0xa8d8c4).fillRect(x, y, 1, 1)
      g.fillStyle(0x6f9f8f).fillRect(x, y + eaves - 1, 1, 1)
      // The shade it casts on the wall.
      if (x >= 198 && x < 228)
        g.fillStyle(0x2a1c12).fillRect(x, y + eaves, 1, 1)
    }
    this.add
      .image(213, FLOOR_Y, ATLAS, "woodpile_4")
      .setOrigin(0.5, 1)
      .setDepth(-4.55)
    this.switchBox = this.add.graphics().setDepth(-4.5)
    this.drawSwitch()
  }

  private drawSwitch() {
    const g = this.switchBox.clear()
    g.fillStyle(0x26272f).fillRect(219, 121, 6, 8)
    g.fillStyle(0x5a5c6a).fillRect(220, 122, 4, 6)
    g.fillStyle(this.switchOn ? 0xd9a43c : 0x9c6f22).fillRect(
      221,
      this.switchOn ? 122 : 125,
      2,
      3,
    )
  }

  private drawHut() {
    const g = this.add.graphics().setDepth(DEPTH.hut)
    g.fillStyle(0x9c6438).fillRect(278, 100, 84, 50)
    for (let x = 280; x < 362; x += 5)
      g.fillStyle(0x86532e).fillRect(x, 100, 1, 50)
    g.fillStyle(0x6e4226).fillRect(278, 100, 84, 3)
    g.fillStyle(0x7f9c84).fillRect(276, 98, 4, 52).fillRect(360, 98, 4, 52)
    g.fillStyle(0x87bca8).fillRect(272, 92, 96, 7)
    g.fillStyle(0xa8d8c4).fillRect(272, 92, 96, 2)
    for (let index = 0; index < 8; index++) {
      const x = 290 + (index % 4) * 7
      const y = index < 4 ? 108 : 124
      g.fillStyle(0x4c3220).fillRect(x, y, 6, 15)
      g.fillStyle(0x6e4a2e).fillRect(x + 1, y + 1, 4, 13)
      g.fillStyle(0xd9a43c).fillRect(x + 3, y + 3, 1, 1)
    }
    g.fillStyle(0x4c3220).fillRect(319, 110, 8, 10)
    for (let index = 0; index < 4; index++)
      g.fillStyle(0xd9a43c).fillRect(320 + index * 2, 112, 1, 2)
    g.fillStyle(0x6e4226).fillRect(296, 141, 34, 3)
    g.fillStyle(0x4c3220).fillRect(298, 144, 2, 6).fillRect(326, 144, 2, 6)
    g.fillStyle(0x6e4226).fillRect(342, 134, 16, 2)
    g.fillStyle(0x4c3220).fillRect(344, 136, 2, 14).fillRect(354, 136, 2, 14)
    g.fillStyle(0xf4f1e8).fillRect(346, 132, 7, 2)
    g.fillStyle(0x2b3d66).fillRect(346, 131, 7, 1)
    g.fillStyle(0x253050).fillRect(330, 108, 14, 10)
    g.fillStyle(0x34466f).fillRect(331, 109, 12, 8)
    g.fillStyle(0x9c6438).fillRect(336, 109, 1, 8)
    g.fillStyle(0x26272f).fillRect(334, 103, 7, 1)
    g.fillStyle(0xffe0a0).fillRect(335, 104, 5, 1)
    this.add
      .image(337, 106, ATLAS, "glow_lamp")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.5)
      .setDepth(DEPTH.hut + 0.1)
  }

  private drawLampPost() {
    const g = this.add.graphics().setDepth(DEPTH.props)
    g.fillStyle(0x26272f).fillRect(258, 98, 2, 52)
    g.fillRect(258, 98, 10, 1)
    this.add
      .image(267, 99, ATLAS, "deck_lamp")
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.props + 0.1)
    this.deckLamp = this.add
      .image(267, 105, ATLAS, "glow_lamp")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.6)
      .setAlpha(0.45)
      .setDepth(DEPTH.props + 0.2)
  }

  cast(id: Cast, at: Point, pose: Pose = "stand", flip = false) {
    let actor = this.actors.get(id)
    if (!actor) {
      const image = this.add
        .image(at.x, at.y, ATLAS, `${id}_stand`)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.moving)
      actor = new Actor(id, image, at, pose)
      this.actors.set(id, actor)
    }
    actor.place(at, flip)
    actor.outfit = ""
    actor.clip = null
    actor.wet = 0
    actor.shaken = 0
    this.drop(actor)
    actor.pose = pose
    this.tweens.killTweensOf(actor.image)
    actor.image.setAlpha(1).setVisible(true)
    return actor
  }

  /** Where someone on the set is, and which way they face. */
  whereIs(id: Cast) {
    const actor = this.actors.get(id)
    return actor ? { flip: actor.flip, x: actor.x, y: actor.y } : null
  }

  /** Lasts until they are next placed on the set. */
  dress(id: Cast, outfit: Outfit) {
    const actor = this.actors.get(id)
    if (actor) actor.outfit = outfit
  }

  /** Puts something in someone's hands, until they are next placed. */
  hold(id: Cast, what: Held | null) {
    const actor = this.actors.get(id)
    if (!actor) return
    this.drop(actor)
    if (what)
      actor.held = { image: this.add.image(0, 0, ATLAS, `held_${what}`), what }
  }

  private drop(actor: Actor) {
    actor.held?.image.destroy()
    actor.held = null
  }

  /** Puts something down, for as long as the set stands. */
  put(what: Thing, at: Point) {
    this.things.push(
      this.add
        .image(at.x, at.y, ATLAS, what)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.props + 0.7),
    )
  }

  clearThings() {
    for (const thing of this.things) thing.destroy()
    this.things = []
    for (const { done } of this.flights) done()
    this.flights = []
    this.float(null)
    this.spray.clear()
    this.breath.clear()
    this.scraping = false
    this.swanAct?.stop()
    this.swanAct = null
    if (this.swanBody.pose !== "swim") {
      this.swanBody.pose = "swim"
      this.swan.setPosition(this.poolX, SWAN_Y)
    }
    this.hatchAt = 0
  }

  setClogs(clogs: Clogs) {
    this.clogs = clogs
  }

  /** Keeps the door open. It also opens by itself for those who walk by. */
  setDoor(open: boolean) {
    this.doorHeld = open
    if (!open) this.doorway = 0
  }

  private renderDoor(dt: number) {
    const middle = DOOR.x + 5
    const through = [...this.actors.values()].some((actor) => {
      if (!actor.walking || actor.waiting || actor.y < FLOOR_Y - 4) return false
      const off = actor.x - middle
      // Not for those who only stop beside it.
      const crosses = off * (actor.destination.x - middle) < 0
      return Math.abs(off) < (crosses ? DOORWAY : DOORWAY / 3)
    })
    const shut = this.doorway <= 0
    this.doorway = through ? 0.3 : Math.max(0, this.doorway - dt)
    if (through && shut && this.lit && !this.frozen) this.waft()
    const open = this.doorHeld || this.doorway > 0
    this.door.setFrame(open ? "door_open" : "door_closed")
  }

  /** The warm air that slips out into the cold each time the door opens. */
  private waft() {
    for (let puff = 0; puff < 3; puff++) {
      const wisp = this.add
        .image(DOOR.x + 8, DOOR.y + 6 + puff * 7, ATLAS, `steam_${puff % 2}`)
        .setDepth(DEPTH.moving + 0.3)
        .setAlpha(0.45)
        .setScale(0.6)
      this.tweens.add({
        alpha: 0,
        delay: puff * 90,
        duration: 1100,
        onComplete: () => wisp.destroy(),
        targets: wisp,
        x: wisp.x + 12 + puff * 3,
        y: wisp.y - 16,
      })
    }
  }

  /** Has someone do something with their whole body, a cue at a time. */
  perform(id: Cast, cues: Cue<Pose>[]) {
    return this.actors.get(id)?.perform(cues) ?? Promise.resolve()
  }

  /** Whether there is anyone to see drops, chips and jolts right now. */
  private get lively() {
    return !this.frozen && !lessMotion()
  }

  burst(burst: Burst) {
    if (this.lively) this.spray.burst(burst)
  }

  /** Throws water from one point onto another. */
  pour(from: Point, to: Point, seconds: number, count: number) {
    if (this.lively) this.spray.pour(from, to, seconds, count)
  }

  /** Throws something through the air, and says when it has landed. */
  toss(
    frames: string[],
    from: Point,
    to: Point,
    { arc = 10, s = 0.5 }: { arc?: number; s?: number } = {},
  ) {
    return new Promise<void>((resolve) => {
      const image = this.add
        .image(from.x, from.y, ATLAS, frames[0])
        .setDepth(DEPTH.marker - 0.2)
      const done = () => {
        image.destroy()
        resolve()
      }
      this.flights.push({ arc, done, frames, from, image, s, t: 0, to })
    })
  }

  private fly(dt: number) {
    for (const flight of this.flights) {
      const { arc, done, frames, from, image, s, to } = flight
      flight.t += dt
      const at = Math.min(1, flight.t / s)
      image
        .setFrame(frames[Math.floor(flight.t * 14) % frames.length]!)
        .setPosition(
          Math.round(from.x + (to.x - from.x) * at),
          Math.round(from.y + (to.y - from.y) * at - arc * 4 * at * (1 - at)),
        )
      if (at < 1) continue
      this.flights = this.flights.filter((other) => other !== flight)
      done()
    }
  }

  /** Leaves something bobbing on the water, or takes it away. */
  float(frame: string | null, at: Point = { x: 0, y: 0 }) {
    this.floating?.destroy()
    this.floating = frame
      ? this.add
          .image(at.x, at.y, ATLAS, frame)
          .setOrigin(0.5, 1)
          .setDepth(DEPTH.acting)
      : null
  }

  /** Shakes the view, a pixel or so, when something heavy lands. */
  shake(seconds = 0.2) {
    if (this.lively) this.jolt = seconds
  }

  /** Someone who has been in the water drips for a while. */
  soak(id: Cast, seconds: number) {
    const actor = this.actors.get(id)
    if (actor) actor.wet = seconds
  }

  /** Has Gunde do something with his whole body, as `perform` has people. */
  performSwan(cues: Cue<Swanning>[]) {
    this.swanAct?.stop()
    const { flipX: flip, x, y } = this.swan
    Object.assign(this.swanBody, { flip, x, y })
    return new Promise<void>((resolve) => {
      this.swanAct = new Act(this.swanBody, cues, resolve)
    })
  }

  ring(seconds = 1.6) {
    this.rung = seconds
  }

  /** While the keeper scrapes, the prints go as the scraper passes. */
  scrape(on: boolean) {
    this.scraping = on
    this.hold("keeper", on ? "scraper" : null)
  }

  /** How far there are prints to scrape off, if there are any. */
  get printed() {
    const at = this.prints.map(({ x }) => x)
    return at.length ? { left: Math.min(...at), right: Math.max(...at) } : null
  }

  /** Has people look one way or the other. */
  turn(way: "left" | "right", ...ids: Cast[]) {
    for (const id of ids) {
      const actor = this.actors.get(id)
      if (actor && !actor.walking) actor.flip = way === "left"
    }
  }

  /** The steam that rises from someone who has come out in the cold. */
  fume(id: Cast) {
    if (this.frozen) return
    for (let puff = 0; puff < 12; puff++)
      this.time.delayedCall(puff * 550, () => {
        const actor = this.actors.get(id)
        if (!actor) return
        const wisp = this.add
          .image(
            actor.x - 5 + (puff % 3) * 5,
            actor.y - 24,
            ATLAS,
            `steam_${puff % 2}`,
          )
          .setDepth(DEPTH.moving + 0.3)
          .setAlpha(0.5)
          .setScale(0.6)
        this.tweens.add({
          alpha: 0,
          duration: 1500,
          onComplete: () => wisp.destroy(),
          targets: wisp,
          y: wisp.y - 20,
        })
      })
  }

  remove(id: Cast) {
    const actor = this.actors.get(id)
    if (!actor) return
    this.drop(actor)
    actor.stop()
    this.tweens.killTweensOf(actor.image)
    actor.image.destroy()
    this.actors.delete(id)
  }

  has(id: Cast) {
    return this.actors.has(id)
  }

  isSeated(id: Cast) {
    const actor = this.actors.get(id)
    return !!actor && isSeated(actor)
  }

  /** Whoever has been caught in a lie pulls themselves together in a while. */
  unsettle(id: Cast, seconds: number) {
    const actor = this.actors.get(id)
    if (actor) actor.shaken = seconds
  }

  /** Everyone on the set, with those who walk where they are going. */
  people() {
    return [...this.actors.values()].map(({ destination, look }) => ({
      id: look,
      x: destination.x,
    }))
  }

  position(id: Cast) {
    const actor = this.actors.get(id)
    return actor ? { x: actor.x, y: actor.y } : null
  }

  walk(id: Cast, to: Point, pose: Pose = "stand", flip?: boolean) {
    const actor = this.actors.get(id) ?? this.cast(id, SPOT.gangway)
    const at = id === "keeper" ? this.beside(to) : to
    const walk = actor.walk(
      at,
      flip ?? (at.x === to.x ? undefined : to.x < at.x),
    )
    actor.pose = pose
    return walk
  }

  /** The nearest spot to `to` where the keeper does not hide anyone. */
  private beside(to: Point): Point {
    const others = [...this.actors.values()]
      .filter(({ look }) => look !== "keeper")
      .map((actor) => {
        const { x, y } = actor.destination
        const high = y <= SEAT_Y[1] && x < DOOR.x
        const low = actor.pose === "sleep" ? BED_ROOM : ELBOW_ROOM
        return { room: high ? LEG_ROOM : low, x }
      })
    const indoors = to.x < DOOR.x
    const x = nearestFree(to.x, others, (at) => at < DOOR.x === indoors)
    return { ...to, x }
  }

  setPose(id: Cast, pose: Pose, flip?: boolean) {
    const actor = this.actors.get(id)
    if (!actor) return
    actor.rest()
    actor.pose = pose
    if (flip !== undefined) actor.flip = flip
  }

  setHotspot(point: Point | null) {
    this.hotspot = point
  }

  get viewWidth() {
    return this.cameras.main.worldView.width || this.view.width
  }

  /** Moves the view to a point, and in on it with a `zoom`. */
  focus(point: Point | null, zoom: number | null = null) {
    this.view.focus(point, zoom)
  }

  lightFire(on = true) {
    this.lit = on
    this.fire.setVisible(on)
    crackle(on && !this.listening)
  }

  setSwitch(on: boolean) {
    this.switchOn = on
    this.drawSwitch()
    this.deckLamp.setVisible(on)
  }

  setDeckLamp(on: boolean) {
    this.deckLamp.setVisible(on)
  }

  setCityLights(on: boolean) {
    this.cityLights.setVisible(on)
  }

  setDark(
    mode: "black" | "blackout" | "city" | "dusk" | "none",
    hushed = false,
  ) {
    this.hushed = hushed || mode !== "none"
    this.byLantern = hushed
    this.pitchDark = mode === "black" || mode === "blackout"
    this.night.setVisible(mode !== "none").setAlpha(DARKNESS[mode])
    this.cityAbove.setVisible(mode === "city")
    this.ember.setVisible((mode === "blackout" || mode === "city") && this.lit)
    // In the dark there is listening to do, and the stove keeps out of it.
    this.listening = mode === "blackout"
    crackle(this.lit && !this.listening)
  }

  /** Fades the whole view to black, or back from it. */
  veil(on: boolean, seconds: number) {
    this.veiling = { seconds, to: on ? 1 : 0 }
  }

  private moveVeil(dt: number) {
    const { seconds, to } = this.veiling
    const left = to - this.curtain.alpha
    if (!left) return
    const step = Math.min(Math.abs(left), dt / seconds)
    this.curtain.setAlpha(this.curtain.alpha + Math.sign(left) * step)
  }

  setBlueLamp(on: boolean) {
    this.signal = null
    this.blueLamp.setPosition(SPOT.agdaCorner.x, 132).setScale(1).setVisible(on)
  }

  /** Someone out on the bay blinks back, until the lamp is set again. */
  signalBlue(blinks: number) {
    this.signal = { blinks, since: this.time0 }
    this.blueLamp.setPosition(SPOT.farLight.x, SPOT.farLight.y).setScale(1)
    this.blinkSignal()
  }

  private blinkSignal() {
    if (!this.signal) return
    const { blinks, since } = this.signal
    const each = SIGNAL.on + SIGNAL.off
    const at = (this.time0 - since) % (blinks * each + SIGNAL.rest)
    this.blueLamp.setVisible(
      lessMotion() || (at < blinks * each && at % each < SIGNAL.on),
    )
  }

  setBridge(state: BridgeState) {
    this.bridge = state
    const suffix = state === "closed" ? "" : `_${state}`
    this.land.setFrame(`land_dusk${suffix}`)
    this.cityLights.setFrame(`lights${suffix}`)
  }

  setIce(state: IceState) {
    this.iceState = state
  }

  /**
   * Whether Tommy is in the water. The hour says where, and how much is left of
   * him. He can also `rise` to where he is, from under the edge of the ice.
   */
  showDrowned(show: boolean, rise = false) {
    this.risen = show ? (rise && !lessMotion() ? 0 : 1) : null
    this.ambient.letGo()
  }

  /** Where Tommy is and how he looks, if he is there. */
  private get tommyLies() {
    return this.risen === null ? null : drownedAt(this.hour)
  }

  private renderDrowned() {
    const lies = this.tommyLies
    const { tug } = this.ambient
    this.drowned.setVisible(!!lies)
    if (!lies || this.risen === null) return
    const { look, x, y } = lies
    const still = look === "settled" || lessMotion()
    const sway = still ? 0 : Math.round(Math.sin(this.time0 * 0.5) * 1.4)
    const bob = still ? 0 : Math.round(Math.sin(this.time0 * 1.1) * 0.8)
    const left = (1 - this.risen) ** 2 * RISE.deep
    this.drowned
      .setFrame(`drowned_${look}`)
      // His head is away from the buoy.
      .setFlipX(true)
      // The pictures are of different sizes.
      .setOrigin(0.5)
      .setPosition(x + sway + tug.x, Math.round(y + left) + bob + tug.y)
  }

  showGlasses(show: boolean) {
    const g = this.glasses.clear()
    if (!show) return
    g.fillStyle(0x15131c).fillRect(244, 156, 7, 1)
    g.fillStyle(0xbfe0ff).fillRect(245, 155, 2, 2).fillRect(248, 155, 2, 2)
  }

  addPrints(
    from: number,
    to: number,
    opts: {
      age?: number
      by?: Cast
      clog?: boolean
      /** Whether the first print is the one nearest to us. */
      near?: boolean
      /** How far it is between two of them. */
      stride?: number
    } = {},
  ) {
    const step = (from < to ? 1 : -1) * (opts.stride ?? 6)
    let flip = opts.near ?? false
    for (let x = from; step > 0 ? x <= to : x >= to; x += step) {
      this.prints.push({
        age: opts.age ?? 0,
        clog: opts.clog ?? false,
        flip,
        way: step > 0 ? 1 : -1,
        x,
        yet: opts.by ?? null,
      })
      flip = !flip
    }
  }

  clearPrints() {
    this.trampling = false
    this.prints = []
  }

  /** Whether the prints go where people walk over them. */
  trample(on: boolean) {
    this.trampling = on
  }

  /** Lets the view be a film's, or gives it back to the game. */
  film(on: boolean) {
    this.filming = on
    if (!on) this.goTo(null)
    this.setSnow(false)
    this.view.halt()
  }

  /** Puts up a place away from the sauna, or goes back there. */
  goTo(place: Elsewhere | null) {
    this.view.halt()
    this.place = place
    for (const image of [...this.sets, ...(this.ride?.images ?? [])])
      image.destroy()
    this.ride?.oar?.destroy()
    this.ride = null
    this.sets = (place ? PLACES[place] : []).map((frame, index) =>
      this.add
        .image(ELSEWHERE.x, 40, ATLAS, frame)
        .setOrigin(0.5, 0)
        .setDepth(index ? DEPTH.body : DEPTH.hut),
    )
    this.setBase(place ? ELSEWHERE : null)
  }

  /** Brings in a train or a boat with people `aboard`, who go where it goes. */
  board(kind: keyof typeof RIDES, x: number, y: number, ...aboard: Cast[]) {
    const { frame, inside } = RIDES[kind]
    const add = (name: string, depth: number) =>
      this.add.image(x, y, ATLAS, name).setOrigin(0.5, 1).setDepth(depth)
    this.ride = {
      aboard,
      images: [
        ...(inside ? [add(inside, DEPTH.moving - 0.3)] : []),
        add(frame, DEPTH.moving + 0.6),
      ],
      left: 0,
      oar: kind === "boat" ? add("oar_0", DEPTH.moving + 0.7) : null,
      speed: 0,
      top: 0,
    }
  }

  /** Sets it going, by `dx`. It gathers speed up to `top` pixels a second. */
  depart(dx: number, top: number) {
    if (this.ride) Object.assign(this.ride, { left: dx, speed: 0, top })
  }

  private moveRide(dt: number) {
    const { ride } = this
    if (!ride?.left) return
    ride.speed = Math.min(ride.top, ride.speed + ride.top * dt * 0.5)
    const by =
      Math.sign(ride.left) * Math.min(Math.abs(ride.left), ride.speed * dt)
    ride.left -= by
    for (const image of ride.images) image.x += by
    for (const id of ride.aboard) {
      const actor = this.actors.get(id)
      if (actor) actor.x += by
    }
  }

  /** The boat bobs, and whoever rows it pulls at the oar. */
  private renderRide() {
    const { ride } = this
    const boat = ride?.images.at(-1)
    if (!ride?.oar || !boat) return
    ride.oar
      .setFrame(`oar_${ride.left ? Math.floor(this.time0 * 1.6) % 3 : 0}`)
      .setPosition(Math.round(boat.x) - 13, boat.y + 2)
  }

  setSnow(on: boolean) {
    this.snowing = on
  }

  /** Lets it be a certain time of night. The view glides to it, or cuts. */
  setHour(time: string) {
    this.hour = time
    this.forecast = weatherAt(time)
  }

  /** The first light comes before its time, when there is reason for it. */
  letLightIn(light: number) {
    this.forecast = { ...this.forecast, light }
  }

  private renderWeather(dt: number) {
    const { forecast, weather } = this
    const k = Math.min(1, dt * 0.45)
    const to = (part: keyof Weather) =>
      Math.abs(forecast[part] - weather[part]) < 0.004
        ? forecast[part]
        : weather[part] + (forecast[part] - weather[part]) * k
    this.weather = {
      dusk: to("dusk"),
      light: to("light"),
      lying: to("lying"),
      snow: to("snow"),
    }
    const { dusk, light, lying, snow } = this.weather
    const drawn = [dusk, light, lying, snow].map((n) => n.toFixed(2)).join()
    if (drawn === this.weatherDrawn) return
    this.weatherDrawn = drawn
    for (const part of this.duskSky) part.setAlpha(dusk)
    for (const part of this.lightSky) part.setAlpha(light)
    // It is hard to see the stars through snow, or against the light.
    this.starLayer.setAlpha((1 - dusk) * (1 - snow * 0.85) * (1 - light * 0.8))
    const [r, g, b] = [
      blend(blend(0xb8, 0xff, dusk), 0xf4, light),
      blend(blend(0xc0, 0xe2, dusk), 0xcc, light),
      blend(blend(0xe0, 0xde, dusk), 0xd4, light),
    ].map(Math.round) as [number, number, number]
    this.land.setTint((r << 16) | (g << 8) | b)
    const caps = this.caps.clear()
    for (const { color, h, w, x, y } of snowCaps(lying))
      caps.fillStyle(color).fillRect(x, y, w, h)
  }

  private renderSnow() {
    const g = this.snow.clear()
    const { height, width, x: left, y: top } = this.cameras.main.worldView
    if (this.snowing) {
      g.fillStyle(0xf4f6f8, 0.85)
      for (let flake = 0; flake < SNOWFLAKES; flake++) {
        const speed = 9 + (flake % 5) * 3
        const y = (flake * 37 + this.time0 * speed) % 160
        const x = (flake * 53 + Math.sin(this.time0 * 0.7 + flake) * 5) % 160
        const size = flake % 6 ? 1 : 2
        g.fillRect(Math.round(left + x), Math.round(top + y), size, size)
      }
      return
    }
    if (this.place || lessMotion() || this.weather.snow < 0.02) return
    // They stay where they are as the view moves, and fall in three layers.
    const count = Math.round(this.weather.snow * SNOWSTORM)
    for (let flake = 0; flake < count; flake++) {
      const layer = flake % 3
      const speed = 11 + layer * 7 + (flake % 4) * 2
      const sway = Math.sin(this.time0 * (0.5 + layer * 0.15) + flake * 1.7)
      const x = wrap(
        flake * 61.7 - this.time0 * (3 + layer * 3),
        SNOWSCAPE.w,
        left,
      )
      const y = wrap(flake * 43.3 + this.time0 * speed, SNOWSCAPE.h, top)
      if (x > left + width || y > top + height) continue
      const at = { x: Math.round(x + sway * 4), y: Math.round(y) }
      if (at.y > DEEP_Y + 5 || underRoof(at.x, at.y)) continue
      g.fillStyle(0xf4f6f8, 0.5 + layer * 0.2).fillRect(
        at.x,
        at.y,
        flake % 11 ? 1 : 2,
        flake % 11 ? 1 : 2,
      )
    }
  }

  /** Moves the view slowly from one point to another. */
  pull(from: Point, to: Point, seconds: number) {
    this.arrive()
    this.view.pull(from, to, seconds)
  }

  hiss() {
    this.swanHiss = this.time0 + 1.2
  }

  /** He beats his wings, and loses a feather or two. */
  flap() {
    this.swanFlap = this.time0 + FLAP
    this.ruffle()
  }

  /** Drops and feathers fly from him. */
  ruffle() {
    if (!this.lively) return
    const { x, y } = this.swan
    const fly = (frame: string, dx: number, up: number, ms: number) => {
      const bit = this.add
        .image(x, y - 6, ATLAS, frame)
        .setDepth(DEPTH.water + 0.06)
      this.tweens.add({
        duration: ms,
        onComplete: () => bit.destroy(),
        targets: bit,
        x: x + dx,
      })
      this.tweens.chain({
        targets: bit,
        tweens: [
          { duration: ms * 0.4, ease: "Quad.out", y: y - 6 - up },
          { duration: ms * 0.6, ease: "Quad.in", y: y + 1 },
        ],
      })
    }
    for (const dx of [-15, -9, 10, 16]) fly("droplet", dx, 9, 550)
    fly("feather", -13, 20, 1500)
    fly("feather", 9, 24, 1800)
  }

  swanTo(x: number | null, faces: "left" | "right" | null = null) {
    this.swanTarget = x
    this.swanFaces = faces
  }

  setHeat(level: number) {
    this.heat = level
    this.tweens.add({
      alpha: Math.min(0.42, level * 0.08),
      duration: 900,
      targets: this.haze,
    })
  }

  puff(amount = 1) {
    if (this.frozen) return
    for (let index = 0; index < 2 + amount * 2; index++) {
      const puff = this.add
        .image(
          STONES.x + 6 + (index % 3) * 4,
          STONES.y + 2,
          ATLAS,
          `steam_${index % 3}`,
        )
        .setDepth(DEPTH.lower + 0.6)
        .setAlpha(0.85)
      this.tweens.add({
        alpha: 0,
        delay: index * 90,
        duration: 1300 + amount * 300,
        onComplete: () => puff.destroy(),
        scale: 1.8 + amount * 0.4,
        targets: puff,
        x: puff.x + 14 + index * 6,
        y: puff.y - 26 - index * 3,
      })
    }
  }

  flashBlue(x: number, y: number, ms = 900, size = 1) {
    if (this.frozen) return
    this.blueLamp.setPosition(x, y).setScale(size).setVisible(true)
    this.time.delayedCall(ms, () => this.setBlueLamp(false))
  }

  showTowel(at: Point | null) {
    this.towel = at
    this.drawProps()
  }

  setHatch(open: boolean) {
    this.hatch = open
  }

  private moveHatch(dt: number) {
    const left = (this.hatch ? 1 : 0) - this.hatchAt
    if (!left) return
    this.hatchAt += Math.sign(left) * Math.min(Math.abs(left), dt * 3)
    this.drawProps()
  }

  /** The figure at the ladder, black against the light of the ice. */
  setShade(pose: Shade | null) {
    // Whoever is not there yet is seen as they are, and not on the way to it.
    if (!pose || !this.shadow)
      this.shadow = pose && {
        fold: pose === "open" || BARE.includes(pose) ? 0 : 1,
        pose,
        turn: pose === "turned" || pose === "watching" ? 1 : 0,
      }
    if (this.shadow && pose) this.shadow.pose = pose
    this.shadeGlow.setVisible(pose !== null)
    this.view.setZoom(pose ? SHADE_ZOOM : ZOOM)
    this.drawShade()
  }

  private moveShade(dt: number) {
    const { shadow } = this
    if (!shadow || shadow.pose === "open" || shadow.pose === "empty") return
    if (shadow.fold < 1 && !BARE.includes(shadow.pose))
      shadow.fold = Math.min(1, shadow.fold + dt / FOLDS)
    else if (shadow.pose !== "folded" && shadow.turn < 1)
      shadow.turn = Math.min(1, shadow.turn + dt / TURNS)
    else return
    this.drawShade()
  }

  private drawShade() {
    const g = this.shade.clear()
    if (!this.shadow) return
    const { fold, pose, turn } = this.shadow
    const x = SHADE_X
    // The nose goes away from the glasses, is not seen, and points this way.
    const face = turn < 0.3 ? 1 : turn < 0.7 ? 0 : -1
    g.fillStyle(0x9fc4e8, 0.35).fillRect(x - 26, FLOOR_Y + 1, 52, 1)
    g.fillStyle(0x9fc4e8, 0.18).fillRect(x - 18, FLOOR_Y + 4, 36, 1)
    g.fillStyle(0x010205)
    g.fillRect(x - 26, FLOOR_Y - 1, 52, 2)
    // He looks down at what he does, and up again when it is done.
    const down = fold > 0.1 && fold < 1 ? 1 : 0
    const top = FLOOR_Y - 37 + down
    g.fillRect(x - 3, top + 1, 6, 7)
    g.fillRect(x - 2, top, 4, 1)
    if (face) g.fillRect(face > 0 ? x + 3 : x - 4, top + 4, 1, 2)
    g.fillRect(x - 1, FLOOR_Y - 29, 3, 2)
    g.fillRect(x - 5, FLOOR_Y - 27, 10, 3)
    g.fillRect(x - 4, FLOOR_Y - 24, 8, 9)
    g.fillRect(x - 5, FLOOR_Y - 15, 10, 8)
    g.fillRect(x - 4, FLOOR_Y - 7, 3, 6)
    g.fillRect(x + 1, FLOOR_Y - 7, 3, 6)
    g.fillRect(x - 5, FLOOR_Y - 2, 5, 2)
    g.fillRect(x + 1, FLOOR_Y - 2, 5, 2)
    if (BARE.includes(pose)) {
      // Nothing to hold yet, so the arm hangs at the side.
      g.fillRect(x + 4, FLOOR_Y - 26, 2, 13)
      return
    }
    // One hand holds them, and the other folds what is furthest out.
    const at = (from: number, to: number) =>
      Math.min(1, Math.max(0, (fold - from) / (to - from)))
    const temples = 4 - Math.round(at(0.05, 0.4) * 4)
    const swung = at(0.45, 0.9)
    const outer = Math.round(13 - swung * 5)
    const raised = Math.round(Math.sin(swung * Math.PI) * 2)
    const low = Math.round(at(0.92, 1))
    const lens = FLOOR_Y - 25
    g.fillRect(x + 4, FLOOR_Y - 26, 2, 6)
    g.fillRect(x + 4, FLOOR_Y - 21 + low, 5, 2)
    if (fold > 0 && fold < 1) {
      const hand = temples ? 15 : outer + 4
      g.fillRect(x + 4, FLOOR_Y - 27, 3, 2)
      g.fillRect(x + 6, FLOOR_Y - 28 - raised, hand - 6, 2)
      g.fillRect(x + hand - 1, FLOOR_Y - 27 - raised, 2, 2)
    }
    g.fillStyle(0xd4e8fb)
    if (fold >= 1) {
      g.fillRect(x + 8, FLOOR_Y - 22, 5, 1)
      return
    }
    const glass = (left: number, y: number, w: number) => {
      g.fillRect(x + left + 1, y, w, 1).fillRect(x + left + 1, y + 3, w, 1)
      g.fillRect(x + left, y + 1, 1, 2)
      g.fillRect(x + left + w + 1, y + 1, 1, 2)
    }
    glass(8, lens, 2)
    if (swung < 1)
      glass(outer, lens - raised, swung > 0.2 && swung < 0.8 ? 1 : 2)
    if (!swung) g.fillRect(x + 12, lens + 1, 1, 1)
    g.fillStyle(0xd4e8fb, 0.6)
    g.fillRect(x + 8, lens + 3, 1, temples)
    g.fillRect(x + 16, lens + 3, 1, temples)
  }

  /** Goes into the woodshed, where the wall is all there is to look at. */
  setInShed(on: boolean) {
    this.shed.setVisible(on)
    this.outside = null
    // Not so close on a phone on its side that whoever comes has no head.
    this.view.setZoom(on ? this.view.closest(SHED_ROOM, SHADE_ZOOM) : ZOOM)
    this.focus(on ? { x: SPOT.woodshed.x, y: 128 } : null)
    if (!on) return
    drawShed(this.shedWall, null)
    this.snapCamera()
  }

  /** They step up to the wall, until there is no light left. */
  stepUp(seconds: number) {
    this.stepOutside(SPOT.woodshed.x, seconds, pressed(this.view.width))
  }

  /** Someone out there takes a step to `x`. */
  stepOutside(x: number, seconds: number, size = PASSING) {
    const at = this.outside?.at ?? { size, x: x + 8 }
    this.outside = { at, s: seconds, to: { size, x } }
  }

  private moveOutside(dt: number) {
    if (!this.outside || this.outside.s <= 0) return
    const { at, s, to } = this.outside
    const part = Math.min(1, dt / s)
    this.outside.s -= dt
    this.outside.at = {
      size: blend(at.size, to.size, part),
      x: blend(at.x, to.x, part),
    }
    drawShed(this.shedWall, this.outside.at)
  }

  /** Lets the view glide from one point to another, closer than usual. */
  sweep(from: Point, to: Point, seconds: number) {
    this.arrive()
    this.view.sweep(from, to, seconds)
  }

  /** Moves the view over to someone else, as close as when they speak. */
  async panOver(
    id: Cast,
    seconds: number,
    wait: (ms: number) => Promise<void>,
  ) {
    const actor = this.actors.get(id)
    if (!actor) return
    this.view.panOver(faceOf(actor), seconds)
    await wait(seconds * 1000)
    this.view.halt()
  }

  /** Lets the view go back to where it rests. */
  widen() {
    this.closeUp = null
    this.view.widen()
  }

  /** Ice around whoever sits at `x`, from 0 to 1 of all there will be. */
  setFrost(x: number | null, grown = 1) {
    this.frost = x === null ? null : { grown, x }
    this.drawProps()
  }

  private drawProps() {
    const g = this.props.clear()
    if (this.towel !== null) {
      const { x, y } = this.towel
      g.fillStyle(0xf4f1e8).fillRect(x - 6, y - 2, 12, 2)
      g.fillStyle(0xc8a040).fillRect(x - 6, y - 1, 12, 1)
      g.fillStyle(0xd9e8f0).fillRect(x - 4, y - 3, 5, 1)
    }
    if (this.hatchAt > 0) {
      g.fillStyle(0x0b0806).fillRect(199, FLOOR_Y - 1, 12, 3)
      // The lid turns on its left side, from flat on the deck to upright.
      const turn = (this.hatchAt * Math.PI) / 2
      for (let out = 0; out <= 11; out++) {
        const x = Math.round(199 + Math.cos(turn) * out)
        const y = Math.round(FLOOR_Y - 2 - Math.sin(turn) * out)
        g.fillStyle(0x4c3220).fillRect(x, y, 2, 1)
        g.fillStyle(0x6e4226).fillRect(x - 1, y, 1, 1)
      }
    }
    if (this.frost !== null) {
      const { grown, x } = this.frost
      const reach = Math.round(4 + grown * 7)
      g.fillStyle(0xd8ecf2, 0.9).fillRect(x - reach, FLOOR_Y - 1, reach * 2, 2)
      g.fillStyle(0x9fc4d4)
        .fillRect(x - reach - 1, FLOOR_Y, 1, 1)
        .fillRect(x + reach, FLOOR_Y, 1, 1)
    }
    this.drawRime()
  }

  /** The ice that has climbed up over the towel, in front of who sits there. */
  private drawRime() {
    const g = this.rime.clear()
    if (!this.frost) return
    const { grown, x } = this.frost
    for (const [index, high] of RIME.entries()) {
      const up = Math.round(high * grown)
      if (up < 1) continue
      const left = x - Math.floor(RIME.length / 2) + index
      g.fillStyle(0xbcdcea).fillRect(left, FLOOR_Y + 1 - up, 1, up)
      g.fillStyle(0xf4fbff).fillRect(left, FLOOR_Y + 1 - up, 1, 1)
    }
  }

  update(time: number, delta: number) {
    this.skew -= (delta / 1000) * (this.frozen ? 1 : 1 - this.pace)
    this.time0 = time / 1000 + this.skew
    if (!this.frozen) {
      const dt = Math.min(0.05, delta / 1000)
      // In as small steps as ever, so that nobody walks past their place.
      for (let step = 0; step < this.haste; step++)
        this.simulate(dt * this.pace)
      // The camera is not as slow as what it looks at.
      if (this.pace < 1) this.moveView(dt * (1 - this.pace))
    }
    this.cameras.main.setZoom(this.view.scale)
    this.cameras.main.centerOn(this.view.x, this.view.y)
    this.renderActors()
    this.blinkSignal()
    this.fire.setFrame(`fire_${Math.floor(this.time0 * 8) % 3}`)
    // The hotter it is, the more the stones glow.
    this.stones.setAlpha(
      this.lit
        ? Math.min(0.7, 0.3 + this.heat * 0.07) +
            Math.sin(this.time0 * 3) * 0.05
        : 0,
    )
    const beat = Math.floor((this.swanFlap - this.time0) * 12)
    const { lift, pose, y } = this.swanBody
    const acts = pose !== "swim"
    this.swan
      .setFrame(
        acts
          ? this.swanning(pose)
          : this.flapping
            ? `swan_flap_${WINGBEAT[beat % WINGBEAT.length]}`
            : this.hissing
              ? this.swanning("threat")
              : (this.ambient.swan ??
                `swan_${Math.floor(this.time0 * 1.5) % 2}`),
      )
      // The pictures are of different sizes.
      .setOrigin(0.5, 1)
      .setY(
        acts ? Math.round(y - lift) : SWAN_Y - (this.flapping ? beat % 2 : 0),
      )
    this.renderDoor(Math.min(0.05, delta / 1000))
    this.renderBell()
    this.renderRipples()
    this.spray.draw(this.sprayLayer)
    this.renderWeather(Math.min(0.05, delta / 1000))
    this.renderStars()
    this.renderAmbient(Math.min(0.05, delta / 1000))
    this.renderBreath(Math.min(0.05, delta / 1000))
    this.renderSweat()
    this.renderSnores()
    this.renderBlinks()
    this.renderMouth()
    this.renderClogs()
    this.renderDrowned()
    this.renderFish()
    this.renderIce()
    this.renderSmoke()
    this.renderRide()
    this.renderSnow()
    this.renderPrints()
    this.renderMarkers()
    this.renderCityGlow()
  }

  /**
   * The city shines through the dark, but not through what is in front of it.
   * Below the deck is only the light of the sauna, and that is out by then.
   */
  private renderCityGlow() {
    if (!this.cityAbove.visible) return
    const { depth, frame, texture } = this.cityLights
    const inFront = this.children.list.filter((part) => {
      const { alpha, blendMode, depth: at, visible } = part as typeof this.land
      const glows = blendMode === Phaser.BlendModes.ADD
      return visible && alpha > 0 && !glows && at > depth && at < DEPTH.night
    })
    this.cityGlow
      .clear()
      .stamp(texture.key, frame.name, 0, 0, { originX: 0, originY: 0 })
      .erase(inFront)
      .render()
  }

  /** The picture of what Gunde does right now. */
  private swanning(what: Exclude<Swanning, "swim">) {
    const { fps, frames } = SWANNING[what]
    const beat = lessMotion() ? 0 : Math.floor(this.time0 * fps)
    return `swan_${what}_${frames[beat % frames.length]}`
  }

  private renderBell() {
    const swing = Math.sin(this.time0 * 14) * Math.min(1, this.rung)
    this.bell.setFrame(`bell_${swing > 0.35 ? 2 : swing < -0.35 ? 0 : 1}`)
  }

  /** Rings that spread on the water around whoever is in it. */
  private renderRipples() {
    const g = this.ripples.clear()
    const from: Point[] = []
    for (const actor of this.actors.values())
      if (actor.pose === "swim" && !actor.walking)
        from.push({ x: actor.x, y: actor.y - 3 })
    if (this.floating) from.push({ x: this.floating.x, y: this.floating.y })
    for (const { x, y } of from)
      for (const part of [0, 0.5]) {
        const age = lessMotion() ? part : (this.time0 * 0.7 + part) % 1
        const reach = 7 + age * 13
        g.fillStyle(0xbfe4ff, 0.75 * (1 - age))
        for (let turn = 0; turn < 40; turn++) {
          const angle = (turn / 40) * Math.PI * 2
          g.fillRect(
            Math.round(x + Math.cos(angle) * reach),
            Math.round(y + Math.sin(angle) * reach * 0.34),
            2,
            1,
          )
        }
      }
  }

  /** Each star in its own time. A few steps a second is plenty. */
  private renderStars() {
    const step = lessMotion() ? 0 : Math.floor(this.time0 * 10)
    if (step === this.starsDrawn) return
    this.starsDrawn = step
    const g = this.starLayer.clear()
    for (const star of this.stars) {
      const alpha = lessMotion() ? star.alpha : shine(star, step / 10)
      g.fillStyle(star.bright ? 0xe8ecff : 0x8f9cc8, alpha)
      g.fillRect(star.x, star.y, 1, 1)
    }
  }

  /** Whether nothing else is going on that calls for all the attention. */
  private get peaceful() {
    return !this.place && !this.filming && !this.hushed && !this.shadow
  }

  /** Has someone come by at once, to look at how they do. */
  invite(who: Visitor) {
    return this.ambient.invite(who, this.around)
  }

  /** Has someone come by, and says how many seconds it takes, or 0 if not. */
  visit(who: Visitor) {
    if (!this.lively || !this.peaceful || !this.invite(who)) return 0
    return this.ambient.stay
  }

  /** What there is for those who come by to see. */
  private get around() {
    const { left, right } = this.cameras.main.worldView
    return { left, right, tommy: this.tommyLies }
  }

  private renderAmbient(dt: number) {
    const { ambient } = this
    const busy =
      !!this.closeUp || [...this.actors.values()].some(({ acting }) => acting)
    if (!this.lively || !this.peaceful) ambient.clear()
    // Nobody comes while people do things, but those who are here may stay.
    else if (ambient.busy || !busy) {
      for (const puff of ambient.step(dt, this.around))
        this.spray.burst({
          at: puff,
          colors: puff.kind === "snow" ? FROST : WATER,
          count: puff.count,
          floor: puff.floor,
          over: 6,
          spread: 16,
          up: puff.up,
        })
    }
    const { sprites } = ambient
    while (this.visitors.length < sprites.length)
      this.visitors.push(this.add.image(0, 0, ATLAS, "pixel").setOrigin(0.5, 1))
    for (const [index, image] of this.visitors.entries()) {
      const sprite = sprites[index]
      image.setVisible(!!sprite)
      if (!sprite) continue
      const { alpha = 1, flip = false, frame, layer, x, y } = sprite
      image
        .setFrame(frame)
        // The frame before may have had another size.
        .setOrigin(0.5, 1)
        .setPosition(Math.round(x), Math.round(y))
        .setFlipX(flip)
        .setAlpha(alpha)
        .setDepth(LAYERS[layer])
    }
  }

  private get flapping() {
    return this.time0 < this.swanFlap
  }

  private get hissing() {
    return this.time0 < this.swanHiss
  }

  /** Moves time on by hand while frozen. True while something is going on. */
  advance(dt: number) {
    this.skew += dt
    this.time0 += dt
    this.simulate(dt)
    return (
      this.flights.length > 0 ||
      (!!this.swanAct && !this.swanAct.over) ||
      [...this.actors.values()].some((actor) => actor.walking || actor.acting)
    )
  }

  private simulate(dt: number) {
    stepAll([...this.actors.values()], dt)
    this.swanAct?.step(dt)
    if (this.swanBody.pose !== "swim" || (this.swanAct && !this.swanAct.over)) {
      const { flip, x, y } = this.swanBody
      this.swan.setX(Math.round(x)).setFlipX(flip)
      if (y >= SWAN_Y) this.poolX = this.swan.x
    } else if (this.swanTarget !== null) {
      const dx = this.swanTarget - this.swan.x
      if (Math.abs(dx) > 0.5)
        this.swan
          .setX(this.swan.x + Math.sign(dx) * Math.min(Math.abs(dx), 34 * dt))
          .setFlipX(dx < 0)
      else if (this.swanFaces) this.swan.setFlipX(this.swanFaces === "left")
    } else if (!this.hissing && !this.flapping) {
      this.swanSwum += dt
      this.swan
        .setX(SWAN_X + Math.sin(this.swanSwum * 0.25) * SWAN_ROAM)
        .setFlipX(Math.cos(this.swanSwum * 0.25) < 0)
    }
    if (this.swanBody.pose === "swim") this.poolX = this.swan.x
    this.moveRide(dt)
    for (const actor of this.actors.values()) {
      actor.play(dt)
      this.compose(actor, dt)
      if (actor.wet <= 0) continue
      const drips = Math.floor(actor.wet * 7)
      actor.wet -= dt
      if (this.lively && Math.floor(actor.wet * 7) < drips)
        this.spray.burst({
          at: { x: actor.x, y: actor.y - 9 },
          colors: WATER,
          count: 1,
          floor: actor.y,
          over: 9,
          spread: 5,
          up: 5,
        })
    }
    this.fly(dt)
    this.spray.step(dt)
    if (this.risen !== null) this.risen = Math.min(1, this.risen + dt / RISE.s)
    this.moveHatch(dt)
    this.moveShade(dt)
    this.moveOutside(dt)
    this.moveVeil(dt)
    this.rung = Math.max(0, this.rung - dt)
    this.jolt = Math.max(0, this.jolt - dt)
    this.treadPrints(dt)
    this.moveView(dt)
  }

  private compose(actor: Actor, dt: number) {
    if (actor.shaken <= 0) return
    actor.shaken -= dt
    if (actor.shaken > 0 || actor.walking) return
    if (actor.pose === "caught") actor.pose = "sit"
    if (actor.pose === "braced") actor.pose = "stand"
  }

  /** Prints come as their owner gets there, and go with the scraper. */
  private treadPrints(dt: number) {
    const keeper = this.actors.get("keeper")
    const blade = keeper ? keeper.x + (keeper.flip ? -13 : 13) : 0
    for (const print of this.prints) {
      print.age += dt
      const owner = print.yet && this.actors.get(print.yet)
      if (print.yet && (!owner || Math.abs(owner.x - print.x) < 3))
        print.yet = null
    }
    if (this.trampling) {
      const feet = [...this.actors.values()].filter(({ walking }) => walking)
      this.prints = this.prints.filter(({ x }) =>
        feet.every((actor) => Math.abs(actor.x - x) > 4),
      )
    }
    if (this.scraping)
      this.prints = this.prints.filter(({ x }) => Math.abs(x - blade) > 4)
  }

  private renderActors() {
    // A foot comes down each time the legs are apart.
    const stride = Math.floor(this.time0 * 6)
    const afoot = stride !== this.stride && stride % 2 === 0
    let steps = afoot && !this.listening ? 2 : 0
    this.stride = stride
    const view = this.cameras.main.worldView
    shelter(view.centerX < DOOR.x)
    for (const actor of this.actors.values()) {
      const moving = actor.walking
      const walk = WALK[stride % WALK.length]!
      const outfit = actor.outfit || this.footwear(actor)
      const inClogs = actor.look === "kallfors" && !outfit
      const seen = view.contains(actor.x, actor.y)
      // His clogs carry, so they are heard from out of view as well.
      if (steps && moving && !actor.waiting && (seen || inClogs)) {
        steps--
        const across = (actor.x - view.x) / view.width
        sfx(
          inClogs || outfit === "clogs" ? "clog" : "step",
          (0.5 + Math.random() * 0.3) * (seen ? 1 : 0.6),
          Math.max(0, Math.min(1, across)) * 1.2 - 0.6,
        )
      }
      const look = outfit ? `${actor.look}-${outfit}` : actor.look
      // Hands that hold something out are not at the sides.
      const pose =
        actor.held && actor.pose === "stand"
          ? "work"
          : // To look down at the floor is to doze, but without a sound.
            actor.pose === "down"
            ? "doze"
            : (this.polishes(actor) ?? this.fidgets(actor) ?? actor.pose)
      const frame = actor.waiting
        ? `${look}_stand`
        : moving
          ? `${look}_${actor.stepping ? "crouch" : `walk${walk}`}`
          : `${look}_${pose}${this.exhales(actor, look, pose) ? "1" : ""}`
      const tier =
        actor.y <= SEAT_Y[1] + 0.5 && actor.x < 190
          ? DEPTH.upper
          : actor.y <= SEAT_Y[0] + 0.5 && actor.x < 190
            ? DEPTH.lower
            : // Only in front: the deck is seen from the side, so a step down
              // towards the water would sink their feet into the planks.
              DEPTH.moving + actor.aside * 0.1
      const afloat = actor.pose === "swim" && !moving
      const bob = afloat && !lessMotion() ? Math.sin(this.time0 * 3) : 0
      const y = Math.round(
        actor.y + sinks(actor) - actor.lift + (bob > 0 ? 1 : 0),
      )
      actor.image
        .setFrame(this.textures.get(ATLAS).has(frame) ? frame : `${look}_stand`)
        .setPosition(Math.round(actor.x), y)
        .setFlipX(actor.flip)
        .setDepth(
          actor.acting && !sits(actor)
            ? DEPTH.acting
            : afloat
              ? DEPTH.water - 0.05
              : tier,
        )
      const { height, width } = actor.image
      const shown = actor.clip === null ? height : actor.clip - (y - height)
      if (shown < height) actor.image.setCrop(0, 0, width, Math.max(0, shown))
      else if (actor.image.isCropped) actor.image.setCrop()
      if (actor.held) this.renderHeld(actor, actor.held.image)
    }
  }

  /** Clogs are for the deck. Bullberg has borrowed a pair of his own. */
  private footwear(actor: Actor) {
    if (actor.look === "kallfors" && ROBBED.includes(this.clogs))
      return "robbed"
    if (actor.look === "kallfors")
      return this.clogs !== "worn" || isInside(actor) ? "barefoot" : ""
    return actor.look === "kullberg" && !isInside(actor) ? "clogs" : ""
  }

  /** Whether someone is at the bottom of a breath, each in their own time. */
  private exhales(actor: Actor, look: string, pose: Pose) {
    if (lessMotion()) return false
    if (pose === "write" || pose === "wipe") return this.time0 % 0.5 > 0.25
    if (pose === "hide") return this.time0 % 0.9 > 0.6
    if (pose === "idle" || pose === "stir")
      return actor.look === "pertti" && pose === "idle"
        ? !!CODE[Math.floor(this.time0 * 7) % CODE.length]
        : this.time0 % 0.5 > 0.25
    if (actor.acting) return false
    if (isAsleep(actor)) return this.time0 % BREATH > BREATH / 2
    if (pose === "swim") return this.time0 % 0.9 > 0.45
    if (pose !== "sit" && pose !== "stand") return false
    if (!this.textures.get(ATLAS).has(`${look}_${pose}1`)) return false
    const seed = own(actor)
    return (this.time0 + seed) % (BREATH + (seed % 0.8)) > BREATH * 0.6
  }

  /** Tommy's glasses fog over in the heat, and he takes them off to wipe. */
  private polishes(actor: Actor): Pose | null {
    if (actor.look !== "tommy" || actor.pose !== "sit" || !isInside(actor))
      return null
    if (lessMotion() || actor.acting || this.speaker === "tommy") return null
    const since = (this.time0 + 9) % POLISH.every
    if (since < POLISH.fog) return "fog"
    return since < POLISH.fog + POLISH.wipe ? "wipe" : null
  }

  /** Whoever has nothing to do does what they always do then. */
  private fidgets(actor: Actor): Pose | null {
    const { look, pose } = actor
    if (pose !== "sit" && pose !== "stand") return null
    if (actor.held || actor.walking || actor.acting || lessMotion()) return null
    if (this.speaker === look) return null
    const seed = own(actor)
    const since = (this.time0 + seed * 3) % (RESTLESS.every + (seed % 4))
    if (since > RESTLESS.s) return null
    const habit = pose === "sit" ? "idle" : "stir"
    const outfit = actor.outfit || this.footwear(actor)
    const frame = `${outfit ? `${look}-${outfit}` : look}_${habit}1`
    return this.textures.get(ATLAS).has(frame) ? habit : null
  }

  /** Whether the air is cold enough where someone is for their breath to show. */
  private isCold({ x, y }: Actor) {
    if (this.place) return OUTDOORS.includes(this.place) && x > WIDTH
    return (
      x > DOOR.x + 6 && x < WIDTH && y > 0 && (x < HUT.left || x > HUT.right)
    )
  }

  /** Everyone out in the cold breathes, and faster if they talk or walk. */
  private renderBreath(dt: number) {
    if (!this.lively) this.breath.clear()
    else
      for (const actor of this.actors.values()) {
        const { image } = actor
        const talks = this.talking && this.speaker === actor.look
        const every = talks ? 0.9 : actor.walking ? 1.5 : BREATH
        const count = Math.floor((this.time0 + own(actor)) / every)
        if (count === actor.breaths) continue
        actor.breaths = count
        if (!image.visible || image.alpha < 1 || !this.isCold(actor)) continue
        // Under water there is nothing to breathe.
        const head = headAt(image.frame)
        const top = image.y - image.displayHeight * image.originY + head.y
        if (actor.clip !== null && top + 5 > actor.clip) continue
        const left = image.x - image.displayWidth * image.originX
        const mouth = image.flipX
          ? image.frame.width - 1 - head.x - 8
          : head.x + 8
        this.breath.out(
          { x: Math.round(left + mouth), y: Math.round(top + 5) },
          image.flipX ? -1 : 1,
        )
      }
    this.breath.step(dt)
    this.breath.draw(this.breathLayer)
  }

  /** The needles go for as long as Agda sits still, but for a pause to count. */
  private knits(actor: Actor) {
    if (actor.pose !== "sit" || actor.walking || actor.acting) return 0
    if (lessMotion() || (this.time0 * COUNTS) % 1 > 0.8) return 0
    return WALK[Math.floor(this.time0 / STITCH) % WALK.length]!
  }

  private renderHeld(actor: Actor, held: Phaser.GameObjects.Image) {
    const { depth, x, y } = actor.image
    const lap = isSeated(actor) && !actor.walking
    const [dx, up] =
      actor.held?.what === "scraper"
        ? [8, 6]
        : lap
          ? [6, 7]
          : actor.walking
            ? [6, 9 + (Math.floor(this.time0 * 6) % 2)]
            : (HANDS[actor.pose] ?? [9, 13])
    if (actor.held?.what === "knitting") {
      const stitch = this.knits(actor)
      held.setFrame(`held_knitting${stitch ? `_${stitch}` : ""}`)
    }
    held
      .setPosition(x + (actor.flip ? -dx : dx), y - up)
      .setFlipX(actor.flip)
      .setDepth(depth + 0.05)
  }

  /** The skin beside an eye and the row to shut, if the eyes can shut. */
  private lidOf(frame: Phaser.Textures.Frame) {
    const known = this.skins.get(frame.name)
    if (known !== undefined) return known
    const head = headAt(frame)
    const at = (x: number, y: number) =>
      this.textures.getPixel(head.x + x, head.y + y, ATLAS, frame.name)
    const [top, low, other, skin] = [at(3, 2), at(3, 3), at(6, 3), at(5, 3)]
    // Two dark dots with skin between them. Shades and shut eyes are not.
    const open =
      low && other && skin && skin.alpha > 0 && low.color === other.color
        ? skin.color !== low.color
        : false
    // An eye of two dots is half shut. Under a brow there is one, so all of it.
    const found = open
      ? { row: top?.color === low!.color ? 2 : 3, skin: skin!.color }
      : null
    this.skins.set(frame.name, found)
    return found
  }

  /** Now and then everyone who is awake shuts their eyes for a moment. */
  private renderBlinks() {
    const g = this.lids.clear()
    if (lessMotion()) return
    for (const actor of this.actors.values()) {
      const { image } = actor
      if (!image.visible || actor.acting || actor.walking || isAsleep(actor))
        continue
      // Each of them in their own time, so that they never do it together.
      const seed = own(actor)
      if ((this.time0 + seed) % (3.4 + (seed % 2.6)) > 0.13) continue
      const lid = this.lidOf(image.frame)
      if (!lid) continue
      const head = headAt(image.frame)
      const left = image.x - image.displayWidth * image.originX
      const top = image.y - image.displayHeight * image.originY
      g.fillStyle(lid.skin, 1)
      for (const eye of [3, 6]) {
        const x = image.flipX
          ? image.frame.width - 1 - head.x - eye
          : head.x + eye
        g.fillRect(
          Math.round(left + x),
          Math.round(top + head.y + lid.row),
          1,
          1,
        )
      }
    }
  }

  /** The mouth of whoever speaks opens and shuts for as long as they do. */
  private renderMouth() {
    if (!this.talking || !this.speaker || lessMotion()) return
    const actor = this.actors.get(this.speaker)
    if (!actor || actor.walking || actor.acting) return
    // Not to a beat, so that it does not look like chewing.
    const beat = Math.floor(this.time0 * 9)
    if (Math.sin(beat * 2.4) + Math.sin(beat * 1.1) < 0) return
    const { image } = actor
    if (!image.visible || !this.lidOf(image.frame)) return
    const head = headAt(image.frame)
    const left = image.x - image.displayWidth * image.originX
    const top = image.y - image.displayHeight * image.originY
    const x = image.flipX ? image.frame.width - head.x - 7 : head.x + 5
    this.lids
      .fillStyle(0x15131c, 1)
      .fillRect(Math.round(left + x), Math.round(top + head.y + 5), 2, 1)
      .fillStyle(0x7a2a26, 1)
      .fillRect(Math.round(left + x), Math.round(top + head.y + 6), 2, 1)
  }

  /** Small z's that drift up from whoever is asleep. */
  private renderSnores() {
    const g = this.snores.clear()
    for (const actor of this.actors.values()) {
      if (!isAsleep(actor)) continue
      const from = above(actor, 20, 30, 12)
      for (const part of [0, 0.5]) {
        const age = lessMotion()
          ? 0.3 + part
          : (this.time0 / BREATH / 1.5 + actor.x * 0.13 + part) % 1
        const left = Math.round(from.x + 5 + age * 5)
        const top = Math.round(from.y - age * 14)
        g.fillStyle(0xfffbe8, 1 - age * 0.7)
        for (const [x, y] of LETTER_Z) g.fillRect(left + x, top + y, 1, 1)
      }
    }
  }

  /** The clog Gunde took, in his beak or in the hand of the keeper. */
  private renderStolenClog() {
    const keeper = this.actors.get("keeper")
    const beak = BEAK_AT[this.swanBody.pose] ?? { x: 9, y: 4 }
    const at =
      this.clogs === "keeper" && keeper
        ? { flip: keeper.flip, x: keeper.x, y: keeper.y - 10, off: 9 }
        : {
            flip: this.swan.flipX,
            off: beak.x,
            x: this.swan.x,
            y: this.swan.y - beak.y,
          }
    this.clogPair
      .setVisible(true)
      .setFrame("clog")
      .setPosition(Math.round(at.x + (at.flip ? -at.off : at.off)), at.y)
      .setDepth(DEPTH.marker - 0.2)
  }

  /** Kallfors's clogs, when they are not on his feet. */
  private renderClogs() {
    if (ROBBED.includes(this.clogs)) return this.renderStolenClog()
    const kallfors = this.actors.get("kallfors")
    const at =
      this.clogs === "rack"
        ? SPOT.clogRack
        : this.clogs === "swan"
          ? { x: this.poolX + (this.swan.flipX ? -9 : 9), y: SWAN_Y + 2 }
          : kallfors && isInside(kallfors)
            ? SPOT.clogsInside
            : null
    this.clogPair.setVisible(!!at)
    if (at)
      this.clogPair
        .setFrame(this.clogs === "swan" ? "clog" : "clogs")
        .setPosition(Math.round(at.x), at.y)
        .setDepth(
          this.clogs === "swan" ? DEPTH.water + 0.07 : DEPTH.bench + 0.5,
        )
  }

  /** Drops that run down everyone in the sauna once it gets hot in there. */
  private renderSweat() {
    const hot = this.heat < 1 ? [] : [...this.actors.values()].filter(sits)
    while (this.sweat.length < hot.length)
      this.sweat.push(
        this.add.image(0, 0, ATLAS, "fx_sweat").setDepth(DEPTH.lower + 0.4),
      )
    for (const [index, drop] of this.sweat.entries()) {
      const actor = hot[index]
      const fall = (this.time0 * (0.25 + this.heat * 0.07) + index * 0.37) % 1
      drop.setVisible(!!actor && fall < 0.6)
      if (actor)
        drop.setPosition(
          Math.round(actor.x) + (index % 2 ? 5 : -5),
          Math.round(actor.y + sinks(actor) - 17 + fall * 14),
        )
    }
  }

  /** Smoke from the steamer, for as long as she is stuck. */
  private renderSmoke() {
    const g = this.smoke.clear()
    if (this.bridge !== "stuck") return
    for (let puff = 0; puff < 5; puff++) {
      const age = (this.time0 * 0.14 + puff / 5) % 1
      const size = 2 + Math.round(age * 3)
      g.fillStyle(0x8a94b4, 0.5 * (1 - age)).fillRect(
        Math.round(FUNNEL.x - age * 13 + Math.sin(age * 7 + puff)),
        Math.round(FUNNEL.y - age * 24) - size,
        size + 1,
        size,
      )
    }
  }

  /** Those who live under the ice swim to and fro, each at their own pace. */
  private renderFish() {
    const time = lessMotion() ? 0 : this.time0
    const lies = this.tommyLies
    const meals = lies ? nibblesAt(lies) : []
    for (const [index, image] of this.fish.entries()) {
      const meal = meals[index]
      // In front of what they eat, or behind the ice.
      image.setDepth(meal ? DEPTH.water - 0.065 : DEPTH.deep + 0.01)
      if (meal) {
        this.renderNibble(image, meal, index)
        continue
      }
      const { frame, from, roam, speed, y } = SHOAL[index]!
      const turn = ((time * speed) / roam + from) % 2
      const back = turn > 1
      const beat = Math.floor(time * (frame === "pike" ? 2 : 4) + index) % 2
      image
        .setFrame(`${frame}_${beat}`)
        .setFlipX(back)
        .setPosition(
          Math.round(SHOAL_X[frame] + (back ? 2 - turn : turn) * roam),
          Math.round(y + Math.sin(time * 0.6 + index) * 1.5),
        )
    }
  }

  /** A fish takes a bite of Tommy, turns away and comes back for more. */
  private renderNibble(
    image: Phaser.GameObjects.Image,
    { dx, dy, way }: Nibble,
    index: number,
  ) {
    const still = lessMotion()
    const { away, eats, turned } = nibbling(
      still ? 1 : this.time0 + index * 1.3,
    )
    const chew = eats && !still && Math.floor(this.time0 * 7 + index) % 2
    const beat = still ? 0 : Math.floor(this.time0 * (eats ? 7 : 4)) % 2
    const { x, y } = this.drowned
    image
      .setFrame(`perch_${beat}`)
      .setFlipX(way > 0 === turned)
      .setPosition(
        Math.round(x + dx - way * (4 + away + (chew ? 1 : 0))),
        Math.round(y + dy + away * 0.25),
      )
  }

  private renderIce() {
    const roam = Math.abs(this.poolX - SWAN_X) <= SWAN_ROAM
    const x = roam ? SWAN_X : Math.round(this.poolX)
    // A little more snow at a time, since it takes a while to draw.
    const snow = Math.round(this.weather.lying * 8) / 8
    const drawn = `${this.iceState} ${x} ${snow}`
    if (drawn === this.iceDrawn) return
    this.iceDrawn = drawn
    const g = this.ice.clear()
    const pool = { rx: roam ? SWAN_ROAM + 15 : 18, ry: 9, x, y: SWAN_Y }
    for (const strip of iceStrips(this.iceState, pool, snow))
      g.fillStyle(strip.color).fillRect(strip.x, strip.y, strip.w, 1)
  }

  private renderPrints() {
    const g = this.printLayer.clear()
    for (const print of this.prints) {
      if (print.yet) continue
      const frost = Math.min(1, print.age / 20)
      const color = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0x9fe0ff),
        Phaser.Display.Color.ValueToColor(0xf4f6f8),
        1,
        frost,
      )
      const fill = Phaser.Display.Color.GetColor(color.r, color.g, color.b)
      const top = FLOOR_Y + (print.flip ? 2 : 0)
      const dot = (from: number, w: number, y: number, tone: number, a = 1) =>
        g
          .fillStyle(tone, a)
          .fillRect(
            print.way > 0 ? print.x + from : print.x - from - w,
            y,
            w,
            1,
          )
      // The heel, the ball of the foot and a toe, or the two parts of a sole.
      const parts = print.clog ? TREADS.clog : TREADS.bare
      for (const [from, w] of parts) {
        dot(from, w, top, fill, 0.95)
        dot(from, w, top + 1, frost > 0.5 ? 0x8fb4cc : 0x3f7fa8, 0.8)
      }
      if (!print.clog) {
        dot(-1, 1, top, fill, 0.5)
        dot(2, 1, top + (print.flip ? 0 : 1), fill, 0.9)
      }
      // The frost glitters now and then, one print at a time.
      const glint = Math.sin(this.time0 * 1.7 + print.x * 2.3 + top)
      if (frost > 0.5 && glint > 0.93 && !lessMotion()) dot(1, 1, top, 0xffffff)
    }
  }

  private renderMarkers() {
    const g = this.markers.clear()
    const bob = Math.round(Math.sin(this.time0 * 5) * 2)
    if (this.hotspot) {
      const { x, y } = this.hotspot
      const top = y - 38 + bob
      const glow = 0.75 + Math.sin(this.time0 * 6) * 0.25
      g.fillStyle(0x140c08, 0.9)
        .fillTriangle(x - 7, top - 1, x + 7, top - 1, x, top + 9)
        .fillRect(x - 3, top - 7, 6, 7)
        .fillStyle(0xfff6c0, glow)
        .fillTriangle(x - 5, top, x + 5, top, x, top + 7)
        .fillRect(x - 2, top - 6, 4, 6)
    }
    for (const id of this.sights) {
      const at = this.sightAt(id)
      if (!at) continue
      const left = Math.round(at.x) - 4
      const top = Math.round(at.y) - 5 + Math.round(bob / 2)
      g.fillStyle(0x140c08, 0.9)
      for (const [x, y, w] of LENS)
        g.fillRect(left + x - 1, top + y - 1, w + 2, 3)
      g.fillStyle(0xffcf7a)
      for (const [x, y, w] of LENS) g.fillRect(left + x, top + y, w, 1)
    }
    const speaker = this.speaker ? this.actors.get(this.speaker) : undefined
    // In pitch darkness nobody can see where a voice comes from.
    if (speaker && !this.pitchDark) {
      const tip = above(speaker, 24, 32, 14)
      const x = Math.round(tip.x)
      const top = Math.round(tip.y) + bob
      g.fillStyle(0x140c08).fillTriangle(
        x - 4,
        top - 1,
        x + 4,
        top - 1,
        x,
        top + 4,
      )
      g.fillStyle(0xfff6c0).fillTriangle(x - 3, top, x + 3, top, x, top + 3)
    }
  }

  /** Where the mark over someone to look at is, if they can be seen. */
  private sightAt(id: Cast | "gunde") {
    if (this.pitchDark) return null
    if (id !== "gunde" && !this.actors.get(id)?.image.visible) return null
    const at = this.anchor(id)
    return at && { x: at.x, y: at.y - 2 }
  }

  private moveView(dt: number) {
    const jolt = this.jolt > 0 ? Math.sign(Math.sin(this.time0 * 70)) : 0
    this.view.step(dt, jolt)
  }

  /** The face the view has moved in on, unless motion is unwelcome. */
  private get nearFace() {
    if (!this.closeUp || lessMotion()) return null
    const actor = this.actors.get(this.closeUp)
    if (!actor) return null
    const face = faceOf(actor)
    const lit = this.byLantern ? this.lanternLight : null
    // Those who share the light are seen together, with it in the middle.
    return lit && Math.abs(face.x - lit.x) < BESIDE
      ? { x: lit.x, y: face.y }
      : face
  }

  /**
   * The middle of what the lantern lights: the keeper and those beside. It is
   * held out over the water as Tommy comes up there.
   */
  get lanternLight() {
    const keeper = this.actors.get("keeper")
    if (!keeper) return null
    const lit = [...this.actors.values()]
      .filter(({ x }) => Math.abs(x - keeper.x) < BESIDE)
      .map(({ x }) => x)
    const afloat = drownedAt(this.hour)?.look === "afloat"
    const down = afloat && lit.length === 1 ? (this.risen ?? 0) * 17 : 0
    return {
      x: (Math.min(...lit) + Math.max(...lit)) / 2 + down / 4,
      y: keeper.y - 14 + down,
    }
  }

  /** Slows time down to look closely at something, or lets it go again. */
  slowly(point: Point | null, pace = SLOW) {
    this.pace = point ? pace : 1
    this.focus(point, point && !lessMotion() ? CLOSE_ZOOM : null)
  }

  setBase(point: Point | null) {
    this.view.setBase(point)
  }

  /** Shows a new set as it is, with nothing still on its way. */
  snapCamera() {
    this.arrive()
    this.view.snap()
  }

  private arrive() {
    this.pace = 1
    this.weather = this.forecast
  }

  anchor(id: Cast | "gunde") {
    if (id === "gunde")
      return { x: this.swan.x, y: this.swan.y - (this.flapping ? 28 : 16) }
    const actor = this.actors.get(id)
    return actor ? above(actor, 24, 30, 14) : null
  }

  project(x: number, y: number) {
    const view = this.cameras.main.worldView
    return { x: (x - view.x) / view.width, y: (y - view.y) / view.height }
  }

  /** Whether a tap there is on the swan, where he can be seen. */
  onSwan(fx: number, fy: number) {
    const view = this.cameras.main.worldView
    const x = view.x + fx * view.width
    const y = view.y + fy * view.height
    return (
      !this.night.visible &&
      y > FLOOR_Y + 2 &&
      Math.hypot(this.swan.x - x, this.swan.y - 7 - y) < 13
    )
  }

  pick(fx: number, fy: number): Pick {
    const view = this.cameras.main.worldView
    const x = view.x + fx * view.width
    const y = view.y + fy * view.height
    if (this.onSwan(fx, fy)) return { id: "gunde", kind: "actor" }
    if (this.hotspot) {
      const spot = this.hotspot
      if (Math.abs(spot.x - x) < 16 && y > spot.y - 44 && y < spot.y + 8)
        return { kind: "hotspot" }
    }
    // The mark over someone is as good as they are.
    for (const id of this.sights) {
      const at = this.sightAt(id)
      if (at && Math.hypot(at.x - x, at.y - y) < 8) return { id, kind: "actor" }
    }
    let best: { d: number; id: Cast } | null = null
    for (const actor of this.actors.values()) {
      if (actor.look === "keeper") continue
      const lying = actor.pose === "sleep"
      const cy = actor.y - (lying ? 5 : isSeated(actor) ? 10 : 14)
      const d = Math.hypot(actor.x - x, (cy - y) * 0.7)
      if (d < 14 && (!best || d < best.d)) best = { d, id: actor.look }
    }
    if (best) return { id: best.id, kind: "actor" }
    if (Math.hypot(this.swan.x - x, this.swan.y - 8 - y) < 12)
      return { id: "gunde", kind: "actor" }
    return null
  }
}
