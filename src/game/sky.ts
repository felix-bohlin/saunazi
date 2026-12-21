import Phaser from "phaser"
import type { NightDef } from "../../shared/nights.ts"
import { clockHour, daylight, type Daylight } from "../sim/daylight.ts"
import { DOOR_X, FLOOR_Y, TICK_RATE, WIDTH } from "../sim/layout.ts"
import type { NightState } from "../sim/types.ts"
import { forecast, weatherAt, type Weather } from "../sim/weather.ts"
import { HORIZON_Y } from "./scenery.ts"

const WHITE = 0xffffff
const INTERIOR = { x: 40, y: 81 }

const ramp = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export const mixColor = (a: number, b: number, t: number) => {
  const channel = (shift: number) => {
    const from = (a >> shift) & 0xff
    const to = (b >> shift) & 0xff
    return Math.round(from + (to - from) * t) << shift
  }
  return channel(16) | channel(8) | channel(0)
}

const SKY_STOPS = [
  { at: -0.5, evening: "sky_night", morning: "sky_night" },
  { at: -0.12, evening: "sky_dusk", morning: "sky_dusk" },
  { at: 0.03, evening: "sky_golden", morning: "sky_dawn" },
  { at: 0.28, evening: "sky_day", morning: "sky_day" },
] as const

export type Lighting = {
  daylight: Daylight
  hour: number
  lamps: number
  outdoor: number
  weather: Weather
}

type Cloud = { image: Phaser.GameObjects.Image; rank: number; speed: number }
type Fog = { images: Phaser.GameObjects.Image[]; speed: number; y: number }

export class Sky {
  lighting: Lighting
  readonly unlit = new Set<Phaser.GameObjects.GameObject>()
  private readonly clouds: Cloud[] = []
  private readonly fog: Fog[] = []
  private readonly forecast: ReturnType<typeof forecast>
  private readonly landDay: Phaser.GameObjects.Image
  private readonly landDusk: Phaser.GameObjects.Image
  private readonly lights: Phaser.GameObjects.Image
  private readonly moon: Phaser.GameObjects.Image
  private readonly night: NightDef
  private readonly overcast: Phaser.GameObjects.Rectangle
  private readonly rain: Phaser.GameObjects.Particles.ParticleEmitter
  private readonly skyBack: Phaser.GameObjects.Image
  private readonly skyFront: Phaser.GameObjects.Image
  private readonly snow: Phaser.GameObjects.Particles.ParticleEmitter
  private readonly stars: Phaser.GameObjects.Image
  private readonly sun: Phaser.GameObjects.Image
  private readonly sunGlow: Phaser.GameObjects.Image

