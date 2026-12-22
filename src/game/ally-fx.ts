import Phaser from "phaser"
import { STAND_ORIGIN } from "./people.ts"
import type { AllyKind } from "../../shared/nights.ts"
import { DOOR_X, FLOOR_Y, PLUNGE_X, STOVE_X, WATER_Y } from "../sim/layout.ts"
import type { NightState } from "../sim/types.ts"
import { BENCH_Y } from "./scenery.ts"

const BOOMBOX = { x: 289, y: BENCH_Y }
const MOOSE = { x: DOOR_X + 16, y: FLOOR_Y + 1 }

type Helper = {
  born: number
  direction: number
  image: Phaser.GameObjects.Image
  kind: AllyKind
  leaving: boolean
  nextBite: number
  targetId: number | null
}

export type AllyFxHost = {
  atlas: string
  burst: (frame: string, x: number, y: number) => void
  clock: () => number
  depth: { fx: number; people: number; water: number }
  floatUp: (frame: string, x: number, y: number, tint: number) => void
  nazi: (id: number) => Phaser.GameObjects.Image | undefined
  puff: (x: number, y: number, size: 0 | 1 | 2) => void
}

export class AllyFx {
  private readonly boombox: Phaser.GameObjects.Image
  private helpers: Helper[] = []
  private readonly host: AllyFxHost
  private readonly moose: Phaser.GameObjects.Image
  private nextNote = 0
  private shown = { boombox: false, moose: false }
  private readonly scene: Phaser.Scene

  constructor(scene: Phaser.Scene, host: AllyFxHost) {
    this.scene = scene
    this.host = host
    this.moose = scene.add
      .image(MOOSE.x, MOOSE.y, host.atlas, "moose_0")
      .setOrigin(0.5, 33 / 34)
      .setFlipX(true)
      .setDepth(host.depth.people + 0.2)
      .setVisible(false)
    this.boombox = scene.add
      .image(BOOMBOX.x, BOOMBOX.y, host.atlas, "boombox")
      .setOrigin(0.5, 1)
      .setDepth(host.depth.people + 0.3)
      .setVisible(false)
  }

  private appear(image: Phaser.GameObjects.Image) {
    image.setVisible(true).setScale(0.3).setAlpha(1)
    this.scene.tweens.add({
      duration: 220,
      ease: "Back.Out",
      scale: 1,
      targets: image,
    })
  }

  private vanish(image: Phaser.GameObjects.Image) {
    this.scene.tweens.add({
      alpha: 0,
      duration: 300,
      onComplete: () => image.setVisible(false),
      targets: image,
    })
  }

  spawn(kind: AllyKind, targetId: number | null) {
    const { atlas, depth } = this.host
    const add = (x: number, y: number, frame: string) =>
      this.scene.add
        .image(Math.round(x), y, atlas, frame)
        .setOrigin(0.5, STAND_ORIGIN)
        .setDepth(depth.people + 0.25)
    let image: Phaser.GameObjects.Image | null = null
    switch (kind) {
      case "pertti":
        image = add(STOVE_X + 16, FLOOR_Y, "pertti_work").setFlipX(true)
        this.scene.cameras.main.shake(160, 0.004)
        for (let index = 0; index < 6; index++)
          this.scene.time.delayedCall(index * 90, () =>
            this.host.puff(
              STOVE_X + Phaser.Math.Between(-10, 30),
              FLOOR_Y - 30,
              2,
            ),
          )
        break
      case "birgitta": {
        const target = targetId === null ? undefined : this.host.nazi(targetId)
        const x = target?.x ?? DOOR_X + 20
        const fromLeft = x < PLUNGE_X
        image = add(x + (fromLeft ? -11 : 11), FLOOR_Y, "birgitta_stand")
        image.setFlipX(!fromLeft)
        break
      }
      case "swan": {
        const target = targetId === null ? undefined : this.host.nazi(targetId)
        image = add((target?.x ?? 300) + 14, WATER_Y + 4, "swan_0")
          .setOrigin(0.5, 15 / 16)
          .setFlipX(true)
        this.scene.tweens.add({
          duration: 260,
          ease: "Quad.Out",
          targets: image,
          y: FLOOR_Y,
        })
        break
      }
      case "moose":
      case "playlist":
        return
    }
    if (!image) return
    image.setScale(0.3)
    this.scene.tweens.add({
      duration: 200,
      ease: "Back.Out",
      scale: 1,
      targets: image,
    })
    this.helpers.push({
      born: this.host.clock(),
      direction: image.flipX ? -1 : 1,
      image,
      kind,
      leaving: false,
      nextBite: 0,
      targetId,
    })
  }

