import Phaser from "phaser"
import {
  BUCKET,
  DOOR,
  FIRE,
  INTERIOR_LAMP,
  LOWER_BENCH_X,
  SEAT_Y,
  STONES,
} from "../../game/scenery.ts"
import {
  DOOR_X,
  FLOOR_Y,
  HEIGHT,
  PLUNGE_X,
  SEATS,
  STOVE_X,
  WIDTH,
} from "../../sim/layout.ts"
import { TRICKS, type GameEvent, type Kind, type Plunge } from "./game.ts"
import { SHAPES } from "./gestures.ts"

export const ATLAS = "sprites"
export const VIEW = { width: 180 }

const INSIDE = { x: 112, y: 108 }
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
const SEPIA = 0xd9b48c
const VIKING = 0xe8a868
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
  appeared: number
  horns: Phaser.GameObjects.Graphics | null
  image: Phaser.GameObjects.Image
  snapUntil: number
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

const DREAM_FRAMES: Record<
  keyof typeof TRICKS,
  { frames: string[]; scale: number }
> = {
  crayfish: { frames: ["crayfish"], scale: 1.4 },
  moose: { frames: ["moose_0", "moose_1"], scale: 0.5 },
  swan: { frames: ["swan_0", "swan_1"], scale: 0.85 },
  tomte: { frames: ["tomte_stand", "tomte_push0"], scale: 0.7 },
  triple: { frames: ["techbro_stand"], scale: 0.7 },
}

const seatPoint = (seat: number) => {
  const spot = SEATS[seat]
  const y: number = SEAT_Y[spot?.tier ?? 0]
  return { x: spot?.x ?? 100, y }
}

const approach = (from: number, to: number, step: number) =>
  Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step

export type Hooks = {
  frame: (events: GameEvent[]) => void
  ready: () => void
}

export class PlungeScene extends Phaser.Scene {
  private readonly model: () => Plunge
  private readonly hooks: Hooks
  private bucket!: Phaser.GameObjects.Image
  private door!: Phaser.GameObjects.Image
  private dreams = new Map<number, Phaser.GameObjects.Image>()
  private fire!: Phaser.GameObjects.Image
  private glyphs!: Phaser.GameObjects.Graphics
  private haze!: Phaser.GameObjects.Rectangle
  private interior!: Phaser.GameObjects.Image
  private markers!: Phaser.GameObjects.Graphics
  private people = new Map<number, Shown>()
  private player!: Phaser.GameObjects.Image
  private playerAt = { x: DOOR_X - 8, y: FLOOR_Y }
  private splashAt = 0
  private splashImage!: Phaser.GameObjects.Image
  private stones!: Phaser.GameObjects.Image
  private wall!: Phaser.GameObjects.Graphics
  private following = false
  private dt = 1 / 60

  constructor(model: () => Plunge, hooks: Hooks) {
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
    this.glyphs = this.add.graphics().setDepth(DEPTH.dream + 0.1)
    this.markers = this.add.graphics().setDepth(DEPTH.fx)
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
    const dt = Math.min(0.05, delta / 1000)
    this.dt = dt
    model.update(dt)
    const events = model.events.splice(0)
    for (const event of events) this.consume(event, model)
    this.render(model)
    this.hooks.frame(events)
  }

