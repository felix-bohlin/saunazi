import Phaser from "phaser"
import type { ArrivalKind, GuestKind, NaziKind } from "../../shared/nights.ts"
import { seatX } from "../sim/world.ts"
import {
  areaOf,
  DOOR_X,
  FLOOR_Y,
  HEIGHT,
  LANDING_X,
  PLUNGE_X,
  STOVE_X,
  WATER_Y,
  WIDTH,
} from "../sim/layout.ts"
import { ARRIVAL_TIME, arrivalAge } from "../sim/nazis.ts"
import { dancing, POLE_X } from "../sim/traditions.ts"
import type {
  Guest,
  Nazi,
  NightState,
  SimEvent,
  Speaker,
} from "../sim/types.ts"
import { AllyFx } from "./ally-fx.ts"
import { focusX, scrollFor, scrollTop, settle } from "./camera.ts"
import {
  HEADROOM,
  PERSON_H,
  SEAT_ORIGIN,
  STAND_ORIGIN,
  SWIM_ORIGIN,
} from "./people.ts"
import { Sky } from "./sky.ts"
import { TraditionFx } from "./tradition-fx.ts"
import { pick } from "./input.ts"
import {
  BASKET,
  BENCH_Y,
  BRIDGE_LAMPS,
  BRIDGE_Y,
  BUCKET,
  CRANE_LIGHTS,
  CRATE,
  DOOR,
  FIRE,
  INTERIOR_LAMP,
  LOWER_BENCH_X,
  PLUNGE,
  SEAT_Y,
  STONES,
  STOVE,
  STRING_LIGHTS,
  WOODPILE,
} from "./scenery.ts"
import type { Session } from "./session.ts"

export const ATLAS = "sprites"

// Frame-name suffixes of the outfits a guest kind can be drawn in.
const OUTFITS = ["", "2", "3", "4"]
const JUMP_SECONDS = 0.35
const ZEPPELIN_Y = 62

const DEPTH = {
  back: 1,
  bench: 3,
  front: 6,
  fx: 8,
  haze: 7,
  people: 4,
  upper: 2,
  water: 5,
}

type Pose = {
  angle?: number
  flip: boolean
  frame: string
  origin: number
  x: number
  y: number
}

type Actor = {
  arriveTotal: number
  bar?: {
    back: Phaser.GameObjects.Rectangle
    fill: Phaser.GameObjects.Rectangle
  }
  hitUntil: number
  image: Phaser.GameObjects.Image
  jumpUntil: number
  lastX: number
  facing: boolean
  movingUntil: number
  snapUntil: number
  tell?: Phaser.GameObjects.Image
}

type Vehicle = {
  born: number
  image: Phaser.GameObjects.Image
  leaving: boolean
  naziIds: number[]
  via: ArrivalKind
}

export type Anchor = { x: number; y: number }

export type SceneHooks = {
  onEvents: (events: SimEvent[]) => void
  onFrame: (scene: NightScene) => void
}

const DANCERS = new Set<Guest["state"]>(["beer", "rest", "sing", "wait"])

const swimBob = (time: number, id: number) =>
  Math.round(Math.sin(time * 3 + id) * 0.8)

export class NightScene extends Phaser.Scene {
  hooks!: SceneHooks
  session!: Session
  private actors = new Map<string, Actor>()
  private allyFx!: AllyFx
  private bridgeLamps: Phaser.GameObjects.Image[] = []
  sky!: Sky
  private unlit = new WeakSet<Phaser.GameObjects.GameObject>()
  private basket!: Phaser.GameObjects.Image
  private bucket!: Phaser.GameObjects.Image
  private cars: { image: Phaser.GameObjects.Image; speed: number }[] = []
  private clock = 0
  private craneLights: Phaser.GameObjects.Image[] = []
  private crate!: Phaser.GameObjects.Image
  private door!: Phaser.GameObjects.Image
  private fire!: Phaser.GameObjects.Image
  private haze!: Phaser.GameObjects.Rectangle
  private ice!: Phaser.GameObjects.Image
  private lamp!: Phaser.GameObjects.Image
  private nextNote = 0
  private nextSteam = 0
  private objects = new Map<number, Phaser.GameObjects.Image>()
  private outfits = new Map<number, string>()
  private requests = new Map<number, Phaser.GameObjects.Image>()
  private stones!: Phaser.GameObjects.Image
  private stringLights: Phaser.GameObjects.Image[] = []
  private traditionFx!: TraditionFx
  private vehicles: Vehicle[] = []
  private clipboards = new Map<number, Phaser.GameObjects.Image>()
  private woodpile!: Phaser.GameObjects.Image
  private logs!: Phaser.GameObjects.Image
  private zzz!: Phaser.GameObjects.Image
  private doorFlapUntil = 0

  constructor() {
    super("night")
  }

  init(data: { hooks: SceneHooks; session: Session }) {
    this.session = data.session
    this.hooks = data.hooks
    this.actors = new Map()
    this.objects = new Map()
    this.outfits = new Map()
    this.requests = new Map()
    this.clipboards = new Map()
    this.parachutes = new Map()
    this.vehicles = []
    this.cars = []
    this.craneLights = []
    this.stringLights = []
    this.bridgeLamps = []
    this.unlit = new WeakSet()
    this.clock = 0
    this.nextNote = 0
    this.nextSteam = 0
    this.doorFlapUntil = 0
  }

