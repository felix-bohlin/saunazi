import "@fontsource/pixelify-sans/400.css"
import "@fontsource/pixelify-sans/700.css"
import "@fontsource/literata/400.css"
import "@fontsource/literata/400-italic.css"
import "@fontsource/literata/700.css"
import "@fontsource/courier-prime/400.css"
import "@fontsource/courier-prime/400-italic.css"
import "opui-css/css/imports.css"
import "../../styles/theme.css"
import "./ladles.css"
import Phaser from "phaser"
import { prologue } from "./prologue.ts"
import { LadlesScene, VIEW_WIDTH } from "./scene.ts"
import { MARKUP, Story } from "./story.ts"

const params = new URLSearchParams(location.search)
const app = document.getElementById("app")

if (app) {
  app.innerHTML = MARKUP
  const root = app.firstElementChild as HTMLElement
  const view = root.querySelector("[data-view]") as HTMLElement
  const scene = new LadlesScene()
  const story = new Story(root, scene)
  story.auto = params.has("auto")
  story.speed = Number(params.get("speed") ?? 1) || 1
  const area = view.getBoundingClientRect()
  const height = Math.round(
    Math.min(
      216,
      Math.max(150, (VIEW_WIDTH * area.height) / (area.width || 1)),
    ),
  )
  const game = new Phaser.Game({
    audio: { noAudio: true },
    backgroundColor: "#0d1222",
    banner: false,
    disableContextMenu: true,
    height,
    parent: "ladles-game",
    pixelArt: true,
    scale: { autoCenter: Phaser.Scale.CENTER_BOTH, mode: Phaser.Scale.FIT },
    scene: [scene],
    type: Phaser.AUTO,
    width: VIEW_WIDTH,
  })
  const placeFrame = () => {
    const canvas = game.canvas
    if (!canvas) return
    const box = view.getBoundingClientRect()
    const rect = canvas.getBoundingClientRect()
    Object.assign(story.frame.style, {
      height: `${rect.height}px`,
      left: `${rect.left - box.left}px`,
      top: `${rect.top - box.top}px`,
      width: `${rect.width}px`,
    })
  }
  game.scale.on("resize", placeFrame)
  new ResizeObserver(() => {
    game.scale.refresh()
    placeFrame()
  }).observe(view)
  game.events.on("poststep", (time: number) => story.frameUpdate(time / 1000))
  scene.ready = async () => {
    story.attach(game.textures)
    placeFrame()
    const beats = prologue(story, scene)
    const from = params.get("from")
    const start = Math.max(
      0,
      beats.findIndex((beat) => beat.at === from),
    )
    if (start > 0) {
      story.name = params.get("name") ?? "Saga"
      story.mode("play")
      scene.lightFire()
    }
    for (const beat of beats.slice(start)) await beat.run()
  }
  Object.assign(window, { ladles: { game, scene, story } })
}