  private consume(event: GameEvent, model: Plunge) {
    if (event.type === "steam") {
      for (let index = 0; index < 3; index++) {
        const puff = this.add
          .image(
            STONES.x - 6 + index * 6,
            STONES.y - 4,
            ATLAS,
            `steam_${index}`,
          )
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
    } else if (event.type === "visitor") {
      const shown = this.show(model, event.who)
      if (shown) {
        shown.x = CRACK[3][0] + 4
        shown.y = SEAT_Y[1]
        shown.image.setAlpha(0)
        this.tweens.add({ alpha: 1, duration: 700, targets: shown.image })
      }
      this.cameras.main.shake(260, 0.01)
    } else if (event.type === "snap") {
      const shown = this.people.get(event.who)
      if (shown) shown.snapUntil = model.time + 0.5
      this.player.setTint(0xff9a8a)
      this.time.delayedCall(220, () => this.player.clearTint())
      this.cameras.main.shake(180, 0.012)
    } else if (event.type === "catch" && event.who !== null) {
      const dream = this.dreams.get(event.who)
      this.dreams.delete(event.who)
      if (dream)
        this.tweens.add({
          alpha: 0,
          duration: 450,
          onComplete: () => dream.destroy(),
          scale: 0.2,
          targets: dream,
          x: this.player.x,
          y: this.player.y - 18,
        })
    } else if (event.type === "trick" && event.trick === "swan") {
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
    } else if (event.type === "entry") {
      this.splashAt = model.time
      this.splashImage
        .setPosition(this.player.x, WATER)
        .setScale(event.belly ? 2.4 : 1.3)
        .setVisible(true)
      this.cameras.main.shake(
        event.belly ? 320 : 140,
        event.belly ? 0.02 : 0.006,
      )
    } else if (event.type === "faint") {
      this.cameras.main.shake(500, 0.015)
    }
  }

  private show(model: Plunge, id: number) {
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
      appeared: model.time,
      horns:
        person.kind === "viking"
          ? this.add.graphics().setDepth(DEPTH.moving + 0.1)
          : null,
      image,
      snapUntil: 0,
      x: at.x,
      y: at.y,
    }
    this.people.set(id, shown)
    return shown
  }

  private render(model: Plunge) {
    const time = model.time
    const stage = model.stage
    const inside = model.phase === "inside" || model.phase === "seat"
    this.fire.setFrame(`fire_${Math.floor(time * 8) % 3}`)
    this.stones.setAlpha(0.45 + model.steam * 0.3 + Math.sin(time * 3) * 0.05)
    this.haze.setAlpha(Math.min(0.42, model.steam * 0.22 + stage * 0.025))
    this.interior.setScale(stage >= 3 ? 1 + Math.sin(time * 2.4) * 0.012 : 1)
    this.door.setFrame(model.phase === "run" ? "door_open" : "door_closed")
    this.bucket.setFrame("bucket_full")
    this.renderPeople(model)
    this.renderPlayer(model)
    this.renderDreams(model)
    this.renderWall(model)
    this.renderMarkers(model)
    const splash = time - this.splashAt
    this.splashImage.setVisible(splash < 0.6 && this.splashAt > 0)
    this.splashImage.setFrame(`splash_${Math.min(3, Math.floor(splash * 7))}`)
    this.updateCamera(model, inside)
  }

  private renderPeople(model: Plunge) {
    const time = model.time
    const live = new Set<number>()
    for (const person of model.people) {
      live.add(person.id)
      const shown = this.show(model, person.id)
      if (!shown) continue
      const base = BASE[person.kind]
      let target = seatPoint(person.seat)
      if (person.kind === "champion")
        target = { x: CRACK[3][0] + 4, y: SEAT_Y[1] }
      else if (person.leaving) target = { x: DOOR_X + 4, y: FLOOR_Y }
      const step = (person.leaving ? 70 : 45) * this.dt
      shown.x = approach(shown.x, target.x, step * 1.6)
      shown.y = approach(shown.y, target.y, step)
      const moving = shown.x !== target.x || shown.y !== target.y
      const walk = Math.floor(time * 6) % 2
      let frame = `${base}_sit`
      if (person.kind === "champion") frame = `${base}_stand`
      if (moving)
        frame = person.leaving ? `${base}_flee${walk}` : `${base}_walk${walk}`
      if (person.windup > 0) frame = `${base}_windup${Math.floor(time * 8) % 2}`
      if (time < shown.snapUntil) frame = `${base}_snap`
      shown.image
        .setFrame(frame)
        .setPosition(Math.round(shown.x), Math.round(shown.y))
      shown.image.setFlipX(shown.x > (this.player.x || 0) && !moving)
      const tier = SEATS[person.seat]?.tier ?? 0
      shown.image.setDepth(
        moving ? DEPTH.moving : tier === 1 ? DEPTH.upper : DEPTH.lower,
      )
      if (person.leaving && person.kind === "nazi" && shown.x >= DOOR_X)
        shown.image.setAlpha(Math.max(0, shown.image.alpha - 0.05))
      if (person.kind === "champion" && time - shown.appeared > 3.2)
        shown.image.setAlpha(Math.max(0, shown.image.alpha - 0.03))
      if (shown.horns) {
        const x = Math.round(shown.x)
        const top = Math.round(shown.y) - 27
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
      }
    }
    for (const [id, shown] of this.people) {
      if (live.has(id)) continue
      shown.image.destroy()
      shown.horns?.destroy()
      this.people.delete(id)
    }
  }

