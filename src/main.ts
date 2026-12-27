import Phaser from "phaser"
import { fetchPictures } from "./art.ts"
import { keepAwake } from "./awake.ts"
import { CHAPTERS, chapterName, GAME_TITLE, type Chapter } from "./chapters.ts"
import { language, t, untranslated } from "./language.ts"
import { WIDTH } from "./layout.ts"
import { tellNight } from "./night.ts"
import { seedBefore } from "./notebook.ts"
import type { OnStep } from "./moves.ts"
import { knownFlags } from "./paths.ts"
import { pixelsFor } from "./pixels.ts"
import { recap } from "./recap.ts"
import * as saves from "./saves.ts"
import { LadlesScene } from "./scene.ts"
import { startSound } from "./sound.ts"
import { backdrop } from "./stage.ts"
import { startBase } from "./start.ts"
import { MARKUP, Story } from "./story.ts"
import type { Run } from "./tape.ts"

/**
 * The canvas for a view. It covers all of it, so it can be a little larger. The
 * view is wider than the page's column where there is room at its sides, and
 * shows more of the pontoon there.
 */
const canvasFor = (box: DOMRect, column: number) => {
  const density = window.devicePixelRatio || 1
  const { dots, zoom } = pixelsFor(column || box.width, box.height, density)
  const scale = density / dots
  const across = (size: number) => Math.max(1, Math.ceil(size * scale - 0.01))
  return {
    height: across(box.height),
    /** How many pixels of the canvas there are to one of the page. */
    scale,
    width: Math.min(WIDTH * zoom, across(box.width)),
    zoom,
  }
}

const isChapter = (value: string | null): value is Chapter =>
  CHAPTERS.includes(value as Chapter)

/** Past the name, so there is something to come back to. */
const begun = ({ chapter, from, moves }: Run) =>
  chapter !== "prologue" || !!from || /(^| )n/.test(moves ?? "")

/** Fetches everything else too, so not until the start screen is up. */
const keepForOffline = () => {
  if (import.meta.env.PROD && "serviceWorker" in navigator)
    void navigator.serviceWorker.register("/sw.js").catch(() => {})
}

const params = new URLSearchParams(location.search)
const app = document.getElementById("app")

startSound()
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
  const size = canvasFor(view.getBoundingClientRect(), root.clientWidth)
  const game = new Phaser.Game({
    audio: { noAudio: true },
    backgroundColor: "#0d1222",
    banner: false,
    disableContextMenu: true,
    height: size.height,
    // As the page has asked for them already, see `scripts/preload.ts`.
    loader: { imageLoadType: "HTMLImageElement" },
    parent: "ladles-game",
    pixelArt: true,
    // It is sized by hand below, to whole pixels of the screen.
    scale: { mode: Phaser.Scale.NONE },
    scene: [scene],
    type: Phaser.AUTO,
    width: size.width,
  })
  /** Puts the sauna where the start screen has left room for it. */
  const fitStart = (box: DOMRect, unit: number) => {
    const start = story.startScreen
    if (!start) return false
    const title = start.title.getBoundingClientRect()
    const dock = start.dock.getBoundingClientRect()
    // Beside the sauna rather than above and below it, on a phone on its side.
    const beside = title.left > box.left + box.width * 0.4
    const free = beside
      ? { bottom: box.bottom, right: title.left, top: box.top }
      : { bottom: dock.top, right: box.right, top: title.bottom }
    scene.view.setInsets(0, 0, 0)
    scene.setBase(
      startBase({
        bottom: (free.bottom - box.top) * unit,
        height: box.height * unit,
        right: (free.right - box.left) * unit,
        top: (free.top - box.top) * unit,
        width: box.width * unit,
      }),
    )
    scene.snapCamera()
    return true
  }
  const fit = () => {
    const box = view.getBoundingClientRect()
    if (!box.width || !box.height) return
    const { height, scale, width, zoom } = canvasFor(box, root.clientWidth)
    if (height !== game.scale.height || width !== game.scale.width)
      game.scale.resize(width, height)
    scene.view.setDetail(zoom)
    root.style.setProperty("--pontoon", `${(WIDTH * zoom) / scale}px`)
    // Between two pixels of the screen it would be blurred, or uneven.
    const density = window.devicePixelRatio || 1
    const snap = (at: number) => Math.ceil(at * density - 0.01) / density - at
    Object.assign(game.canvas.style, {
      height: `${height / scale}px`,
      left: `${snap(box.left)}px`,
      position: "absolute",
      top: `${snap(box.top)}px`,
      width: `${width / scale}px`,
    })
    // Where the task has its place, even if it is shown further up.
    const above = task.offsetParent?.getBoundingClientRect().top ?? box.top
    const top = above + task.offsetTop + task.offsetHeight - box.top
    const edge = panel.getBoundingClientRect()
    const bottom =
      box.bottom -
      Math.min(
        edge.top,
        edge.bottom - parseFloat(getComputedStyle(panel).minHeight),
      )
    root.style.setProperty("--safe-top", `${Math.round(top)}px`)
    root.style.setProperty("--safe-bottom", `${Math.round(bottom)}px`)
    // From the page to the units of the scene.
    const unit = scale / zoom
    if (fitStart(box, unit)) return
    scene.view.setInsets(top * unit, bottom * unit, box.height * unit)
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
    placeFrame()
  })
  story.onStart = fit
  // A keyboard on a phone covers the bottom of the page without making it
  // any shorter, so what is being written in has to be told to move up.
  const visible = window.visualViewport
  const keyboard = () => {
    // Zooming in shows less of the page too, but covers none of it.
    const covered = visible
      ? window.innerHeight - visible.height * visible.scale
      : 0
    root.style.setProperty("--keyboard", `${covered > 120 ? covered : 0}px`)
  }
  visible?.addEventListener("resize", keyboard)
  keepAwake()
  watch.observe(view)
  watch.observe(task)
  // The heat comes and goes above the task, and moves it.
  watch.observe(root.querySelector(".ladles-top") as HTMLElement)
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
    story.pictures = fetchPictures()
    keepForOffline()
    const ctx = { scene, story }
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
      await tellNight(ctx, from)
      return
    }
    const resumed = saves.resumes()
    const saved = from ? null : saves.saved()
    if (saved && begun(saved)) {
      backdrop(ctx)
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
        await tellNight(ctx, saved.chapter, { from: saved.from ?? null })
        return
      }
      saves.forget()
      story.journal.clear()
    }
    saves.forget()
    const name = params.get("name") ?? "Saga"
    await tellNight(ctx, "prologue", { from, name })
  }
  Object.assign(window, { ladles: { game, scene, story, untranslated } })
}