  constructor(scene: Phaser.Scene, atlas: string, s: NightState) {
    this.night = s.night
    this.forecast = forecast(s.night.season, s.seed)
    const image = (x: number, y: number, frame: string, depth: number) => {
      const created = scene.add
        .image(x, y, atlas, frame)
        .setOrigin(0, 0)
        .setDepth(depth)
      this.unlit.add(created)
      return created
    }
    this.skyBack = image(0, 0, "sky_night", -10)
    this.skyFront = image(0, 0, "sky_dusk", -9.9)
    this.stars = image(0, 0, "stars", -9.6)
    this.moon = image(0, 0, "moon", -9.5).setOrigin(0.5)
    this.sunGlow = image(0, 0, "glow_lamp", -9.4)
      .setOrigin(0.5)
      .setScale(3)
      .setBlendMode(Phaser.BlendModes.ADD)
    this.sun = image(0, 0, "sun", -9.3).setOrigin(0.5)
    this.overcast = scene.add
      .rectangle(0, 0, WIDTH, HORIZON_Y, 0x9aa3b5)
      .setOrigin(0, 0)
      .setDepth(-9)
    for (let index = 0; index < 8; index++) {
      const cloud = image(
        Math.random() * (WIDTH + 80) - 80,
        8 + Math.random() * 62,
        `cloud_${index % 3}`,
        -8.5,
      )
      this.clouds.push({
        image: cloud,
        rank: index / 8,
        speed: 2 + Math.random() * 4,
      })
    }
    this.landDusk = image(0, 0, "land_dusk", -5)
    this.landDay = image(0, 0, "land_day", -4.9)
    this.lights = image(0, 0, "lights", -4.8)
    image(INTERIOR.x, INTERIOR.y, "interior", -4.7)
    for (const [y, speed] of [
      [96, 3],
      [118, -2],
      [158, 4],
      [182, -3],
    ] as const) {
      const images = [0, 1, 2].map((index) =>
        image(index * 192 - 96, y, "fog", y < 150 ? -4.75 : 7.5),
      )
      this.fog.push({ images, speed, y })
    }
    const roof = new Phaser.Geom.Rectangle(28, 64, DOOR_X - 16, FLOOR_Y - 64)
    this.rain = scene.add
      .particles(0, 0, atlas, {
        alpha: 0.75,
        deathZone: { source: roof, type: "onEnter" },
        emitZone: {
          source: new Phaser.Geom.Rectangle(-20, -6, WIDTH + 60, 1),
          type: "random",
        },
        emitting: false,
        frame: "raindrop",
        frequency: 14,
        lifespan: { max: 850, min: 520 },
        speedX: { max: -24, min: -36 },
        speedY: { max: 320, min: 260 },
      })
      .setDepth(9)
    this.snow = scene.add
      .particles(0, 0, atlas, {
        accelerationX: { max: 6, min: -6 },
        deathZone: { source: roof, type: "onEnter" },
        emitZone: {
          source: new Phaser.Geom.Rectangle(-20, -4, WIDTH + 40, 1),
          type: "random",
        },
        emitting: false,
        frame: "snowflake",
        frequency: 70,
        lifespan: 9000,
        speedX: { max: 4, min: -10 },
        speedY: { max: 34, min: 18 },
      })
      .setDepth(9)
    this.unlit.add(this.rain)
    this.unlit.add(this.snow)
    this.lighting = this.compute(s)
    this.update(s, 0)
  }

  private compute(s: NightState): Lighting {
    const hour = clockHour(this.night, s.tick / TICK_RATE)
    const light = daylight(this.night.season, hour)
    const weather = weatherAt(this.forecast, s.tick / TICK_RATE)
    const e = light.elevation
    const night = ramp(-0.12, -0.5, e)
    const day = ramp(-0.02, 0.18, e)
    const golden = ramp(-0.05, 0.02, e) * (1 - ramp(0.05, 0.2, e))
    const grey = Math.min(1, weather.cloud * 0.45 + weather.rain * 0.25)
    let outdoor = mixColor(WHITE, 0xa4acd4, night)
    outdoor = mixColor(outdoor, 0xffe0c0, golden * day * (1 - grey))
    outdoor = mixColor(outdoor, 0xc4c8d4, grey * 0.6)
    return {
      daylight: light,
      hour,
      lamps: Math.max(1 - ramp(-0.04, 0.1, e), grey * 0.5 * (1 - day)),
      outdoor,
      weather,
    }
  }

  isInside(x: number, y: number) {
    return x >= INTERIOR.x && x <= DOOR_X - 4 && y >= 76 && y <= FLOOR_Y + 2
  }

