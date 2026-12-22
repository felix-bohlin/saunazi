import "@fontsource/pixelify-sans/400.css"
import "@fontsource/pixelify-sans/700.css"
import "opui-css/css/imports.css"
import "../../styles/theme.css"
import "./plunge.css"
import Phaser from "phaser"
import { Evening, type VisitorKind } from "./game.ts"
import { PlungeScene, VIEW } from "./scene.ts"
import { MARKUP, Ui } from "./ui.ts"

const params = new URLSearchParams(location.search)
const visitors = (params.get("visitors") ?? "")
  .split(",")
  .filter((kind): kind is VisitorKind =>
    ["champion", "nazi", "viking"].includes(kind),
  )
const app = document.getElementById("app")

if (app) {
  app.innerHTML = MARKUP
  const root = app.firstElementChild as HTMLElement
  let model = new Evening(visitors)
  const ui = new Ui(root, () => model, params.has("debug"))
  const scene = new PlungeScene(() => model, {
    frame: (events) => ui.frameUpdate(events),
    ready: () => {
      ui.attach(scene, game.textures)
      ui.intro(params.has("again"))
      placeFrame()
    },
  })
  scene.speed = Number(params.get("speed") ?? 1) || 1
  const view = root.querySelector("[data-view]") as HTMLElement
  const area = view.getBoundingClientRect()
  const height = Math.round(
    Math.min(
      216,
      Math.max(150, (VIEW.width * area.height) / (area.width || 1)),
    ),
  )
  const game = new Phaser.Game({
    audio: { noAudio: true },
    backgroundColor: "#0d1222",
    banner: false,
    disableContextMenu: true,
    height,
    parent: "plunge-game",
    pixelArt: true,
    scale: { autoCenter: Phaser.Scale.CENTER_BOTH, mode: Phaser.Scale.FIT },
    scene: [scene],
    type: Phaser.AUTO,
    width: VIEW.width,
  })
  const placeFrame = () => {
    const canvas = game.canvas
    if (!canvas) return
    const box = view.getBoundingClientRect()
    const rect = canvas.getBoundingClientRect()
    Object.assign(ui.frame.style, {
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
  ui.onFreeze = (frozen) => {
    if (frozen) scene.scene.pause()
    else scene.scene.resume()
  }
  ui.onRestart = () => {
    model = new Evening()
    location.search = "?again"
  }
  Object.assign(window, { plunge: { game, model: () => model, ui } })
}
