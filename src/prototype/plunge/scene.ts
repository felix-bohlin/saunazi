import Phaser from "phaser"
import { headTop } from "../../game/people.ts"
import {
  BENCH_Y,
  BUCKET,
  DOOR,
  FIRE,
  INTERIOR_LAMP,
  LOWER_BENCH_X,
  SEAT_Y,
  STONES,
} from "../../game/scenery.ts"
import {
  BENCH_SEATS,
  DOOR_X,
  FLOOR_Y,
  HEIGHT,
  PLUNGE_X,
  SEATS,
  STOVE_X,
  WATER_Y,
  WIDTH,
} from "../../sim/layout.ts"
import { TRICKS, type Evening, type GameEvent, type Kind } from "./game.ts"

export const ATLAS = "sprites"
export const VIEW = { width: 180 }

const INSIDE = { x: 112, y: 108 }
const DECK = { x: 306, y: 128 }
const INTERIOR = { height: 69, width: 146, x: 40, y: 81 }
const CRACK = [
  [84, 83],
  [86, 87],
  [83, 91],
  [87, 95],
  [84, 99],
  [86, 103],
  [85, 107],
] as const
const KNOTS = [
  [58, 90],
  [150, 88],
  [104, 86],
  [176, 98],
  [124, 92],
  [72, 102],
] as const
const WATER = 166
const ARRIVAL = { x: 94, y: FLOOR_Y }
const SPECTATORS = [214, 226, 284, 296, 308, 320, 332]
const SEPIA = 0xd9b48c
const VIKING = 0xe8a868
const ZOOM = 1.7
const DEPTH = {
  bench: 3,
  diver: 9,
  dream: 7.5,
  fx: 8,
  haze: 7,
  lower: 4,
  moving: 4.5,
  upper: 2,
  wall: -4.6,
}

type Shown = {
  horns: Phaser.GameObjects.Graphics | null
  image: Phaser.GameObjects.Image
  x: number
  y: number
}

const BASE: Record<Kind, string> = {
  birgitta: "birgitta",
  champion: "techbro",
  hipster: "hipster",
  nazi: "soldier",
  pertti: "pertti",
  techbro: "techbro",
  viking: "pertti",
}

const DREAM: Record<keyof typeof TRICKS, { frames: string[]; scale: number }> =
  {
    crayfish: { frames: ["crayfish"], scale: 2.2 },
    moose: { frames: ["moose_0", "moose_1"], scale: 0.8 },
    swan: { frames: ["swan_0", "swan_1"], scale: 1.4 },
    tomte: { frames: ["tomte_stand", "tomte_push0"], scale: 1.2 },
    triple: { frames: ["techbro_stand"], scale: 1 },
  }

const seatPoint = (seat: number) => {
  const spot = SEATS[seat]
  const y: number = SEAT_Y[spot?.tier ?? 0]
  return { x: spot?.x ?? 100, y }
}

const approach = (from: number, to: number, step: number) =>
  Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step

const finale = (model: Evening) =>
  model.moment?.id === "closing" ||
  ["air", "results", "run", "verdict"].includes(model.phase)

export type Hooks = {
  frame: (events: GameEvent[]) => void
  ready: () => void
}

export class PlungeScene extends Phaser.Scene {
  private readonly model: () => Evening
  private readonly hooks: Hooks
  private bucket!: Phaser.GameObjects.Image
  private door!: Phaser.GameObjects.Image
  private dream: Phaser.GameObjects.Image | null = null
  private dreamGlow: Phaser.GameObjects.Image | null = null
  private fire!: Phaser.GameObjects.Image
  private focus = ""
  private haze!: Phaser.GameObjects.Rectangle
  private interior!: Phaser.GameObjects.Image
  private markers!: Phaser.GameObjects.Graphics
  private people = new Map<number, Shown>()
  private player!: Phaser.GameObjects.Image
  private playerAt = { x: DOOR_X - 8, y: FLOOR_Y }
  private splashAt = -1
  private splashImage!: Phaser.GameObjects.Image
  private stones!: Phaser.GameObjects.Image
  private towel!: Phaser.GameObjects.Image
  private wall!: Phaser.GameObjects.Graphics
  private dt = 1 / 60
  speed = 1

