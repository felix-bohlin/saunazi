import "@fontsource/literata/400.css"
import "@fontsource/literata/400-italic.css"
import "@fontsource/literata/700.css"
import "@fontsource/courier-prime/400.css"
import "@fontsource/courier-prime/400-italic.css"
import "opui-css/css/imports.css"
import "./theme.css"
import "./ladles.css"
import Phaser from "phaser"
import { keepAwake } from "./awake.ts"
import { CHAPTERS, chapterName, GAME_TITLE, type Chapter } from "./chapters.ts"
import { dawn, epilogue } from "./dawn.ts"
import { ch1, ch2, ch3 } from "./hours.ts"
import { language, t, untranslated } from "./language.ts"
import { ch4, ch5, ch6 } from "./late.ts"
import { seedBefore } from "./notebook.ts"
import type { OnStep } from "./moves.ts"
import { knownFlags, type Crossroad } from "./paths.ts"
import { DARK, prologue } from "./prologue.ts"
import { recap } from "./recap.ts"
import * as saves from "./saves.ts"
import { LadlesScene, VIEW_WIDTH, WIDEST } from "./scene.ts"
import { backdrop, stage, type Ctx } from "./stage.ts"
import { MARKUP, NOBODY, Story } from "./story.ts"
import type { Run } from "./tape.ts"

const RUN: Record<
  Exclude<Chapter, "prologue">,
  (ctx: Ctx) => Promise<Crossroad | void>
> = {
  ch1,
  ch2,
  ch3,
  ch4,
  ch5,
  ch6,
  dawn,
  epilogue,
}

/**
 * The size of the canvas. The view is wider than the page's column where there
 * is room at its sides, and shows more of the pontoon there.
 */
const sizeOf = (box: DOMRect, column: number) => {
  const scale = VIEW_WIDTH / (column || 1)
  return {
    height: Math.max(120, Math.round(box.height * scale)),
    width: Math.min(WIDEST, Math.round(box.width * scale)) || VIEW_WIDTH,
  }
}

const isChapter = (value: string | null): value is Chapter =>
  CHAPTERS.includes(value as Chapter)

/** Past the name, so there is something to come back to. */
const begun = ({ chapter, from, moves }: Run) =>
  chapter !== "prologue" || !!from || /(^| )n/.test(moves ?? "")

const params = new URLSearchParams(location.search)
const app = document.getElementById("app")

document.documentElement.lang = language
document.title = t(GAME_TITLE)
if (language === "en") {
  document
    .querySelector('link[rel="manifest"]')
    ?.setAttribute("href", "/app.en.webmanifest")
  document
    .querySelector('meta[name="apple-mobile-web-app-title"]')
    ?.setAttribute("content", "Death")
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute(
      "content",
      "A murder at Hornstull Baths & Sauna, one night in November 1943.",
    )
}

