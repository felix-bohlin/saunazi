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
import { dawn, epilogue } from "./dawn.ts"
import { ch1, ch2, ch3 } from "./hours.ts"
import { ch4, ch5, ch6 } from "./late.ts"
import { CHAPTERS, seedBefore, type Chapter } from "./notebook.ts"
import { prologue } from "./prologue.ts"
import { LadlesScene, VIEW_WIDTH } from "./scene.ts"
import type { Ctx } from "./stage.ts"
import { MARKUP, Story } from "./story.ts"

const RUN: Record<Exclude<Chapter, "prologue">, (ctx: Ctx) => Promise<void>> = {
  ch1,
  ch2,
  ch3,
  ch4,
  ch5,
  ch6,
  dawn,
  epilogue,
}

const NAMES: Record<Chapter, string> = {
  ch1: "Kapitel I, 23:00",
  ch2: "Kapitel II, 00:00",
  ch3: "Kapitel III, 01:00",
  ch4: "Kapitel IV, 02:00",
  ch5: "Kapitel V, 03:00",
  ch6: "Kapitel VI, 05:00",
  dawn: "Gryning, 06:00",
  epilogue: "Epilog",
  prologue: "Torsdag",
}

const isChapter = (value: string | null): value is Chapter =>
  CHAPTERS.includes(value as Chapter)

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
    const ctx = { scene, story }
    const runPrologue = async (from: string | null) => {
      const beats = prologue(story, scene)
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
    const play = async (first: Chapter, from: string | null = null) => {
      for (const chapter of CHAPTERS.slice(CHAPTERS.indexOf(first))) {
        if (chapter === "prologue") await runPrologue(from)
        else {
          story.save(chapter)
          await RUN[chapter](ctx)
        }
      }
    }
    const from = params.get("from")
    if (isChapter(from) && from !== "prologue") {
      story.restore({
        book: seedBefore(from),
        flags: {},
        name: params.get("name") ?? "Saga",
      })
      await play(from)
      return
    }
    const saved = from ? null : Story.saved()
    if (saved && saved.chapter !== "prologue") {
      const choice = await story.startMenu(NAMES[saved.chapter])
      if (choice === "continue") {
        story.restore(saved)
        await play(saved.chapter)
        return
      }
      Story.forget()
    }
    await play("prologue", from)
  }
  Object.assign(window, { ladles: { game, scene, story } })
}