  constructor(model: () => Evening, hooks: Hooks) {
    super("plunge")
    this.model = model
    this.hooks = hooks
  }

  preload() {
    this.load.atlas(ATLAS, "/assets/sprites.png", "/assets/sprites.json")
  }

  create() {
    const image = (x: number, y: number, frame: string, depth: number) =>
      this.add.image(x, y, ATLAS, frame).setOrigin(0, 0).setDepth(depth)
    image(0, 0, "sky_golden", -10)
    image(0, 0, "land_dusk", -5)
    image(0, 0, "lights", -4.8).setAlpha(0.7)
    this.interior = this.add
      .image(
        INTERIOR.x + INTERIOR.width / 2,
        INTERIOR.y + INTERIOR.height / 2,
        ATLAS,
        "interior",
      )
      .setDepth(-4.7)
    this.add
      .image(INTERIOR_LAMP.x, INTERIOR_LAMP.y, ATLAS, "glow_lamp")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2)
      .setAlpha(0.35)
    this.stones = this.add
      .image(STONES.x, STONES.y, ATLAS, "glow_stones")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.6)
    this.fire = this.add
      .image(FIRE.x, FIRE.y, ATLAS, "fire_0")
      .setOrigin(0, 0)
      .setDepth(1)
    this.bucket = this.add
      .image(BUCKET.x, BUCKET.y, ATLAS, "bucket_full")
      .setOrigin(0.5, 1)
      .setDepth(1)
    this.door = this.add
      .image(DOOR.x, DOOR.y, ATLAS, "door_closed")
      .setOrigin(0, 0)
      .setDepth(1)
    this.add
      .image(LOWER_BENCH_X, SEAT_Y[0], ATLAS, "bench_front")
      .setOrigin(0, 0)
      .setDepth(DEPTH.bench)
    this.haze = this.add
      .rectangle(40, 81, DOOR_X - 44, FLOOR_Y - 81, 0xf4f1e8, 1)
      .setOrigin(0, 0)
      .setDepth(DEPTH.haze)
      .setAlpha(0)
    this.wall = this.add.graphics().setDepth(DEPTH.wall)
    this.markers = this.add.graphics().setDepth(DEPTH.fx)
    this.towel = this.add
      .image(0, 0, ATLAS, "towel")
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.lower + 0.2)
      .setVisible(false)
    this.player = this.add
      .image(this.playerAt.x, this.playerAt.y, ATLAS, "host_stand")
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.moving)
    this.splashImage = this.add
      .image(0, 0, ATLAS, "splash_0")
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.diver + 0.1)
      .setVisible(false)
    const camera = this.cameras.main
    camera.setBounds(0, 0, WIDTH, HEIGHT)
    camera.centerOn(INSIDE.x, INSIDE.y)
    this.hooks.ready()
  }

  update(_time: number, delta: number) {
    const model = this.model()
    const dt = Math.min(0.05, delta / 1000) * this.speed
    this.dt = dt
    model.update(dt)
    const events = model.events.splice(0)
    for (const event of events) this.consume(event, model)
    this.render(model)
    this.hooks.frame(events)
  }

  private consume(event: GameEvent, model: Evening) {
    switch (event.type) {
      case "steam":
        this.steam()
        break
      case "visitor": {
        const shown = this.show(model, event.who)
        if (shown) {
          shown.x = ARRIVAL.x
          shown.y = ARRIVAL.y
          shown.image.setAlpha(0)
          this.tweens.add({ alpha: 1, duration: 900, targets: shown.image })
        }
        this.cameras.main.shake(320, 0.012)
        break
      }
      case "moment":
        if (event.moment.trick) this.spawnDream(event.moment.trick, model)
        break
      case "learn":
        this.absorbDream()
        break
      case "swim":
      case "entry":
        this.splashAt = model.time
        this.splashImage
          .setPosition(event.type === "swim" ? 272 : this.player.x, WATER)
          .setScale(event.type === "entry" && event.belly ? 2.4 : 1.3)
          .setVisible(true)
        if (event.type === "entry")
          this.cameras.main.shake(
            event.belly ? 320 : 140,
            event.belly ? 0.02 : 0.006,
          )
        break
      case "faint":
        this.cameras.main.shake(500, 0.015)
        break
      case "trick":
        if (event.trick === "swan") this.swanTrail()
        break
    }
  }

  private steam() {
    for (let index = 0; index < 3; index++) {
      const puff = this.add
        .image(STONES.x - 6 + index * 6, STONES.y - 4, ATLAS, `steam_${index}`)
        .setDepth(DEPTH.haze + 0.1)
        .setAlpha(0.9)
      this.tweens.add({
        alpha: 0,
        duration: 1600,
        onComplete: () => puff.destroy(),
        scale: 2.2,
        targets: puff,
        x: puff.x + 20 + index * 14,
        y: puff.y - 26,
      })
    }
  }

  private swanTrail() {
    const swan = this.add
      .image(this.player.x - 10, this.player.y, ATLAS, "swan_1")
      .setDepth(DEPTH.diver - 0.1)
    this.tweens.add({
      alpha: 0,
      duration: 900,
      onComplete: () => swan.destroy(),
      targets: swan,
      x: swan.x - 30,
      y: swan.y - 20,
    })
  }

  private spawnDream(trick: keyof typeof TRICKS, model: Evening) {
    this.clearDream()
    const champion = model.byKind("champion")
    if (trick === "triple" && champion) return
    const look = DREAM[trick]
    this.dreamGlow = this.add
      .image(126, 104, ATLAS, "glow_lamp")
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.dream - 0.1)
      .setScale(2.6)
      .setAlpha(0)
    this.dream = this.add
      .image(126, 104, ATLAS, look.frames[0])
      .setDepth(DEPTH.dream)
      .setScale(look.scale * 0.4)
      .setAlpha(0)
    this.tweens.add({
      alpha: 0.95,
      duration: 700,
      ease: "Back.easeOut",
      scale: look.scale,
      targets: this.dream,
    })
    this.tweens.add({ alpha: 0.5, duration: 700, targets: this.dreamGlow })
  }

  private absorbDream() {
    const dream = this.dream
    const glow = this.dreamGlow
    this.dream = null
    this.dreamGlow = null
    if (dream)
      this.tweens.add({
        alpha: 0,
        duration: 500,
        ease: "Quad.easeIn",
        onComplete: () => dream.destroy(),
        scale: 0.2,
        targets: dream,
        x: this.player.x,
        y: this.player.y - 16,
      })
    glow?.destroy()
    this.player.setTint(0xfff0a0)
    this.time.delayedCall(350, () => this.player.clearTint())
  }

  private clearDream() {
    const dream = this.dream
    const glow = this.dreamGlow
    this.dream = null
    this.dreamGlow = null
    for (const item of [dream, glow])
      if (item)
        this.tweens.add({
          alpha: 0,
          duration: 500,
          onComplete: () => item.destroy(),
          targets: item,
        })
  }

  private show(model: Evening, id: number) {
    const existing = this.people.get(id)
    if (existing) return existing
    const person = model.person(id)
    if (!person) return null
    const at = seatPoint(person.seat)
    const image = this.add
      .image(at.x, at.y, ATLAS, `${BASE[person.kind]}_sit`)
      .setOrigin(0.5, 1)
    if (person.kind === "champion") image.setTint(SEPIA)
    if (person.kind === "viking") image.setTint(VIKING)
    const shown: Shown = {
      horns:
        person.kind === "viking"
          ? this.add.graphics().setDepth(DEPTH.moving + 0.1)
          : null,
      image,
      x: at.x,
      y: at.y,
    }
    this.people.set(id, shown)
    return shown
  }

  private render(model: Evening) {
    const time = model.time
    const stage = model.phase === "inside" ? model.stage : 0
    this.fire.setFrame(`fire_${Math.floor(time * 8) % 3}`)
    this.stones.setAlpha(0.45 + model.steam * 0.3 + Math.sin(time * 3) * 0.05)
    this.haze.setAlpha(Math.min(0.42, model.steam * 0.22 + stage * 0.025))
    this.interior.setScale(stage >= 3 ? 1 + Math.sin(time * 2.4) * 0.012 : 1)
    const outside =
      this.playerAt.x > DOOR_X - 14 && this.playerAt.x < DOOR_X + 8
    this.door.setFrame(outside ? "door_open" : "door_closed")
    this.bucket.setFrame("bucket_full")
    if (this.dream && !model.moment?.trick) this.clearDream()
    if (this.dream) {
      const look = DREAM[model.moment?.trick ?? "swan"]
      this.dream
        .setFrame(
          look.frames[Math.floor(time * 3) % look.frames.length] ?? "swan_0",
        )
        .setY(104 + Math.sin(time * 2.2) * 3)
      this.dreamGlow?.setY(this.dream.y)
    }
    this.renderPeople(model)
    this.renderPlayer(model)
    this.renderWall(model, stage)
    this.renderMarkers(model)
    const splash = time - this.splashAt
    this.splashImage.setVisible(this.splashAt >= 0 && splash < 0.6)
    this.splashImage.setFrame(`splash_${Math.min(3, Math.floor(splash * 7))}`)
    this.updateCamera(model)
  }

  private target(model: Evening, index: number, id: number) {
    const person = model.person(id)
    if (!person) return null
    if (finale(model)) {
      const x = SPECTATORS[index] ?? 340
      return { frame: "stand", x, y: FLOOR_Y }
    }
    const moment = model.moment
    if (
      moment?.speaker === id &&
      ["lesson", "visitor", "visitor-champion"].includes(moment.id)
    )
      return { frame: "stand", ...ARRIVAL }
    if (person.away && model.phase === "inside")
      return { frame: "flee", x: DOOR_X + 6, y: FLOOR_Y }
    if (person.out) {
      if (model.swam && person.kind === "birgitta")
        return { frame: "swim", x: 284, y: WATER_Y + 4 }
      return { frame: "drink", x: BENCH_SEATS[2], y: BENCH_Y }
    }
    return { frame: "sit", ...seatPoint(person.seat) }
  }

  private renderPeople(model: Evening) {
    const time = model.time
    const live = new Set<number>()
    model.present.forEach((person, index) => {
      live.add(person.id)
      const shown = this.show(model, person.id)
      const goal = this.target(model, index, person.id)
      if (!shown || !goal) return
      const base = BASE[person.kind]
      const fleeing = goal.frame === "flee"
      const step = (fleeing ? 70 : 48) * this.dt
      const crossing =
        shown.x < DOOR_X !== goal.x < DOOR_X && Math.abs(shown.y - FLOOR_Y) > 1
      shown.y = approach(shown.y, crossing ? FLOOR_Y : goal.y, step)
      if (!crossing || Math.abs(shown.y - FLOOR_Y) < 6)
        shown.x = approach(shown.x, goal.x, step * 1.6)
      const moving = shown.x !== goal.x || shown.y !== goal.y
      const walk = Math.floor(time * 6) % 2
      let frame = `${base}_${goal.frame}`
      if (moving)
        frame = fleeing ? `${base}_flee${walk}` : `${base}_walk${walk}`
      if (model.moment?.id === "snap" && model.moment.speaker === person.id)
        frame = `${base}_windup${Math.floor(time * 8) % 2}`
      const lesson = model.moment?.id === "lesson" && person.kind === "champion"
      if (lesson) frame = `${base}_sit`
      const hop = lesson ? 38 + Math.abs(Math.sin(time * 2.6)) * 10 : 0
      shown.image
        .setFrame(frame)
        .setPosition(Math.round(shown.x), Math.round(shown.y - hop))
        .setAngle(lesson ? (time * 720) % 360 : 0)
      const toward = this.player.x > shown.x
      const facing = person.bond <= -2 ? !toward : toward
      shown.image.setFlipX(moving ? goal.x < shown.x : !facing)
      const tier = SEATS[person.seat]?.tier ?? 0
      const seated = goal.frame === "sit" && !moving
      shown.image.setDepth(
        seated ? (tier === 1 ? DEPTH.upper : DEPTH.lower) : DEPTH.moving,
      )
      const outsideView = fleeing && shown.x >= DOOR_X
      shown.image.setAlpha(
        outsideView
          ? Math.max(0, shown.image.alpha - 0.06)
          : Math.min(1, shown.image.alpha + 0.06),
      )
      if (shown.horns) {
        const x = Math.round(shown.x)
        const top = Math.round(headTop(shown.image)) - 3
        shown.horns
          .clear()
          .fillStyle(0xf0e2c0)
          .fillRect(x - 6, top, 2, 3)
          .fillRect(x + 4, top, 2, 3)
          .fillRect(x - 7, top - 2, 1, 2)
          .fillRect(x + 6, top - 2, 1, 2)
          .fillStyle(0x8a8f99)
          .fillRect(x - 5, top + 2, 10, 2)
          .setDepth(shown.image.depth + 0.1)
          .setAlpha(shown.image.alpha)
      }
    })
    for (const [id, shown] of this.people) {
      if (live.has(id)) continue
      this.people.delete(id)
      shown.horns?.destroy()
      this.tweens.add({
        alpha: 0,
        duration: 700,
        onComplete: () => shown.image.destroy(),
        targets: shown.image,
        y: shown.image.y - 8,
      })
    }
  }

  private renderPlayer(model: Evening) {
    const player = this.player
    const time = model.time
    const walk = Math.floor(time * 7) % 2
    player.setAngle(0).setFlipX(false).setOrigin(0.5, 1)
    let goal: { frame: string; x: number; y: number } | null = null
    if (model.phase === "seat")
      goal = { frame: "stand", x: DOOR_X - 8, y: FLOOR_Y }
    else if (model.phase === "inside" && model.seat !== null)
      goal = {
        frame: model.moment?.id === "closing" ? "stand" : "sit",
        ...(model.moment?.id === "closing"
          ? { x: DOOR_X - 8, y: FLOOR_Y }
          : seatPoint(model.seat)),
      }
    else if (model.phase === "deck")
      goal = model.swam
        ? { frame: "swim", x: 272, y: WATER_Y + 4 }
        : { frame: "drink", x: BENCH_SEATS[1], y: BENCH_Y }
    else if (model.phase === "run") {
      const x = this.playerAt.x < DOOR_X ? DOOR_X + 2 : PLUNGE_X
      this.playerAt.x = approach(this.playerAt.x, x, 110 * this.dt)
      this.playerAt.y = approach(this.playerAt.y, FLOOR_Y, 60 * this.dt)
      player.setFrame(`host_walk${walk}`).setDepth(DEPTH.diver)
    } else if (model.air && model.phase === "air") {
      this.renderAir(model)
    } else if (model.phase === "verdict" || model.phase === "results") {
      player.setFrame("host_swim").setDepth(DEPTH.diver)
      if (model.verdict?.fainted) this.playerAt.x = PLUNGE_X + 18
      this.playerAt.y = WATER + 4 + Math.sin(time * 3)
    }
    if (goal) {
      const crossing =
        this.playerAt.x < DOOR_X !== goal.x < DOOR_X &&
        Math.abs(this.playerAt.y - FLOOR_Y) > 1
      this.playerAt.y = approach(
        this.playerAt.y,
        crossing ? FLOOR_Y : goal.y,
        50 * this.dt,
      )
      if (!crossing || Math.abs(this.playerAt.y - FLOOR_Y) < 6)
        this.playerAt.x = approach(this.playerAt.x, goal.x, 80 * this.dt)
      const moving = this.playerAt.x !== goal.x || this.playerAt.y !== goal.y
      const tier = model.seat === null ? 0 : (SEATS[model.seat]?.tier ?? 0)
      player
        .setFrame(moving ? `host_walk${walk}` : `host_${goal.frame}`)
        .setFlipX(moving && goal.x < this.playerAt.x)
        .setDepth(
          !moving && goal.frame === "sit"
            ? tier === 1
              ? DEPTH.upper + 0.05
              : DEPTH.lower + 0.05
            : DEPTH.moving,
        )
    }
    player.setPosition(Math.round(this.playerAt.x), Math.round(this.playerAt.y))
  }

  private renderAir(model: Evening) {
    const air = model.air
    const player = this.player
    if (!air) return
    const p = Math.min(1, air.t / air.duration)
    this.playerAt = {
      x: PLUNGE_X + 26 * p,
      y: FLOOR_Y - 4 * air.height * p * (1 - p) + (WATER - FLOOR_Y) * p,
    }
    player.setOrigin(0.5, 0.5).setDepth(DEPTH.diver)
    const current = air.current
    if (!current) {
      const fall = Math.max(0, (p - 0.45) / 0.55)
      player.setFrame("host_hit").setAngle(180 * fall)
      return
    }
    const k = current.elapsed / TRICKS[current.trick].seconds
    const kick = Math.floor(k * 6) % 2
    const pose = {
      crayfish: { angle: 360 * k, frame: "host_sit" },
      moose: {
        angle: Math.sin(k * Math.PI * 3) * 30,
        frame: `host_walk${kick}`,
      },
      swan: { angle: -Math.sin(k * Math.PI) * 55, frame: "host_flee0" },
      tomte: { angle: 0, frame: `host_windup${kick}` },
      triple: { angle: 1080 * k, frame: "host_sit" },
    }[current.trick]
    player.setFrame(pose.frame).setAngle(pose.angle)
    if (current.trick === "tomte") player.setFlipX(Math.floor(k * 8) % 2 === 0)
  }

  private renderWall(model: Evening, stage: number) {
    const wall = this.wall.clear()
    const time = model.time
    const playerX = this.player.x
    const knots = [0, 2, 4, 6, 6][stage] ?? 0
    for (let index = 0; index < knots; index++) {
      const [x, y] = KNOTS[index] ?? [0, 0]
      const open = Math.sin(time * 1.3 + index * 2.1) > -0.9
      if (!open) {
        wall.fillStyle(0x3a2414).fillRect(x, y + 1, 3, 1)
        continue
      }
      const look = playerX > x + 4 ? 2 : playerX < x - 4 ? 0 : 1
      wall.fillStyle(0xf4ead0).fillRect(x, y, 3, 2)
      wall.fillStyle(0x140c08).fillRect(x + look, y, 1, 2)
    }
    if (stage >= 2) {
      const angry = stage >= 4
      const look = playerX > STOVE_X ? 1 : 0
      for (const x of [STOVE_X - 6, STOVE_X + 2]) {
        wall.fillStyle(angry ? 0xffb0a0 : 0xf4ead0).fillRect(x, 119, 4, 3)
        wall.fillStyle(0x140c08).fillRect(x + 1 + look, 120, 2, 2)
        wall
          .fillStyle(0x1a100a)
          .fillRect(x, angry ? (x < STOVE_X ? 117 : 116) : 116, 4, 1)
      }
    }
    const level = Math.min(3, model.crack)
    if (level <= 0) return
    const count = [0, 3, 5, 7][level] ?? 7
    const points = CRACK.slice(0, count).map(
      ([x, y]) => new Phaser.Math.Vector2(x, y),
    )
    const flicker = 0.7 + Math.sin(time * 14) * 0.3
    wall
      .lineStyle(3, 0xd7a2ff, 0.3 * flicker)
      .strokePoints(points)
      .lineStyle(1, 0xfff1c8, flicker)
      .strokePoints(points)
    if (level < 2) return
    const blink = Math.sin(time * 2.4) > -0.7
    wall.fillStyle(0xfff1c8).fillRect(83, 93, 4, blink ? 2 : 1)
    if (blink) wall.fillStyle(0x140c08).fillRect(85, 93, 1, 2)
  }

  private renderMarkers(model: Evening) {
    const markers = this.markers.clear()
    const time = model.time
    const saved = model.phase === "seat" ? model.saved : null
    this.towel.setVisible(saved !== null)
    if (saved) {
      const at = seatPoint(saved.seat)
      this.towel
        .setPosition(at.x, at.y)
        .setDepth(
          (SEATS[saved.seat]?.tier === 1 ? DEPTH.upper : DEPTH.lower) + 0.2,
        )
    }
    if (model.phase === "seat") {
      const bob = Math.round(Math.sin(time * 5) * 2.5)
      SEATS.forEach((_, seat) => {
        if (!model.free(seat)) return
        const { x, y } = seatPoint(seat)
        const glow = 0.75 + Math.sin(time * 6 + seat) * 0.25
        const top = y - 26 + bob
        const color = saved?.seat === seat ? 0xff9ab8 : 0xfff6c0
        markers
          .fillStyle(0x140c08, 0.9)
          .fillTriangle(x - 7, top - 1, x + 7, top - 1, x, top + 9)
          .fillRect(x - 3, top - 7, 6, 7)
          .fillStyle(color, glow)
          .fillTriangle(x - 5, top, x + 5, top, x, top + 7)
          .fillRect(x - 2, top - 6, 4, 6)
          .fillStyle(color, glow * 0.6)
          .fillRect(x - 7, y - 3, 14, 3)
      })
    }
    if (model.moment?.id === "snap") {
      const shown = this.people.get(model.moment.speaker ?? -2)
      if (shown) {
        const frame = Math.floor(time * 6) % 2
        markers.fillStyle(frame ? 0xff4a3a : 0xffd27a)
        markers.fillRect(
          Math.round(shown.x) - 1,
          Math.round(shown.y) - 40,
          2,
          6,
        )
        markers.fillRect(
          Math.round(shown.x) - 1,
          Math.round(shown.y) - 32,
          2,
          2,
        )
      }
    }
  }

  private focusPoint(model: Evening): [string, number, number, number] {
    if (model.phase === "run" || model.phase === "air")
      return ["follow", 0, 0, 1.5]
    if (model.phase === "verdict" || model.phase === "results")
      return ["finale", 272, 140, 1.4]
    if (finale(model)) return ["finale", 272, 132, 1.2]
    const moment = model.moment
    if (model.phase === "deck")
      return model.swam
        ? ["swim", 284, 140, 1.5]
        : ["deck", DECK.x, DECK.y, 1.5]
    if (moment?.id === "lesson")
      return ["lesson", ARRIVAL.x + 12, ARRIVAL.y - 40, ZOOM * 0.85]
    if (moment?.trick) return ["dream", 122, 112, ZOOM * 0.85]
    if (moment?.id === "visitor" || moment?.id === "visitor-champion") {
      const shown = this.people.get(moment.speaker ?? -2)
      if (shown)
        return [`visitor${moment.speaker}`, shown.x, shown.y - 18, ZOOM]
    }
    if (moment && moment.speaker !== null && moment.speaker > 0) {
      const shown = this.people.get(moment.speaker)
      if (shown) {
        const x = (shown.x * 2 + this.player.x) / 3
        return [`person${moment.speaker}`, x, shown.y - 16, ZOOM * 0.85]
      }
    }
    return ["room", INSIDE.x, INSIDE.y, 1]
  }

  private updateCamera(model: Evening) {
    const camera = this.cameras.main
    const [key, x, y, zoom] = this.focusPoint(model)
    if (key === this.focus) return
    const previous = this.focus
    this.focus = key
    if (key === "follow") {
      camera.startFollow(this.player, true, 0.12, 0.12)
      camera.zoomTo(zoom, 700)
      return
    }
    if (previous === "follow") camera.stopFollow()
    if (previous === "") {
      camera.setZoom(zoom).centerOn(x, y)
      return
    }
    camera.pan(x, y, 650, "Sine.easeInOut", true)
    camera.zoomTo(zoom, 650, "Sine.easeInOut", true)
  }

  anchor(who: number) {
    if (who === 0)
      return {
        x: this.player.x,
        y: this.player.y - (this.player.originY === 1 ? 24 : 14),
      }
    if (who === -1) return { x: STOVE_X + 6, y: 112 }
    const shown = this.people.get(who)
    if (!shown) return null
    const seated = shown.image.frame.name.endsWith("_sit")
    return { x: shown.x, y: shown.y - (seated ? 24 : 30) }
  }

  project(x: number, y: number) {
    const view = this.cameras.main.worldView
    return {
      x: (x - view.x) / view.width,
      y: (y - view.y) / view.height,
    }
  }

  tapAt(fx: number, fy: number) {
    const model = this.model()
    if (model.phase !== "seat") return
    const view = this.cameras.main.worldView
    const x = view.x + fx * view.width
    const y = view.y + fy * view.height
    let best: { distance: number; seat: number } | null = null
    SEATS.forEach((_, seat) => {
      if (!model.free(seat)) return
      const point = seatPoint(seat)
      const distance = Math.hypot(point.x - x, (point.y - 10 - y) * 0.6)
      if (distance < 14 && (!best || distance < best.distance))
        best = { distance, seat }
    })
    const chosen = best as { distance: number; seat: number } | null
    if (chosen) model.chooseSeat(chosen.seat)
  }
}
