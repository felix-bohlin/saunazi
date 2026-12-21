import Phaser from "phaser"
import { BRIDGE_Y, STRING_LIGHTS } from "./scenery.ts"
import { FLOOR_Y, WIDTH } from "../sim/layout.ts"
import { isActive } from "../sim/nazis.ts"
import {
  CHOIR_WARNING,
  POLE_X,
  poleReady,
  TOMTE_SPOT,
} from "../sim/traditions.ts"
import type { NightState, TraditionPhase } from "../sim/types.ts"

const ADVENT_STAR = { x: 161, y: 97 }
const BONFIRE = { x: 236, y: 112 }
const JULGRAN = { x: 230, y: FLOOR_Y }
const POLE_TOP = FLOOR_Y - 62
const PROCESSION = { from: 200, to: WIDTH - 28, y: BRIDGE_Y - 1 }

const HEAD_Y: Record<string, number> = {
  drink: 11,
  flee0: 6,
  flee1: 5,
  hit: 3,
  sit: 11,
  stand: 6,
  swim: 14,
  walk0: 6,
  walk1: 5,
  work: 6,
}

export type TraditionFxHost = {
  atlas: string
  burst: (frame: string, x: number, y: number) => void
  clock: () => number
  depth: { back: number; fx: number; people: number }
  floatUp: (frame: string, x: number, y: number, tint: number) => void
  image: (key: string) => Phaser.GameObjects.Image | undefined
  lamps: () => number
  unlit: (image: Phaser.GameObjects.Image) => void
}

const headTop = (image: Phaser.GameObjects.Image) => {
  const pose = String(image.frame.name).split("_").at(-1) ?? "stand"
  const top = image.y - image.displayHeight * image.originY
  return top + (HEAD_Y[pose] ?? 6)
}

export class TraditionFx {
  private readonly bonfire: Phaser.GameObjects.Image | null = null
  private readonly candles = new Map<number, Phaser.GameObjects.Image>()
  private readonly crowns = new Map<number, Phaser.GameObjects.Image>()
  private readonly fireGlows: Phaser.GameObjects.Image[] = []
  private readonly host: TraditionFxHost
  private readonly kind: string | null
  private readonly lanterns: Phaser.GameObjects.Image[] = []
  private nextNote = 0
  private readonly pole: Phaser.GameObjects.Image | null = null
  private readonly poleGlow: Phaser.GameObjects.Image | null = null
  private readonly poleHint: Phaser.GameObjects.Image | null = null
  private readonly procession: Phaser.GameObjects.Image | null = null
  private readonly processionGlow: Phaser.GameObjects.Image | null = null
  private readonly scene: Phaser.Scene
  private readonly starGlow: Phaser.GameObjects.Image | null = null