  private renderPlayer(model: Plunge) {
    const player = this.player
    const time = model.time
    const walk = Math.floor(time * 7) % 2
    player.setAngle(0).setFlipX(false).setOrigin(0.5, 1)
    if (model.phase === "seat") {
      this.playerAt = { x: DOOR_X - 8, y: FLOOR_Y }
      player.setFrame("host_stand").setDepth(DEPTH.moving)
    } else if (model.phase === "inside" && model.seat !== null) {
      const at = seatPoint(model.seat)
      const moving = this.playerAt.x !== at.x || this.playerAt.y !== at.y
      this.playerAt.x = approach(this.playerAt.x, at.x, 75 * this.dt)
      this.playerAt.y = approach(this.playerAt.y, at.y, 45 * this.dt)
      const tier = SEATS[model.seat]?.tier ?? 0
      player
        .setFrame(moving ? `host_walk${walk}` : "host_sit")
        .setDepth(
          moving
            ? DEPTH.moving
            : tier === 1
              ? DEPTH.upper + 0.05
              : DEPTH.lower + 0.05,
        )
    } else if (model.phase === "run") {
      const target = this.playerAt.x < DOOR_X ? DOOR_X + 2 : PLUNGE_X
      this.playerAt.x = approach(this.playerAt.x, target, 110 * this.dt)
      this.playerAt.y = approach(this.playerAt.y, FLOOR_Y, 60 * this.dt)
      player.setFrame(`host_walk${walk}`).setDepth(DEPTH.diver)
    } else if (model.air && model.phase === "air") {
      const air = model.air
      const p = Math.min(1, air.t / air.duration)
      this.playerAt = {
        x: PLUNGE_X + 26 * p,
        y: FLOOR_Y - 4 * air.height * p * (1 - p) + (WATER - FLOOR_Y) * p,
      }
      player.setOrigin(0.5, 0.5).setDepth(DEPTH.diver)
      const current = air.current
      if (current) {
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
        if (current.trick === "tomte")
          player.setFlipX(Math.floor(k * 8) % 2 === 0)
      } else {
        const fall = Math.max(0, (p - 0.45) / 0.55)
        player.setFrame("host_hit").setAngle(180 * fall)
      }
    } else if (model.phase === "verdict" || model.phase === "results") {
      player.setFrame("host_swim").setDepth(DEPTH.diver)
      this.playerAt.y = WATER + 4 + Math.sin(time * 3)
      if (model.verdict?.fainted) this.playerAt.x = PLUNGE_X + 10
    }
    player.setPosition(Math.round(this.playerAt.x), Math.round(this.playerAt.y))
  }

  private renderDreams(model: Plunge) {
    const time = model.time
    const live = new Set<number>()
    this.glyphs.clear()
    for (const dream of model.dreams) {
      live.add(dream.id)
      const look = DREAM_FRAMES[dream.trick]
      let image = this.dreams.get(dream.id)
      if (!image) {
        image = this.add
          .image(dream.x, dream.y, ATLAS, look.frames[0])
          .setDepth(DEPTH.dream)
          .setScale(look.scale)
          .setAlpha(0)
        this.tweens.add({ alpha: 0.9, duration: 500, targets: image })
        this.dreams.set(dream.id, image)
      }
      const bob = Math.sin(time * 2.2 + dream.id) * 2
      image
        .setPosition(dream.x, dream.y + bob)
        .setFrame(
          look.frames[Math.floor(time * 3) % look.frames.length] ?? "swan_0",
        )
        .setFlipX(dream.vx < 0)
      const glyph = SHAPES[TRICKS[dream.trick].glyph]
      const size = 15
      const left = dream.x - size / 2
      const top = dream.y + bob - 27
      const points = glyph.map(
        (point) =>
          new Phaser.Math.Vector2(left + point.x * size, top + point.y * size),
      )
      const pulse = 0.65 + Math.sin(time * 5 + dream.id) * 0.25
      this.glyphs
        .lineStyle(4, 0x1a0e06, 0.7)
        .strokePoints(points)
        .lineStyle(3, 0xffc65a, 0.5 + 0.4 * pulse)
        .strokePoints(points)
        .lineStyle(1, 0xfffbe8, 1)
        .strokePoints(points)
    }
    for (const [id, image] of this.dreams) {
      if (live.has(id)) continue
      this.dreams.delete(id)
      this.tweens.add({
        alpha: 0,
        duration: 300,
        onComplete: () => image.destroy(),
        targets: image,
      })
    }
  }