  update(s: NightState, seconds: number) {
    const clock = this.host.clock()
    this.updateMoose(s, clock)
    this.updateBoombox(s, clock)
    for (const helper of this.helpers) {
      const age = clock - helper.born
      if (helper.kind === "pertti") this.pertti(helper, age)
      if (helper.kind === "birgitta") this.birgitta(helper, age, seconds)
      if (helper.kind === "swan") this.swan(helper, s, age, seconds)
    }
    this.helpers = this.helpers.filter((helper) => helper.image.active)
  }

  private leave(helper: Helper) {
    if (helper.leaving) return
    helper.leaving = true
    this.scene.tweens.add({
      alpha: 0,
      duration: 350,
      onComplete: () => helper.image.destroy(),
      targets: helper.image,
    })
  }

  private pertti(helper: Helper, age: number) {
    const frame = Math.floor(age * 5) % 2 === 0 ? "work" : "stand"
    helper.image.setFrame(`pertti_${frame}`)
    if (age > 1.8) this.leave(helper)
  }

  private birgitta(helper: Helper, age: number, seconds: number) {
    const image = helper.image
    const direction = helper.direction
    if (age < 0.2) image.setFrame("birgitta_work")
    else if (age < 1) {
      image.setFrame("birgitta_snap")
      if (age < 0.35) image.x += direction * 20 * seconds
    } else {
      image
        .setFlipX(direction > 0)
        .setFrame(`birgitta_walk${Math.floor(age * 6) % 2}`)
      image.x -= direction * 30 * seconds
    }
    if (age > 2) this.leave(helper)
  }

  private swan(helper: Helper, s: NightState, age: number, seconds: number) {
    const image = helper.image
    const clock = this.host.clock()
    image.setFrame(`swan_${Math.floor(age * 8) % 2}`)
    const nazi = s.nazis.find((candidate) => candidate.id === helper.targetId)
    const target =
      helper.targetId === null ? undefined : this.host.nazi(helper.targetId)
    if (!nazi || !target || age > 4.5) {
      this.leave(helper)
      return
    }
    const swimming = nazi.state === "swimAway" || nazi.state === "splash"
    const side = swimming ? -16 : target.x >= image.x ? -12 : 12
    const goal = target.x + side
    image.x += Phaser.Math.Clamp(goal - image.x, -90 * seconds, 90 * seconds)
    image.setFlipX(target.x < image.x)
    if (swimming) {
      image.setOrigin(0.5, 12 / 16).setDepth(this.host.depth.water - 0.4)
      image.y = WATER_Y + Math.round(Math.sin(clock * 3))
    } else if (age > 0.3) image.y = FLOOR_Y
    if (!swimming && clock > helper.nextBite && age > 0.3) {
      helper.nextBite = clock + 0.45
      this.host.burst("fx_spark", target.x, FLOOR_Y - 12)
    }
  }

  private toggle(
    key: "boombox" | "moose",
    image: Phaser.GameObjects.Image,
    on: boolean,
  ) {
    if (on === this.shown[key]) return
    this.shown[key] = on
    this.scene.tweens.killTweensOf(image)
    if (on) this.appear(image)
    else this.vanish(image)
  }

  private updateMoose(s: NightState, clock: number) {
    const left = s.effects.mooseLeft
    this.toggle("moose", this.moose, left > 0)
    if (left <= 0) return
    this.moose.setFrame(`moose_${Math.floor(clock * 0.8) % 2}`)
    if (left < 2) this.moose.setAlpha(Math.floor(clock * 6) % 2 ? 1 : 0.4)
  }

  private updateBoombox(s: NightState, clock: number) {
    const left = s.effects.playlistLeft
    this.toggle("boombox", this.boombox, left > 0)
    if (left > 0) {
      this.boombox.y = BOOMBOX.y - (Math.floor(clock * 4) % 2)
      if (clock > this.nextNote) {
        this.nextNote = clock + 0.35
        this.host.floatUp(
          "fx_note",
          BOOMBOX.x + Phaser.Math.Between(-4, 4),
          BOOMBOX.y - 10,
          0x8ff0c0,
        )
      }
    }
  }
}