  create() {
    this.sky = new Sky(this, ATLAS, this.session.state)
    this.createScenery()
    this.allyFx = new AllyFx(this, {
      atlas: ATLAS,
      burst: (frame, x, y) => this.burst(frame, x, y),
      clock: () => this.clock,
      depth: DEPTH,
      floatUp: (frame, x, y, tint) => this.floatUp(frame, x, y, tint),
      nazi: (id) => this.actors.get(`n${id}`)?.image,
      puff: (x, y, size) => this.puff(x, y, size),
    })
    this.traditionFx = new TraditionFx(
      this,
      {
        atlas: ATLAS,
        burst: (frame, x, y) => this.burst(frame, x, y),
        clock: () => this.clock,
        depth: DEPTH,
        floatUp: (frame, x, y, tint) => this.floatUp(frame, x, y, tint),
        image: (key) => this.actors.get(key)?.image,
        lamps: () => this.sky.lighting.lamps,
        unlit: (image) => this.unlit.add(image),
      },
      this.session.state,
    )
    const camera = this.cameras.main
    camera.setBounds(0, 0, WIDTH, HEIGHT)
    camera.scrollX = scrollFor(focusX(this.session.state), camera.width)
    camera.scrollY = scrollTop(camera.height)
    // A continued night can start with boats already on their way in.
    for (const nazi of this.session.state.nazis)
      if (nazi.state === "arrive")
        this.spawnVehicle(nazi.arrival, nazi.id, arrivalAge(nazi))
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      const command = pick(this.session.state, pointer.worldX, pointer.worldY)
      this.session.note(
        `tap ${Math.round(pointer.worldX)},${Math.round(pointer.worldY)} ${command?.type ?? "nothing"}`,
      )
      if (command) this.session.queue(command)
      else this.ping(pointer.worldX, pointer.worldY)
    })
  }

  private createScenery() {
    const s = this.session.state
    for (const light of CRANE_LIGHTS)
      this.craneLights.push(
        this.add
          .image(light.x, light.y, ATLAS, "glow_red")
          .setBlendMode(Phaser.BlendModes.ADD),
      )
    for (const lamp of BRIDGE_LAMPS)
      this.bridgeLamps.push(
        this.add
          .image(lamp.x + 1, lamp.y, ATLAS, "glow_small")
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.7),
      )
    for (let index = 0; index < 6; index++) {
      const forward = index % 2 === 0
      const image = this.add
        .image(
          Math.random() * WIDTH,
          BRIDGE_Y + (forward ? 1 : 2),
          ATLAS,
          "pixel",
        )
        .setDisplaySize(3, 1)
        .setTint(forward ? 0xfff2c0 : 0xff5a4a)
      this.unlit.add(image)
      this.cars.push({ image, speed: (forward ? 1 : -1) * (18 + index * 4) })
    }
    for (const light of STRING_LIGHTS)
      this.stringLights.push(
        this.add
          .image(light.x, light.y, ATLAS, "glow_small")
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.8),
      )
    this.lamp = this.add
      .image(INTERIOR_LAMP.x, INTERIOR_LAMP.y, ATLAS, "glow_lamp")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2)
      .setAlpha(0.35)
    this.stones = this.add
      .image(STONES.x, STONES.y, ATLAS, "glow_stones")
      .setBlendMode(Phaser.BlendModes.ADD)
    this.fire = this.add.image(FIRE.x, FIRE.y, ATLAS, "fire_0").setOrigin(0, 0)
    this.basket = this.add
      .image(BASKET.x, BASKET.y, ATLAS, "basket_4")
      .setOrigin(0.5, 1)
    this.bucket = this.add
      .image(BUCKET.x, BUCKET.y, ATLAS, "bucket_full")
      .setOrigin(0.5, 1)
    this.door = this.add
      .image(DOOR.x, DOOR.y, ATLAS, "door_closed")
      .setOrigin(0, 0)
    this.woodpile = this.add
      .image(WOODPILE.x, WOODPILE.y, ATLAS, "woodpile_4")
      .setOrigin(0.5, 1)
    this.crate = this.add
      .image(CRATE.x, CRATE.y, ATLAS, "crate_3")
      .setOrigin(0.5, 1)
    this.ice = this.add
      .image(PLUNGE.x, FLOOR_Y + 11, ATLAS, "ice_1")
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.water)
      .setAlpha(0)
    this.add
      .image(LOWER_BENCH_X, SEAT_Y[0], ATLAS, "bench_front")
      .setOrigin(0, 0)
      .setDepth(DEPTH.bench)
    this.haze = this.add
      .rectangle(40, 81, DOOR_X - 44, FLOOR_Y - 81, 0xf4f1e8, 1)
      .setOrigin(0, 0)
      .setDepth(DEPTH.haze)
      .setAlpha(0)
    this.logs = this.add
      .image(0, 0, ATLAS, "logs")
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.people + 0.5)
    this.zzz = this.add
      .image(0, 0, ATLAS, "fx_zzz")
      .setDepth(DEPTH.fx)
      .setVisible(false)
    for (const image of [
      this.fire,
      this.basket,
      this.bucket,
      this.door,
      this.woodpile,
      this.crate,
    ])
      image.setDepth(DEPTH.back)
    this.updateScenery(s, 0)
  }

  override update(_time: number, delta: number) {
    const seconds = delta / 1000
    this.clock += seconds
    const events = this.session.advance(seconds)
    if (events.length > 0) {
      this.handleEvents(events)
      this.hooks.onEvents(events)
    }
    const s = this.session.state
    this.updateScenery(s, seconds)
    this.updateObjects(s)
    this.updateHost(s)
    this.updateGuests(s)
    this.updateVisitor(s)
    this.updateNazis(s)
    this.allyFx.update(s, seconds)
    this.traditionFx.update(s)
    this.updateVehicles(s, seconds)
    this.light()
    this.updateCamera(s, seconds)
    this.hooks.onFrame(this)
  }

  private updateCamera(s: NightState, seconds: number) {
    const camera = this.cameras.main
    const target = scrollFor(focusX(s), camera.width)
    camera.scrollX = settle(camera.scrollX, target, seconds)
    camera.scrollY = scrollTop(camera.height)
  }

  get view() {
    const camera = this.cameras.main
    return {
      height: camera.height,
      scroll: camera.scrollX,
      top: camera.scrollY,
      width: camera.width,
    }
  }

  project(x: number, y: number) {
    const view = this.view
    return {
      left: `${((x - view.scroll) / view.width) * 100}%`,
      top: `${((y - view.top) / view.height) * 100}%`,
    }
  }

  anchor(actor: Speaker, id: number): Anchor | null {
    const key =
      actor === "host" || actor === "visitor"
        ? actor
        : `${actor === "guest" ? "g" : "n"}${id}`
    const found = this.actors.get(key)
    if (!found || !found.image.visible) return null
    const image = found.image
    const top = image.y - image.displayHeight * image.originY
    return { x: image.x, y: top + HEADROOM + 4 }
  }

  private updateScenery(s: NightState, seconds: number) {
    const t = this.clock
    this.sky.update(s, seconds)
    const lamps = this.sky.lighting.lamps
    this.craneLights.forEach((light, index) =>
      light.setAlpha(
        (Math.sin(t * 2 + index * 1.7) > 0.2 ? 1 : 0.1) * (0.35 + lamps * 0.65),
      ),
    )
    this.stringLights.forEach((light, index) =>
      light.setAlpha((0.65 + Math.sin(t * 5 + index * 2.3) * 0.12) * lamps),
    )
    for (const lamp of this.bridgeLamps) lamp.setAlpha(0.7 * lamps)
    for (const car of this.cars) {
      car.image.x += car.speed * seconds
      if (car.image.x > WIDTH + 10) car.image.x = -10
      if (car.image.x < -10) car.image.x = WIDTH + 10
    }
    const burning = s.sauna.logs.length
    this.fire.setVisible(burning > 0)
    this.fire.setFrame(`fire_${Math.floor(t * 8) % 3}`)
    this.fire.setAlpha(Math.min(1, 0.5 + burning * 0.2))
    this.stones.setAlpha(Phaser.Math.Clamp((s.sauna.stones - 90) / 260, 0, 0.9))
    this.lamp.setAlpha(0.3 + Math.sin(t * 7) * 0.02)
    this.haze.setAlpha(Math.min(0.32, s.sauna.steam * 0.22))

    const basket = s.supplies.basket
    this.basket.setFrame(`basket_${Math.min(4, Math.ceil(basket / 2))}`)
    const bucket = s.supplies.bucket
    this.bucket.setFrame(
      bucket === null || bucket > 0 ? "bucket_full" : "bucket_empty",
    )
    const pile = s.supplies.woodpile
    const pileMax = Math.max(1, s.night.woodpile)
    this.woodpile.setFrame(
      `woodpile_${pile <= 0 ? 0 : Math.max(1, Math.ceil((pile / pileMax) * 4))}`,
    )
    this.crate.setFrame(`crate_${Math.min(3, Math.ceil(s.supplies.beer / 2))}`)
    this.ice.setAlpha(s.supplies.ice >= 1 ? 1 : s.supplies.ice * 0.6)
    this.ice.setFrame(s.supplies.ice >= 1 ? "ice_1" : "ice_0")

    const crossing = [
      s.host.x,
      ...s.guests.map((guest) => guest.x),
      ...s.nazis.map((nazi) => nazi.x),
    ].some((x) => Math.abs(x - DOOR_X) < 7)
    const flapping =
      this.doorFlapUntil > t ||
      s.nazis.some(
        (nazi) => nazi.state === "windup" && nazi.antic === "doorFlap",
      )
    const open = crossing || (flapping && Math.floor(t * 6) % 2 === 0)
    this.door.setFrame(open ? "door_open" : "door_closed")

    if (s.sauna.steam > 0.25 && t > this.nextSteam) {
      this.nextSteam = t + 0.5 / s.sauna.steam
      this.puff(STOVE_X + Phaser.Math.Between(-14, 40), 118, 0)
    }
  }

  private updateObjects(s: NightState) {
    const seen = new Set<number>()
    for (const object of s.objects) {
      seen.add(object.id)
      let image = this.objects.get(object.id)
      if (!image) {
        image = this.add.image(
          object.x,
          FLOOR_Y,
          ATLAS,
          object.kind === "sausage" ? "sausage" : "gramophone_0",
        )
        image.setOrigin(0.5, 1).setDepth(DEPTH.people + 0.3)
        this.objects.set(object.id, image)
        this.pop(image)
      }
      if (object.kind === "sausage") image.setPosition(STOVE_X, STOVE.top - 2)
      else
        image
          .setPosition(object.x, FLOOR_Y)
          .setFrame(`gramophone_${Math.floor(this.clock * 4) % 2}`)
    }
    for (const [id, image] of this.objects)
      if (!seen.has(id)) {
        image.destroy()
        this.objects.delete(id)
      }
    const playlist = s.effects.playlistLeft > 0
    if (this.clock > this.nextNote) {
      this.nextNote = this.clock + 0.45
      for (const object of s.objects) {
        if (object.kind === "gramophone" && !playlist)
          this.floatUp("fx_note", object.x + 4, FLOOR_Y - 14, 0xffe3a3)
        if (object.kind === "sausage")
          this.floatUp("stink_0", STOVE_X, STOVE.top - 6, 0xffffff)
      }
    }
  }

  private actor(key: string, frame: string, x: number) {
    let actor = this.actors.get(key)
    if (!actor) {
      actor = {
        arriveTotal: 0,
        facing: false,
        hitUntil: 0,
        image: this.add.image(x, FLOOR_Y, ATLAS, frame).setDepth(DEPTH.people),
        jumpUntil: 0,
        lastX: x,
        movingUntil: 0,
        snapUntil: 0,
      }
      this.actors.set(key, actor)
    }
    return actor
  }

  private place(actor: Actor, pose: Pose, depth: number) {
    const jump =
      actor.jumpUntil > this.clock
        ? Math.round(
            Math.sin(
              ((actor.jumpUntil - this.clock) / JUMP_SECONDS) * Math.PI,
            ) * 4,
          )
        : 0
    actor.image
      .setFrame(pose.frame)
      .setOrigin(0.5, pose.origin)
      .setPosition(Math.round(pose.x), Math.round(pose.y) - jump)
      .setFlipX(pose.flip)
      .setAngle(pose.angle ?? 0)
      .setDepth(depth + pose.x * 0.0001)
      .setVisible(true)
  }

  private moving(actor: Actor, x: number) {
    if (Math.abs(x - actor.lastX) > 0.01) {
      actor.facing = x < actor.lastX
      actor.movingUntil = this.clock + 0.15
    }
    actor.lastX = x
    return actor.movingUntil > this.clock
  }

  private walkFrame(name: string) {
    return `${name}_walk${Math.floor(this.clock * 6) % 2}`
  }

  private prune(prefix: string, alive: Set<string>) {
    for (const [key, actor] of this.actors) {
      if (!key.startsWith(prefix) || alive.has(key)) continue
      actor.image.destroy()
      actor.tell?.destroy()
      actor.bar?.back.destroy()
      actor.bar?.fill.destroy()
      this.actors.delete(key)
    }
  }

  private updateHost(s: NightState) {
    const host = s.host
    const x = this.session.lerp("host", host.x)
    const actor = this.actor("host", "host_stand", x)
    const walking = this.moving(actor, x)
    const t = host.stateTime
    let pose: Pose = {
      flip: actor.facing,
      frame: "host_stand",
      origin: STAND_ORIGIN,
      x,
      y: FLOOR_Y,
    }
    switch (host.state) {
      case "walk":
        pose.frame = walking ? this.walkFrame("host") : "host_stand"
        break
      case "work":
      case "schhh": {
        const target =
          host.task?.type === "fetchWood"
            ? x + 10
            : host.task?.type === "chopIce"
              ? PLUNGE_X
              : STOVE_X
        pose = {
          ...pose,
          flip: host.state === "work" ? target < x : actor.facing,
          frame: "host_work",
        }
        break
      }
      case "bench":
        pose = {
          ...pose,
          flip: false,
          frame: host.beer ? "host_drink" : "host_sit",
          origin: SEAT_ORIGIN,
          y: BENCH_Y,
        }
        break
      case "plunge":
        pose = {
          ...pose,
          frame: "host_hit",
          y: FLOOR_Y + (WATER_Y + 8 - FLOOR_Y) * Math.min(1, t / 0.5),
        }
        break
      case "swim":
        pose = {
          ...pose,
          frame: "host_swim",
          origin: SWIM_ORIGIN,
          y: WATER_Y + swimBob(this.clock, 0),
        }
        break
      case "climb":
        pose = {
          ...pose,
          frame: "host_stand",
          y: WATER_Y + 10 - (WATER_Y + 10 - FLOOR_Y) * Math.min(1, t / 0.8),
        }
        break
      case "fainted":
        pose = {
          ...pose,
          angle: actor.facing ? 90 : -90,
          frame: "host_stand",
          origin: 0.5,
          y: FLOOR_Y - 6,
        }
        break
      case "idle":
        break
    }
    this.place(actor, pose, DEPTH.people + 0.2)
    this.logs
      .setVisible(host.carrying > 0)
      .setPosition(Math.round(x), FLOOR_Y - 25)
      .setDepth(DEPTH.people + 0.3)
    this.zzz
      .setVisible(host.state === "fainted")
      .setPosition(
        Math.round(x) + 6,
        FLOOR_Y - 18 - Math.sin(this.clock * 3) * 2,
      )
    if (s.night.hostHeat && host.heat > 75 && Math.random() < 0.04)
      this.sweat(x, FLOOR_Y - 25)
  }

  /** The outfit fewest guests of this kind are wearing right now. */
  private dress(guest: Guest) {
    const worn = this.outfits.get(guest.id)
    if (worn) return worn
    const kind: GuestKind = guest.kind
    const atlas = this.textures.get(ATLAS)
    const looks = OUTFITS.map((suffix) => `${kind}${suffix}`).filter((name) =>
      atlas.has(`${name}_stand`),
    )
    const inUse = [...this.outfits.values()]
    const wearers = (look: string) =>
      inUse.filter((other) => other === look).length
    const fewest = Math.min(...looks.map(wearers))
    const look = looks.find((name) => wearers(name) === fewest) ?? kind
    this.outfits.set(guest.id, look)
    return look
  }

  private guestPose(guest: Guest, actor: Actor, x: number): Pose {
    const kind = this.dress(guest)
    const walking = this.moving(actor, x)
    const base: Pose = {
      flip: actor.facing,
      frame: `${kind}_stand`,
      origin: STAND_ORIGIN,
      x,
      y: FLOOR_Y,
    }
    if (actor.hitUntil > this.clock) {
      const seated = guest.state === "sauna" && guest.seat !== null
      return {
        ...base,
        frame: `${kind}_hit`,
        y: seated ? SEAT_Y[(guest.seat ?? 0) < 5 ? 1 : 0] : FLOOR_Y,
      }
    }
    switch (guest.state) {
      case "sauna": {
        const tier = guest.seat !== null && guest.seat < 5 ? 1 : 0
        return {
          ...base,
          flip: true,
          frame: `${kind}_sit`,
          origin: SEAT_ORIGIN,
          x: seatX(guest.seat ?? 0),
          y: SEAT_Y[tier],
        }
      }
      case "beer":
        return {
          ...base,
          flip: false,
          frame: `${kind}_drink`,
          origin: SEAT_ORIGIN,
          y: BENCH_Y,
        }
      case "plunge": {
        const t = guest.stateTime
        if (t < 0.5)
          return {
            ...base,
            frame: `${kind}_hit`,
            y: FLOOR_Y + (WATER_Y + 8 - FLOOR_Y) * (t / 0.5),
          }
        return {
          ...base,
          frame: `${kind}_swim`,
          origin: SWIM_ORIGIN,
          y: WATER_Y + swimBob(this.clock, guest.id),
        }
      }
      case "stormOff":
        return {
          ...base,
          frame: `${kind}_flee${Math.floor(this.clock * 8) % 2}`,
        }
      default:
        return {
          ...base,
          frame: walking ? this.walkFrame(kind) : `${kind}_stand`,
        }
    }
  }

  private dancePose(guest: Guest, pose: Pose, slot: number, count: number) {
    const phase = this.clock * 1.4 + (slot / count) * Math.PI * 2
    const behind = Math.sin(phase) < 0
    const hop = Math.abs(Math.sin(this.clock * 7 + slot)) * 3
    return {
      depth: behind ? DEPTH.back - 0.2 : DEPTH.people,
      pose: {
        ...pose,
        angle: 0,
        flip: !behind,
        frame: this.walkFrame(this.dress(guest)),
        origin: STAND_ORIGIN,
        x: POLE_X + Math.cos(phase) * 20,
        y: FLOOR_Y - (behind ? 2 : 0) - hop,
      },
    }
  }

  private updateGuests(s: NightState) {
    const alive = new Set<string>()
    const dancers = dancing(s)
      ? s.guests.filter((guest) => DANCERS.has(guest.state))
      : []
    for (const id of this.outfits.keys())
      if (!s.guests.some((guest) => guest.id === id)) this.outfits.delete(id)
    for (const guest of s.guests) {
      const key = `g${guest.id}`
      alive.add(key)
      const x = this.session.lerp(key, guest.x)
      const actor = this.actor(key, `${this.dress(guest)}_stand`, x)
      const upper =
        guest.state === "sauna" && guest.seat !== null && guest.seat < 5
      const slot = dancers.indexOf(guest)
      const { depth, pose } =
        slot >= 0
          ? this.dancePose(
              guest,
              this.guestPose(guest, actor, x),
              slot,
              dancers.length,
            )
          : {
              depth: upper ? DEPTH.upper : DEPTH.people,
              pose: this.guestPose(guest, actor, x),
            }
      this.place(actor, pose, depth)
      this.updateRequest(guest, pose)
    }
    for (const [id, image] of this.requests)
      if (!s.guests.some((guest) => guest.id === id && guest.request)) {
        image.destroy()
        this.requests.delete(id)
      }
    this.prune("g", alive)
  }

  private updateRequest(guest: Guest, pose: Pose) {
    if (!guest.request) return
    let image = this.requests.get(guest.id)
    if (!image) {
      image = this.add.image(0, 0, ATLAS, "fx_drop").setDepth(DEPTH.fx)
      this.unlit.add(image)
      this.requests.set(guest.id, image)
      this.pop(image)
    }
    const top = pose.y - PERSON_H * pose.origin + HEADROOM
    image.setPosition(
      Math.round(pose.x),
      Math.round(top + 2 + Math.sin(this.clock * 6) * 1.5),
    )
  }

  private updateVisitor(s: NightState) {
    const tomte = s.tradition.tomte
    if (!tomte) {
      this.prune("visitor", new Set())
      return
    }
    const x = this.session.lerp("visitor", tomte.x)
    const actor = this.actor("visitor", "tomte_stand", x)
    const walking = this.moving(actor, x)
    const knock = Math.floor(this.clock * 5) % 2 === 0
    const frame =
      tomte.state === "arrive"
        ? walking
          ? this.walkFrame("tomte")
          : "tomte_stand"
        : tomte.state === "knock"
          ? knock
            ? "tomte_work"
            : "tomte_stand"
          : "tomte_work"
    this.place(
      actor,
      {
        flip: tomte.state === "knock" || actor.facing,
        frame,
        origin: STAND_ORIGIN,
        x,
        y: FLOOR_Y,
      },
      DEPTH.people + 0.05,
    )
  }

  private nazisPose(nazi: Nazi, actor: Actor, x: number): Pose {
    const kind: NaziKind = nazi.kind
    const walking = this.moving(actor, x)
    const base: Pose = {
      flip: actor.facing,
      frame: `${kind}_stand`,
      origin: STAND_ORIGIN,
      x,
      y: FLOOR_Y,
    }
    if (actor.snapUntil > this.clock) return { ...base, frame: `${kind}_snap` }
    if (
      nazi.state === "idle" &&
      areaOf(nazi.x) === "deck" &&
      dancing(this.session.state)
    )
      return {
        ...base,
        frame: Math.floor(this.clock * 4) % 2 ? `${kind}_hit` : `${kind}_stand`,
      }
    switch (nazi.state) {
      case "arrive":
        return this.arrivalPose(nazi, actor, base)
      case "idle":
        if (nazi.seat !== null && Math.abs(nazi.x - seatX(nazi.seat)) < 1) {
          const tier = nazi.seat < 5 ? 1 : 0
          return {
            ...base,
            flip: true,
            frame: `${kind}_sit`,
            origin: SEAT_ORIGIN,
            y: SEAT_Y[tier],
          }
        }
        return base
      case "windup": {
        const frame = Math.floor(this.clock * 8) % 2
        switch (nazi.antic) {
          case "pushups":
            return {
              ...base,
              frame: `${kind}_push${Math.floor(this.clock * 4) % 2}`,
            }
          case "achtung":
            return { ...base, frame: `${kind}_hit`, y: FLOOR_Y }
          case "cannonball":
          case "beerRaid":
            return { ...base, frame: this.walkFrame(kind) }
          case "towelSnap":
            return { ...base, frame: `${kind}_windup${frame}` }
          default:
            return { ...base, frame: `${kind}_work` }
        }
      }
      case "splash":
        return {
          ...base,
          frame: `${kind}_swim`,
          origin: SWIM_ORIGIN,
          x: PLUNGE_X,
          y: WATER_Y + swimBob(this.clock, nazi.id),
        }
      case "flee":
        return {
          ...base,
          frame: `${kind}_flee${Math.floor(this.clock * 10) % 2}`,
        }
      case "swimAway":
        return {
          ...base,
          flip: false,
          frame: `${kind}_swim`,
          origin: SWIM_ORIGIN,
          y: WATER_Y + 2 + swimBob(this.clock, nazi.id),
        }
      default:
        return {
          ...base,
          frame: walking ? this.walkFrame(kind) : `${kind}_stand`,
        }
    }
  }

  private arrivalPose(nazi: Nazi, actor: Actor, base: Pose): Pose {
    if (actor.arriveTotal === 0)
      actor.arriveTotal = Math.max(nazi.stateTime, 0.1)
    const progress = 1 - nazi.stateTime / actor.arriveTotal
    const vehicle = this.vehicles.find((candidate) =>
      candidate.naziIds.includes(nazi.id),
    )
    const index = vehicle ? vehicle.naziIds.indexOf(nazi.id) : 0
    switch (nazi.arrival) {
      case "dinghy":
        return {
          ...base,
          flip: true,
          x: (vehicle?.image.x ?? LANDING_X.dinghy) - 8 + index * 8,
          y: 168,
        }
      case "uboat": {
        const image = vehicle?.image
        const hatch = image ? image.y - 22 : HEIGHT
        const rise = Math.min(1, Math.max(0, (progress - 0.55) * 3))
        return {
          ...base,
          flip: true,
          x: (image?.x ?? LANDING_X.uboat) - 2,
          y: hatch + 10 - rise * 10,
          origin: STAND_ORIGIN,
        }
      }
      case "parachute": {
        const y = -10 + (FLOOR_Y + 10) * Math.min(1, progress * 1.05)
        return { ...base, frame: `${nazi.kind}_hit`, x: nazi.x, y }
      }
      case "zeppelin": {
        const image = vehicle?.image
        const drop = Math.max(0, (progress - 0.5) * 2)
        const top = (image?.y ?? ZEPPELIN_Y) + 22
        return {
          ...base,
          frame: `${nazi.kind}_hit`,
          x: image?.x ?? LANDING_X.zeppelin,
          y: top + (FLOOR_Y - top) * drop,
        }
      }
    }
  }

  private updateNazis(s: NightState) {
    const alive = new Set<string>()
    for (const nazi of s.nazis) {
      const key = `n${nazi.id}`
      alive.add(key)
      const x = this.session.lerp(key, nazi.x)
      const actor = this.actor(key, `${nazi.kind}_stand`, x)
      const pose = this.nazisPose(nazi, actor, x)
      const upper =
        nazi.state === "idle" &&
        nazi.seat !== null &&
        nazi.seat < 5 &&
        pose.origin === SEAT_ORIGIN
      const inWater =
        nazi.state === "splash" ||
        nazi.state === "swimAway" ||
        (nazi.state === "arrive" &&
          nazi.arrival !== "parachute" &&
          nazi.arrival !== "zeppelin")
      this.place(
        actor,
        pose,
        upper ? DEPTH.upper : inWater ? DEPTH.water - 0.5 : DEPTH.people + 0.1,
      )
      if (nazi.state === "arrive" && nazi.arrival === "parachute")
        this.parachute(actor, pose)
      else this.parachute(actor, null)
      this.updateTell(nazi, actor, pose)
      this.updateHeatBar(nazi, actor, pose)
      this.updateClipboard(nazi, pose)
      if (
        nazi.state === "windup" &&
        nazi.antic === "pushups" &&
        Math.random() < 0.12
      )
        this.sweat(pose.x, pose.y - 10)
      if (
        nazi.heat > nazi.tolerance * 0.6 &&
        areaOf(nazi.x) === "inside" &&
        Math.random() < 0.05
      )
        this.sweat(pose.x, pose.y - 22)
    }
    this.prune("n", alive)
    for (const [id, image] of this.clipboards)
      if (!s.nazis.some((nazi) => nazi.id === id)) {
        image.destroy()
        this.clipboards.delete(id)
      }
  }

  private updateClipboard(nazi: Nazi, pose: Pose) {
    const show = nazi.state === "windup" && nazi.antic === "ordnung"
    let image = this.clipboards.get(nazi.id)
    if (!show) {
      image?.setVisible(false)
      return
    }
    if (!image) {
      image = this.add
        .image(0, 0, ATLAS, "clipboard")
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.people + 0.2)
      this.clipboards.set(nazi.id, image)
    }
    const side = pose.flip ? -1 : 1
    image
      .setVisible(true)
      .setFlipX(pose.flip)
      .setPosition(
        Math.round(pose.x + side * 6),
        Math.round(pose.y - 9 + (Math.floor(this.clock * 3) % 2)),
      )
  }

  private parachutes = new Map<Actor, Phaser.GameObjects.Image>()

  private parachute(actor: Actor, pose: Pose | null) {
    const existing = this.parachutes.get(actor)
    if (!pose) {
      if (existing) {
        this.tweens.add({
          alpha: 0,
          duration: 400,
          onComplete: () => existing.destroy(),
          targets: existing,
          y: existing.y + 6,
        })
        this.parachutes.delete(actor)
      }
      return
    }
    const image =
      existing ??
      this.add
        .image(0, 0, ATLAS, "parachute")
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.fx - 1)
    this.parachutes.set(actor, image)
    image.setPosition(Math.round(pose.x), Math.round(pose.y - 16))
  }

  private updateTell(nazi: Nazi, actor: Actor, pose: Pose) {
    if (nazi.state !== "windup") {
      actor.tell?.setVisible(false)
      return
    }
    if (!actor.tell)
      actor.tell = this.add
        .image(0, 0, ATLAS, "fx_tell_0")
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.fx + 1)
    this.unlit.add(actor.tell)
    const tell = actor.tell
    if (!tell.visible) {
      tell.setVisible(true).setScale(0.2)
      this.tweens.add({
        duration: 160,
        ease: "Back.Out",
        scale: 1,
        targets: tell,
      })
    }
    const left = nazi.windupTotal > 0 ? nazi.stateTime / nazi.windupTotal : 1
    const rate = 4 + (1 - left) * 14
    tell.setFrame(`fx_tell_${Math.floor(this.clock * rate) % 2}`)
    const top =
      pose.y -
      PERSON_H * pose.origin +
      HEADROOM +
      (pose.frame.includes("push") ? 14 : 0)
    tell.setPosition(Math.round(pose.x), Math.round(top - 1))
  }

  private updateHeatBar(nazi: Nazi, actor: Actor, pose: Pose) {
    const show =
      nazi.state !== "arrive" &&
      nazi.state !== "swimAway" &&
      nazi.state !== "flee" &&
      nazi.heat > 1
    if (!actor.bar) {
      actor.bar = {
        back: this.add
          .rectangle(0, 0, 12, 2, 0x15131c)
          .setOrigin(0, 0)
          .setDepth(DEPTH.fx),
        fill: this.add
          .rectangle(0, 0, 10, 1, 0xff7b2e)
          .setOrigin(0, 0)
          .setDepth(DEPTH.fx + 0.1),
      }
    }
    const { back, fill } = actor.bar
    back.setVisible(show)
    fill.setVisible(show)
    if (!show) return
    const ratio = Phaser.Math.Clamp(nazi.heat / nazi.tolerance, 0, 1)
    const x = Math.round(pose.x) - 6
    const y =
      Math.round(
        pose.y -
          PERSON_H * pose.origin +
          HEADROOM +
          26 * (pose.origin === SWIM_ORIGIN ? 0 : 1),
      ) + 2
    back.setPosition(x, y)
    fill
      .setPosition(x + 1, y)
      .setDisplaySize(Math.max(1, Math.round(10 * ratio)), 1)
    fill.setFillStyle(ratio > 0.75 ? 0xff4a3a : 0xff9a3a)
  }

  private updateVehicles(s: NightState, seconds: number) {
    for (const vehicle of this.vehicles) {
      const age = this.clock - vehicle.born
      const waiting = vehicle.naziIds.some((id) =>
        s.nazis.some((nazi) => nazi.id === id && nazi.state === "arrive"),
      )
      if (!waiting && age > 1) vehicle.leaving = true
      const image = vehicle.image
      const arrive = ARRIVAL_TIME[vehicle.via] - 0.6
      switch (vehicle.via) {
        case "dinghy": {
          const target = LANDING_X.dinghy
          if (vehicle.leaving) image.x += 40 * seconds
          else
            image.x =
              WIDTH + 30 - (WIDTH + 30 - target) * Math.min(1, age / arrive)
          image.y = 172 + Math.round(Math.sin(this.clock * 2) * 0.6)
          break
        }
        case "uboat": {
          const surfaced = 186
          if (vehicle.leaving)
            image.y = Math.min(HEIGHT + 30, image.y + 14 * seconds)
          else
            image.y =
              HEIGHT + 30 - (HEIGHT + 30 - surfaced) * Math.min(1, age / arrive)
          break
        }
        case "zeppelin": {
          const target = LANDING_X.zeppelin
          if (vehicle.leaving) image.x += 20 * seconds
          else
            image.x =
              WIDTH +
              70 -
              (WIDTH + 70 - target) * Math.min(1, age / (arrive * 0.6))
          image.y = ZEPPELIN_Y + Math.sin(this.clock) * 2
          break
        }
        case "parachute":
          vehicle.leaving = true
          break
      }
    }
    this.vehicles = this.vehicles.filter((vehicle) => {
      const gone =
        vehicle.leaving &&
        (vehicle.image.x > WIDTH + 80 ||
          vehicle.image.y > HEIGHT + 25 ||
          vehicle.via === "parachute")
      if (gone) vehicle.image.destroy()
      return !gone
    })
  }

  private spawnVehicle(via: ArrivalKind, naziId: number, age = 0) {
    const born = this.clock - age
    const recent = this.vehicles.find(
      (vehicle) => vehicle.via === via && Math.abs(born - vehicle.born) < 0.2,
    )
    if (recent) {
      recent.naziIds.push(naziId)
      return
    }
    const frame = via === "parachute" ? "pixel" : via
    const image = this.add
      .image(WIDTH + 40, HEIGHT + 40, ATLAS, frame)
      .setOrigin(0.5, 1)
    image.setDepth(via === "zeppelin" ? DEPTH.back : DEPTH.water)
    if (via === "parachute") image.setVisible(false)
    if (via === "uboat") image.setX(LANDING_X.uboat + 12)
    this.vehicles.push({
      born,
      image,
      leaving: false,
      naziIds: [naziId],
      via,
    })
  }

  private handleEvents(events: SimEvent[]) {
    const s = this.session.state
    for (const event of events) {
      switch (event.type) {
        case "ally":
          this.allyFx.spawn(event.ally, event.targetId)
          break
        case "arrival":
          this.spawnVehicle(event.via, event.naziId)
          break
        case "landed": {
          const actor = this.actors.get(`n${event.naziId}`)
          if (event.antic === "towelSnap" && actor)
            actor.snapUntil = this.clock + 0.4
          if (event.antic === "achtung") {
            this.cameras.main.shake(250, 0.01)
            for (const [key, other] of this.actors)
              if (key === "host" || key.startsWith("g"))
                other.jumpUntil = this.clock + JUMP_SECONDS
          }
          if (event.antic === "doorFlap") {
            this.doorFlapUntil = this.clock + 1.2
            for (let index = 0; index < 4; index++)
              this.time.delayedCall(index * 120, () =>
                this.puff(DOOR_X + 4, FLOOR_Y - 24 + index * 4, 1),
              )
          }
          if (event.antic === "beerRaid")
            this.floatUp("bottle", event.x, FLOOR_Y - 20, 0xffffff)
          break
        }
        case "speech":
          if (event.key === "guest.aj") {
            const actor = this.actors.get(`g${event.id}`)
            if (actor) {
              actor.hitUntil = this.clock + 0.7
              const image = actor.image
              this.burst(
                "fx_star",
                image.x + (image.flipX ? 4 : -4),
                image.y - 8,
              )
              this.burst("fx_spark", image.x, image.y - 10)
            }
          }
          break
        case "splash":
          this.splash(event.x)
          break
        case "steam":
          for (let index = 0; index < 3 + Math.round(event.amount * 6); index++)
            this.time.delayedCall(index * 70, () =>
              this.puff(STOVE_X + Phaser.Math.Between(-6, 6), STONES.y - 4, 2),
            )
          break
        case "stopped": {
          this.floatUp("towel", event.x, FLOOR_Y - 20, 0xffffff, 26)
          this.burst("fx_heart", s.host.x, FLOOR_Y - 26)
          break
        }
        case "steamedOut":
          for (let index = 0; index < 4; index++)
            this.puff(event.x + Phaser.Math.Between(-6, 6), FLOOR_Y - 20, 1)
          break
        case "requestMet": {
          const actor = this.actors.get(`g${event.guestId}`)
          if (actor) this.burst("fx_heart", actor.image.x, actor.image.y - 26)
          break
        }
        case "guestLeft":
          break
        case "log":
          this.burst("fx_spark", FIRE.x + 5, FIRE.y)
          break
        case "chop":
          this.burst("fx_spark", PLUNGE_X, FLOOR_Y + 12)
          break
        case "tradition":
          this.traditionFx.handle(s, event.phase)
          break
        case "rainFill":
          this.floatUp("fx_drop", BUCKET.x + 4, BUCKET.y - 12, 0x9fd0ff)
          break
        case "objectRemoved":
          this.burst("fx_spark", s.host.x, FLOOR_Y - 10)
          break
        case "faint":
          this.cameras.main.shake(300, 0.006)
          break
        default:
          break
      }
    }
  }

  private light() {
    const outdoor = this.sky.lighting.outdoor
    for (const child of this.children.list) {
      if (!(child instanceof Phaser.GameObjects.Image)) continue
      if (this.unlit.has(child) || this.sky.unlit.has(child)) continue
      if (child.blendMode === Phaser.BlendModes.ADD) continue
      child.setTint(this.sky.isInside(child.x, child.y) ? 0xffffff : outdoor)
    }
  }

  private ping(x: number, y: number) {
    const ring = this.add
      .circle(x, y, 3)
      .setStrokeStyle(1, 0xf4f1e8, 0.8)
      .setDepth(DEPTH.fx + 2)
    this.tweens.add({
      alpha: 0,
      duration: 260,
      onComplete: () => ring.destroy(),
      radius: 7,
      targets: ring,
    })
  }

  private pop(image: Phaser.GameObjects.Image) {
    image.setScale(0.3)
    this.tweens.add({
      duration: 180,
      ease: "Back.Out",
      scale: 1,
      targets: image,
    })
  }

  private burst(frame: string, x: number, y: number) {
    const image = this.add
      .image(Math.round(x), Math.round(y), ATLAS, frame)
      .setDepth(DEPTH.fx + 1)
    this.unlit.add(image)
    this.pop(image)
    this.tweens.add({
      alpha: 0,
      delay: 350,
      duration: 300,
      onComplete: () => image.destroy(),
      targets: image,
      y: y - 6,
    })
  }

  private floatUp(
    frame: string,
    x: number,
    y: number,
    tint: number,
    rise = 16,
  ) {
    const image = this.add
      .image(Math.round(x), Math.round(y), ATLAS, frame)
      .setDepth(DEPTH.fx)
      .setTint(tint)
    this.unlit.add(image)
    this.tweens.add({
      alpha: 0,
      duration: 1100,
      onComplete: () => image.destroy(),
      targets: image,
      x: x + Phaser.Math.Between(-6, 6),
      y: y - rise,
    })
  }

  private puff(x: number, y: number, size: 0 | 1 | 2) {
    const image = this.add
      .image(x, y, ATLAS, `steam_${size}`)
      .setDepth(DEPTH.haze + 0.1)
      .setAlpha(size === 0 ? 0.35 : 0.7)
      .setScale(0.6)
    this.tweens.add({
      alpha: 0,
      duration: 1400 + size * 300,
      ease: "Sine.Out",
      onComplete: () => image.destroy(),
      scale: 1.2,
      targets: image,
      x: x + Phaser.Math.Between(-4, 18),
      y: y - 22 - size * 6,
    })
  }

  private sweat(x: number, y: number) {
    const image = this.add
      .image(
        Math.round(x + Phaser.Math.Between(-4, 4)),
        Math.round(y),
        ATLAS,
        "fx_sweat",
      )
      .setDepth(DEPTH.fx)
    this.tweens.add({
      alpha: 0,
      duration: 500,
      onComplete: () => image.destroy(),
      targets: image,
      y: y + 8,
    })
  }

  private splash(x: number) {
    const image = this.add
      .image(Math.round(x), WATER_Y + 6, ATLAS, "splash_0")
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.fx)
    let frame = 0
    this.time.addEvent({
      callback: () => {
        frame++
        if (frame > 3) image.destroy()
        else image.setFrame(`splash_${frame}`)
      },
      delay: 90,
      repeat: 4,
    })
  }
}