  private renderWall(model: Plunge) {
    const wall = this.wall.clear()
    const stage = model.stage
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
    const level = model.crack
    if (level > 0) {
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
      if (level >= 2) {
        const blink = Math.sin(time * 2.4) > -0.7
        wall.fillStyle(0xfff1c8).fillRect(83, 93, 4, blink ? 2 : 1)
        if (blink) wall.fillStyle(0x140c08).fillRect(85, 93, 1, 2)
      }
    }
  }

  private renderMarkers(model: Plunge) {
    const markers = this.markers.clear()
    const time = model.time
    if (model.phase === "seat") {
      const bob = Math.round(Math.sin(time * 5) * 2.5)
      SEATS.forEach((_, seat) => {
        if (!model.free(seat)) return
        const { x, y } = seatPoint(seat)
        const glow = 0.75 + Math.sin(time * 6 + seat) * 0.25
        const top = y - 26 + bob
        markers
          .fillStyle(0x140c08, 0.9)
          .fillTriangle(x - 7, top - 1, x + 7, top - 1, x, top + 9)
          .fillRect(x - 3, top - 7, 6, 7)
          .fillStyle(0xfff6c0, glow)
          .fillTriangle(x - 5, top, x + 5, top, x, top + 7)
          .fillRect(x - 2, top - 6, 4, 6)
          .fillStyle(0xfff6c0, glow * 0.6)
          .fillRect(x - 7, y - 3, 14, 3)
      })
    }
    if (model.phase !== "inside") return
    for (const judge of model.judges) {
      const shown = this.people.get(judge.id)
      if (!shown) continue
      const x = Math.round(shown.x) - 2
      const y = Math.round(shown.y) - 34
      markers.fillStyle(0x140c08, 0.8).fillRect(x - 1, y - 1, 6, 7)
      markers.fillStyle(0xffffff).fillRect(x, y, 4, 5)
      markers
        .fillStyle(0x3a64c8)
        .fillRect(x + 1, y + 1, 2, 1)
        .fillRect(x + 1, y + 3, 2, 1)
    }
    for (const person of model.people) {
      if (person.windup <= 0) continue
      const shown = this.people.get(person.id)
      if (!shown) continue
      const frame = Math.floor(time * 6) % 2
      markers.fillStyle(frame ? 0xff4a3a : 0xffd27a)
      markers.fillRect(Math.round(shown.x) - 1, Math.round(shown.y) - 40, 2, 6)
      markers.fillRect(Math.round(shown.x) - 1, Math.round(shown.y) - 32, 2, 2)
    }
  }

  private updateCamera(model: Plunge, inside: boolean) {
    const camera = this.cameras.main
    if (inside) {
      if (this.following) {
        this.following = false
        camera.stopFollow()
        camera.pan(INSIDE.x, INSIDE.y, 600, "Sine.easeInOut")
        camera.zoomTo(1, 600)
      }
      return
    }
    if (!this.following && (model.phase === "run" || model.phase === "air")) {
      this.following = true
      camera.startFollow(this.player, true, 0.12, 0.12)
      camera.zoomTo(1.5, 700)
    }
  }

  anchor(who: number) {
    if (who === 0)
      return {
        x: this.player.x,
        y: this.player.y - (this.player.originY === 1 ? 26 : 16),
      }
    if (who === -1) return { x: STOVE_X, y: 110 }
    const shown = this.people.get(who)
    return shown ? { x: shown.x, y: shown.y - 26 } : null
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
    const view = this.cameras.main.worldView
    const x = view.x + fx * view.width
    const y = view.y + fy * view.height
    if (model.phase === "seat") {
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
      return
    }
    for (const person of model.people) {
      if (person.kind !== "nazi" || person.windup <= 0) continue
      const shown = this.people.get(person.id)
      if (shown && Math.hypot(shown.x - x, shown.y - 12 - y) < 18)
        model.tap(person.id)
    }
  }
}