  constructor(scene: Phaser.Scene, host: TraditionFxHost, s: NightState) {
    this.scene = scene
    this.host = host
    this.kind = s.night.tradition?.kind ?? null
    const { atlas, depth } = host
    const glow = (x: number, y: number, layer: number, tint = 0xffffff) =>
      scene.add
        .image(x, y, atlas, "glow_lamp")
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(tint)
        .setDepth(layer)
        .setAlpha(0)
    switch (this.kind) {
      case "christmas":
      case "lucia": {
        const star = scene.add
          .image(ADVENT_STAR.x, ADVENT_STAR.y, atlas, "advent_star")
          .setDepth(-4.6)
        host.unlit(star)
        this.starGlow = glow(ADVENT_STAR.x, ADVENT_STAR.y, -4.59).setScale(0.6)
        if (this.kind === "christmas")
          scene.add
            .image(JULGRAN.x, JULGRAN.y, atlas, "julgran")
            .setOrigin(0.5, 1)
            .setDepth(depth.back - 0.1)
        if (this.kind === "lucia") {
          this.procession = scene.add
            .image(PROCESSION.from, PROCESSION.y, atlas, "procession_0")
            .setOrigin(0, 1)
            .setDepth(-4.8)
            .setVisible(false)
          host.unlit(this.procession)
          this.processionGlow = glow(0, PROCESSION.y - 3, -4.79, 0xffd27a)
            .setScale(1.1, 0.5)
            .setVisible(false)
        }
        break
      }
      case "crayfish":
        for (const light of STRING_LIGHTS.filter(
          (_, index) => index % 3 === 1,
        )) {
          const lantern = scene.add
            .image(light.x, light.y + 1, atlas, "lantern")
            .setOrigin(0.5, 0)
            .setDepth(depth.back + 0.2)
          host.unlit(lantern)
          this.lanterns.push(lantern)
        }
        break
      case "midsummer":
        this.pole = scene.add
          .image(POLE_X, FLOOR_Y, atlas, "maypole")
          .setOrigin(0.5, 1)
          .setDepth(depth.back - 0.1)
        this.poleGlow = scene.add
          .image(POLE_X, POLE_TOP + 10, atlas, "glow_lamp")
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(1.4)
          .setDepth(depth.back)
          .setAlpha(0)
        this.poleHint = scene.add
          .image(POLE_X, POLE_TOP - 8, atlas, "fx_note")
          .setDepth(depth.fx)
          .setTint(0xffe3a3)
          .setVisible(false)
        host.unlit(this.poleHint)
        break
      case "valborg":
        this.bonfire = scene.add
          .image(BONFIRE.x, BONFIRE.y, atlas, "bonfire_0")
          .setOrigin(0.5, 1)
          .setDepth(-4.85)
          .setVisible(false)
        host.unlit(this.bonfire)
        this.fireGlows.push(
          glow(BONFIRE.x, BONFIRE.y - 5, -4.84, 0xffa060).setScale(1.6),
          glow(BONFIRE.x, BONFIRE.y + 6, -4.84, 0xff8a3a).setScale(0.5, 1.4),
        )
        break
      default:
        break
    }
  }

  handle(s: NightState, phase: TraditionPhase) {
    const { burst, floatUp } = this.host
    switch (phase) {
      case "song":
        for (let index = 0; index < 3; index++)
          this.scene.time.delayedCall(index * 160, () => {
            floatUp("crayfish", 300 + index * 16, FLOOR_Y - 20, 0xffffff)
            floatUp("fx_note", 306 + index * 16, FLOOR_Y - 26, 0xffe3a3)
          })
        break
      case "gift":
      case "smallGift": {
        const x = s.tradition.tomte?.x ?? TOMTE_SPOT
        floatUp("logs", x, FLOOR_Y - 26, 0xffffff)
        if (phase === "gift")
          this.scene.time.delayedCall(200, () =>
            floatUp("bottle", x + 6, FLOOR_Y - 26, 0xffffff),
          )
        burst("fx_star", x, FLOOR_Y - 30)
        break
      }
      case "coal":
        for (const nazi of s.nazis)
          if (isActive(nazi)) floatUp("logs", nazi.x, FLOOR_Y - 30, 0x2a2a2a)
        break
      case "light":
        for (let index = 0; index < 3; index++)
          this.scene.time.delayedCall(index * 160, () =>
            floatUp(
              "pixel",
              BONFIRE.x - 2 + index * 2,
              BONFIRE.y - 10,
              0xffd76a,
            ),
          )
        break
      case "dance":
        burst("fx_heart", POLE_X, POLE_TOP + 4)
        break
      default:
        break
    }
  }