if (app) {
  app.innerHTML = MARKUP
  const root = app.firstElementChild as HTMLElement
  const view = root.querySelector("[data-view]") as HTMLElement
  const scene = new LadlesScene()
  const story = new Story(root, scene)
  story.auto = params.has("auto")
  story.speed = Number(params.get("speed") ?? 1) || 1
  const panel = root.querySelector("[data-panel]") as HTMLElement
  const task = root.querySelector("[data-task]") as HTMLElement
  const size = sizeOf(view.getBoundingClientRect(), root.clientWidth)
  const game = new Phaser.Game({
    audio: { noAudio: true },
    backgroundColor: "#0d1222",
    banner: false,
    disableContextMenu: true,
    height: size.height,
    parent: "ladles-game",
    pixelArt: true,
    scale: { autoCenter: Phaser.Scale.CENTER_BOTH, mode: Phaser.Scale.FIT },
    scene: [scene],
    type: Phaser.AUTO,
    width: size.width,
  })
  const fit = () => {
    const box = view.getBoundingClientRect()
    if (!box.width || !box.height) return
    const { height, width } = sizeOf(box, root.clientWidth)
    if (height !== game.scale.height || width !== game.scale.width)
      game.scale.setGameSize(width, height)
    const top = task.getBoundingClientRect().bottom - box.top
    const edge = panel.getBoundingClientRect()
    const bottom =
      box.bottom -
      Math.min(
        edge.top,
        edge.bottom - parseFloat(getComputedStyle(panel).minHeight),
      )
    root.style.setProperty("--safe-top", `${Math.round(top)}px`)
    root.style.setProperty("--safe-bottom", `${Math.round(bottom)}px`)
    const scale = height / box.height
    scene.setInsets(top * scale, bottom * scale)
  }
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
  const watch = new ResizeObserver(() => {
    fit()
    game.scale.refresh()
    placeFrame()
  })
  // A keyboard on a phone covers the bottom of the page without making it
  // any shorter, so what is being written in has to be told to move up.
  const visible = window.visualViewport
  const keyboard = () => {
    const covered = visible ? window.innerHeight - visible.height : 0
    root.style.setProperty("--keyboard", `${covered > 120 ? covered : 0}px`)
  }
  visible?.addEventListener("resize", keyboard)
  keepAwake()
  watch.observe(view)
  watch.observe(task)
  watch.observe(panel)
  game.events.on("poststep", (_: number, delta: number) =>
    story.everyFrame(delta / 1000),
  )
  scene.ready = async () => {
    story.attach(game.textures)
    fit()
    placeFrame()
    scene.snapCamera()
    // The first screen is about to come up, so what stood in for it can go.
    const splash = document.getElementById("splash")
    splash?.classList.add("is-gone")
    setTimeout(() => splash?.remove(), 500)
    const ctx = { scene, story }
    const runPrologue = async (from: string | null) => {
      const beats = prologue(ctx)
      const start = Math.max(
        0,
        beats.findIndex((beat) => beat.at === from),
      )
      if (start > 0) {
        if (!story.name || story.name === NOBODY)
          story.name = params.get("name") ?? "Saga"
        story.mode("play")
      }
      story.save("prologue", (start > 0 && from) || undefined)
      for (const beat of beats.slice(start)) await beat.run()
    }
    const play = async (
      first: Chapter,
      from: string | null = null,
    ): Promise<void> => {
      let back: Crossroad | null = null
      for (const chapter of CHAPTERS.slice(CHAPTERS.indexOf(first))) {
        if (chapter === "prologue") await runPrologue(from)
        else {
          story.save(chapter)
          back = (await RUN[chapter](ctx)) ?? null
        }
      }
      if (!back) return
      stage(ctx, { inside: true })
      if (back === "dark") await play("prologue", DARK)
      else await play(back)
    }
    // The replay tool puts a chapter from a pasted log where the save goes.
    const replay = (window as { ladlesStep?: OnStep }).ladlesStep
    const from = replay ? null : params.get("from")
    if (isChapter(from) && from !== "prologue") {
      saves.forget()
      story.restore({
        book: seedBefore(from),
        flags: Object.fromEntries(
          (params.get("flags") ?? "")
            .split(",")
            .filter(Boolean)
            .map((flag) => flag.split("="))
            .map(([flag, value]) => [flag, Number(value ?? 1)]),
        ),
        name: params.get("name") ?? "Saga",
      })
      await play(from)
      return
    }
    const resumed = saves.resumes()
    const saved = from ? null : saves.saved()
    if (saved && begun(saved)) {
      backdrop(ctx, 16)
      if (replay) story.moves.onStep = replay
      if (
        replay ||
        resumed ||
        (await story.startMenu(
          chapterName(saved.chapter),
          recap(saved.chapter, knownFlags(saved.flags)),
        )) === "continue"
      ) {
        story.restore(saved)
        await play(saved.chapter, saved.from ?? null)
        return
      }
      saves.forget()
      story.journal.clear()
    }
    saves.forget()
    await play("prologue", from)
  }
  Object.assign(window, { ladles: { game, scene, story, untranslated } })
}

if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js").catch(() => {})