  update(s: NightState, seconds: number) {
    const lighting = this.compute(s)
    this.lighting = lighting
    const { daylight: light, weather } = lighting
    const e = light.elevation
    const night = ramp(-0.12, -0.5, e)
    const day = ramp(-0.02, 0.18, e)
    const golden = ramp(-0.05, 0.02, e) * (1 - ramp(0.05, 0.2, e))
    const cloud = weather.cloud

    const stops = SKY_STOPS
    let index = 0
    while (index < stops.length - 2 && e > (stops[index + 1]?.at ?? 0)) index++
    const low = stops[index]
    const high = stops[index + 1]
    if (low && high) {
      const key = light.morning ? "morning" : "evening"
      this.skyBack.setFrame(low[key])
      this.skyFront
        .setFrame(high[key])
        .setAlpha(Math.min(1, Math.max(0, (e - low.at) / (high.at - low.at))))
    }

    this.stars.setAlpha(ramp(-0.02, -0.25, e) * (1 - cloud))
    if (light.moon === null) this.moon.setVisible(false)
    else
      this.moon
        .setVisible(true)
        .setPosition(
          Math.round(40 + light.moon * 300),
          Math.round(70 - Math.sin(light.moon * Math.PI) * 46),
        )
        .setAlpha((1 - ramp(-0.08, 0.06, e)) * (1 - cloud * 0.85))
    if (light.sun === null) {
      this.sun.setVisible(false)
      this.sunGlow.setVisible(false)
    } else {
      const x = Math.round(20 + light.sun * 344)
      const y = Math.round(Math.max(24, 114 - e * 110))
      const warm = 1 - ramp(0, 0.2, e)
      this.sun
        .setVisible(true)
        .setPosition(x, y)
        .setTint(mixColor(0xfff6d8, 0xff9850, warm))
        .setAlpha(1 - cloud * 0.85)
      this.sunGlow
        .setVisible(true)
        .setPosition(x, y)
        .setTint(mixColor(0xfff0c0, 0xff8040, warm))
        .setAlpha((0.35 + warm * 0.4) * (1 - cloud))
    }
    this.overcast
      .setFillStyle(
        mixColor(mixColor(0x9aa3b5, 0xc8a090, golden), 0x1c2234, night),
      )
      .setAlpha(Math.min(0.85, cloud * 0.7 + weather.rain * 0.15))

    const cloudTint = mixColor(
      mixColor(mixColor(WHITE, 0xffc4a0, golden), 0x343b58, night),
      0x7c8496,
      weather.rain * 0.7,
    )
    for (const item of this.clouds) {
      const image = item.image
      image.x += item.speed * seconds * (1 + weather.rain)
      if (image.x > WIDTH + 10) {
        image.x = -image.width - 10
        image.y = 8 + Math.random() * 62
      }
      image
        .setTint(cloudTint)
        .setAlpha(Math.min(1, Math.max(0, cloud * 1.6 - item.rank)))
    }

    this.landDay.setAlpha(day)
    let land = mixColor(WHITE, 0x7a84b8, night)
    land = mixColor(land, 0xffcfa0, golden * day * (1 - cloud))
    land = mixColor(land, day > 0.5 ? 0xb4bac6 : 0x8a90a8, cloud * 0.4)
    land = mixColor(land, 0x9aa0b0, weather.rain * 0.25)
    this.landDusk.setTint(land)
    this.landDay.setTint(land)
    this.lights.setAlpha(lighting.lamps)

    for (const band of this.fog) {
      const alpha = weather.fog * (band.y < 150 ? 0.55 : 0.4)
      const tint = mixColor(WHITE, 0x5c6484, night)
      for (const image of band.images) {
        image.x += band.speed * seconds
        if (image.x > WIDTH) image.x -= 192 * 3
        if (image.x < -192) image.x += 192 * 3
        image
          .setAlpha(alpha)
          .setTint(tint)
          .setVisible(alpha > 0.01)
      }
    }

    this.toggle(this.rain, weather.rain, 14)
    this.toggle(this.snow, weather.snow, 70)
  }

  private toggle(
    emitter: Phaser.GameObjects.Particles.ParticleEmitter,
    amount: number,
    frequency: number,
  ) {
    if (amount < 0.05) {
      if (emitter.emitting) emitter.stop()
      return
    }
    const rate = Math.round(frequency / (Math.ceil(amount * 4) / 4))
    if (emitter.frequency !== rate) emitter.setFrequency(rate)
    if (!emitter.emitting) emitter.start()
  }
}