  update(s: NightState) {
    const clock = this.host.clock()
    const lamps = this.host.lamps()
    this.starGlow?.setAlpha(0.25 + lamps * 0.5)
    this.updateLucia(s, clock, lamps)
    this.updateCrowns(s)
    if (this.bonfire) {
      const lit = s.tradition.bonfire
      this.bonfire
        .setVisible(lit)
        .setFrame(`bonfire_${Math.floor(clock * 7) % 3}`)
      for (const glow of this.fireGlows)
        glow.setAlpha(
          lit ? (0.55 + Math.sin(clock * 9) * 0.1) * (0.4 + lamps) : 0,
        )
    }
    this.lanterns.forEach((lantern, index) =>
      lantern.setAngle(Math.sin(clock * 1.6 + index) * 6),
    )
    if (this.pole && this.poleGlow) {
      const ready = poleReady(s)
      this.poleGlow.setAlpha(ready ? 0.35 + Math.sin(clock * 5) * 0.25 : 0)
      this.poleHint
        ?.setVisible(ready)
        .setY(Math.round(POLE_TOP - 8 + Math.sin(clock * 6) * 1.5))
      if (s.tradition.dance > 0 && clock > this.nextNote) {
        this.nextNote = clock + 0.35
        this.host.floatUp(
          "fx_note",
          POLE_X + Phaser.Math.Between(-24, 24),
          FLOOR_Y - 30,
          0xffe3a3,
        )
      }
    }
  }

  private updateLucia(s: NightState, clock: number, lamps: number) {
    if (this.kind !== "lucia") return
    const at = s.night.tradition?.at ?? 0
    const walking = s.tradition.warned && !s.tradition.fired
    if (this.procession) {
      this.procession.setVisible(walking)
      if (walking) {
        const progress =
          1 - Math.max(0, at - s.tick / 10) / Math.max(1, CHOIR_WARNING)
        this.procession
          .setX(PROCESSION.from + progress * (PROCESSION.to - PROCESSION.from))
          .setFrame(`procession_${Math.floor(clock * 3) % 2}`)
        this.processionGlow
          ?.setX(this.procession.x + 12)
          .setAlpha((0.35 + Math.sin(clock * 9) * 0.05) * lamps)
      }
      this.processionGlow?.setVisible(walking)
    }
    const seen = new Set<number>()
    for (const guest of s.guests) {
      if (guest.kind !== "lucia") continue
      const image = this.host.image(`g${guest.id}`)
      if (!image?.visible) continue
      seen.add(guest.id)
      let candle = this.candles.get(guest.id)
      if (!candle) {
        candle = this.scene.add
          .image(0, 0, this.host.atlas, "glow_small")
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(this.host.depth.fx - 0.5)
        this.candles.set(guest.id, candle)
      }
      candle
        .setPosition(image.x, headTop(image) - 4)
        .setAlpha(
          (0.45 + Math.sin(clock * 11 + guest.id) * 0.1) * (0.5 + lamps),
        )
      if (guest.state === "sing" && clock > this.nextNote) {
        this.nextNote = clock + 0.5
        this.host.floatUp("fx_note", image.x, headTop(image) - 6, 0xfff2c0)
      }
    }
    for (const [id, candle] of this.candles)
      if (!seen.has(id)) {
        candle.destroy()
        this.candles.delete(id)
      }
  }

  private updateCrowns(s: NightState) {
    if (this.kind !== "midsummer") return
    const seen = new Set<number>()
    for (const guest of s.guests) {
      if (guest.kind === "lucia" || guest.kind === "tomte") continue
      const image = this.host.image(`g${guest.id}`)
      if (!image?.visible) continue
      seen.add(guest.id)
      let crown = this.crowns.get(guest.id)
      if (!crown) {
        crown = this.scene.add
          .image(0, 0, this.host.atlas, "crown")
          .setOrigin(0.5, 0)
        this.crowns.set(guest.id, crown)
      }
      crown
        .setPosition(image.x - (image.flipX ? 1 : 0), headTop(image) - 2)
        .setAngle(image.angle)
        .setDepth(image.depth + 0.00005)
    }
    for (const [id, crown] of this.crowns)
      if (!seen.has(id)) {
        crown.destroy()
        this.crowns.delete(id)
      }
  }
}
