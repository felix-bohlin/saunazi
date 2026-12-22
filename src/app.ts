import Phaser from "phaser"
import { toast } from "opui-css/elements/toaster.js"
import { nightById, NIGHTS, type AnticKind } from "../shared/nights.ts"
import { BootScene } from "./game/boot-scene.ts"
import { KEYS, urgentNazi } from "./game/input.ts"
import { formatLog, parseLog } from "./game/log.ts"
import { NightScene } from "./game/night-scene.ts"
import { Session } from "./game/session.ts"
import {
  LANGUAGES,
  language,
  onLanguageChange,
  setLanguage,
  t,
  type Language,
  type MessageKey,
} from "./i18n/index.ts"
import { GOOD_BOT } from "./sim/bot.ts"
import { HEIGHT, WIDTH } from "./sim/layout.ts"
import { starsFor } from "./sim/night.ts"
import type { SimEvent } from "./sim/types.ts"
import {
  loadLog,
  loadProgress,
  nextNight,
  recordNight,
  storeLog,
  type Progress,
} from "./save.ts"
import { Bubbles } from "./ui/bubbles.ts"
import { copyText } from "./ui/clipboard.ts"
import { $, html } from "./ui/dom.ts"
import { Hud } from "./ui/hud.ts"

type Mode = "attract" | "paused" | "playing" | "results"

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  sv: "Svenska",
}
const ATTRACT_NIGHT = 6

const TIP_TRIGGERS: Record<string, AnticKind | "arrival" | "boss" | "windup"> =
  {
    "tip.achtung": "achtung",
    "tip.boss": "boss",
    "tip.bratwurst": "bratwurst",
    "tip.cannonball": "cannonball",
    "tip.gramophone": "gramophone",
    "tip.intervene": "windup",
    "tip.nazi": "arrival",
    "tip.ordnung": "ordnung",
    "tip.pushups": "pushups",
  }

const pendingTipsOf = (night: number) =>
  (nightById(night)?.tips ?? []).filter((tip) => tip in TIP_TRIGGERS)

const tipFires = (tip: string, event: SimEvent) => {
  const trigger = TIP_TRIGGERS[tip]
  if (event.type === "arrival")
    return (
      trigger === "arrival" || (trigger === "boss" && event.via === "zeppelin")
    )
  if (event.type === "windup")
    return trigger === "windup" || trigger === event.antic
  return false
}

export type AppOptions = {
  auto: boolean
  night: number | null
  seed: number | null
  speed: number
}

export class App {
  private readonly bubbles = new Bubbles()
  private readonly game: Phaser.Game
  private readonly hud: Hud
  private readonly pauseDialog: HTMLDialogElement
  private readonly resultsDialog: HTMLDialogElement
  private readonly stage: HTMLElement
  private readonly title: HTMLElement
  private readonly banner: HTMLElement
  private endedAt: number | null = null
  private lastFrame = performance.now()
  private lastError = ""
  private log = loadLog()
  /** The last log of a night the player played, never of the title demo. */
  private saved = this.log
  private mode: Mode = "attract"
  private readonly options: AppOptions
  private progress: Progress = loadProgress()
  private pendingTips: string[] = []
  private resumable: { session: Session; tips: string[] } | null = null
  private savedChecks = 0
  private session: Session | null = null

  constructor(root: HTMLElement, options: AppOptions) {
    this.options = options
    this.stage = html('<main class="stage"><div id="game"></div></main>')
    this.hud = new Hud(() => this.pause())
    this.title = this.buildTitle()
    this.banner = html('<div class="banner layer" aria-live="polite"></div>')
    this.pauseDialog = this.buildPause()
    this.resultsDialog = this.buildResults()
    this.stage.append(
      this.bubbles.root,
      this.bubbles.popups,
      this.hud.root,
      this.banner,
      this.title,
    )
    root.append(
      this.stage,
      this.pauseDialog,
      this.resultsDialog,
      html(`<opui-toaster id="tips" class="ui-toaster ui-align-center" role="region" aria-label="Tips" duration="5000" limit="1">
        <ol popover="manual"></ol>
        <div class="ui-sr-only" role="status"></div>
        <div class="ui-sr-only" role="alert"></div>
      </opui-toaster>`),
      html('<div class="rotate" data-label="app.rotate"></div>'),
    )

    this.game = new Phaser.Game({
      backgroundColor: "#0d1222",
      banner: false,
      disableContextMenu: true,
      height: HEIGHT,
      input: { activePointers: 1 },
      parent: $(this.stage, "#game"),
      pixelArt: true,
      scale: { autoCenter: Phaser.Scale.CENTER_BOTH, mode: Phaser.Scale.FIT },
      scene: [BootScene, NightScene],
      type: Phaser.AUTO,
      width: WIDTH,
    })
    this.game.events.once("assets-ready", () => {
      if (options.night !== null)
        this.start(options.night, options.seed ?? undefined)
      else this.showTitle()
    })

    onLanguageChange(() => this.translate())
    this.translate()
    this.bindKeys()
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.pause()
    })
    window.addEventListener("blur", () => this.pause())
    window.addEventListener("error", (event) =>
      this.logError(event.error ?? event.message),
    )
    window.addEventListener("unhandledrejection", (event) =>
      this.logError(event.reason),
    )
    for (const button of root.querySelectorAll<HTMLElement>("[data-copy-log]"))
      button.addEventListener("click", () => void this.copyLog(button))
  }

  private buildTitle() {
    const element = html(`
      <section class="screen layer" hidden data-title>
        <h1 data-label="app.title"></h1>
        <p data-label="app.subtitle"></p>
        <div class="actions">
          <button class="ui-button ui-filled ui-primary ui-large" type="button" data-continue hidden></button>
          <button class="ui-button ui-large" type="button" data-play></button>
        </div>
        <div class="actions" role="group" data-language></div>
        <button class="ui-button ui-small ui-outlined" type="button" data-copy-log data-label="menu.copyLog"></button>
      </section>`)
    $(element, "[data-continue]").addEventListener("click", () =>
      this.continueNight(),
    )
    $(element, "[data-play]").addEventListener("click", () =>
      this.start(nextNight(this.progress)),
    )
    const group = $(element, "[data-language]")
    for (const code of LANGUAGES) {
      const button = html(
        `<button class="ui-button ui-small ui-outlined" type="button" lang="${code}">${LANGUAGE_NAMES[code]}</button>`,
      )
      button.addEventListener("click", () => setLanguage(code))
      button.dataset["code"] = code
      group.append(button)
    }
    return element
  }

  private buildPause() {
    const dialog = html(`
      <dialog class="ui-dialog ui-elevated" aria-labelledby="pause-title" closedby="closerequest">
        <div class="ui-header"><h2 id="pause-title" data-label="menu.paused"></h2></div>
        <div class="ui-content">
          <div class="actions" role="group" data-language></div>
          <button class="ui-button ui-small ui-outlined" type="button" data-copy-log data-label="menu.copyLog"></button>
        </div>
        <div class="ui-footer">
          <div class="ui-actions">
            <button class="ui-button ui-outlined" type="button" data-quit data-label="menu.quit"></button>
            <button class="ui-button ui-filled ui-primary" type="button" data-resume data-label="menu.resume"></button>
          </div>
        </div>
      </dialog>`) as HTMLDialogElement
    $(dialog, "[data-resume]").addEventListener("click", () => dialog.close())
    $(dialog, "[data-quit]").addEventListener("click", () => {
      dialog.close()
      this.showTitle()
    })
    dialog.addEventListener("close", () => {
      if (this.mode === "paused") this.resume()
    })
    const group = $(dialog, "[data-language]")
    group.setAttribute("aria-label", "Language")
    for (const code of LANGUAGES) {
      const button = html(
        `<button class="ui-button ui-small ui-outlined" type="button" lang="${code}">${LANGUAGE_NAMES[code]}</button>`,
      )
      button.dataset["code"] = code
      button.addEventListener("click", () => setLanguage(code))
      group.append(button)
    }
    return dialog
  }

  private buildResults() {
    const dialog = html(`
      <dialog class="ui-dialog ui-elevated" aria-labelledby="results-title" closedby="none">
        <div class="ui-header">
          <h2 id="results-title"></h2>
          <p data-reason></p>
        </div>
        <div class="ui-content">
          <meter class="ui-rating ui-large" min="0" max="3" value="0" style="--_max: 3" data-stars></meter>
          <div class="results-stats" data-stats></div>
          <button class="ui-button ui-small ui-outlined" type="button" data-copy-log data-label="menu.copyLog"></button>
        </div>
        <div class="ui-footer">
          <div class="ui-actions">
            <button class="ui-button ui-outlined" type="button" data-menu data-label="menu.quit"></button>
            <button class="ui-button ui-outlined" type="button" data-retry data-label="menu.retry"></button>
            <button class="ui-button ui-filled ui-primary" type="button" data-next data-label="menu.next"></button>
          </div>
        </div>
      </dialog>`) as HTMLDialogElement
    $(dialog, "[data-retry]").addEventListener("click", () => {
      dialog.close()
      if (this.session) this.start(this.session.night.id)
    })
    $(dialog, "[data-next]").addEventListener("click", () => {
      dialog.close()
      this.start(nextNight(this.progress))
    })
    $(dialog, "[data-menu]").addEventListener("click", () => {
      dialog.close()
      this.showTitle()
    })
    return dialog
  }

  private saveLog() {
    const session = this.session
    if (!session) return
    const device = `${navigator.userAgent}, ${innerWidth}x${innerHeight}@${devicePixelRatio}, ${language()}`
    this.log = formatLog(session, BUILD_ID, device)
    if (this.mode === "attract") return
    this.saved = this.log
    storeLog(this.log)
  }

  private logError(error: unknown) {
    const text =
      error instanceof Error
        ? `${error.message}\n${error.stack ?? ""}`
        : String(error)
    // A broken frame can throw the same error sixty times a second.
    if (text === this.lastError) return
    this.lastError = text
    this.session?.note(`error ${text}`)
    this.saveLog()
  }

  private async copyLog(button: HTMLElement) {
    if (this.mode !== "attract") this.saveLog()
    if (!this.log) return
    const copied = await copyText(this.log, button)
    button.textContent = t(copied ? "menu.copied" : "menu.copyFailed")
    window.setTimeout(() => {
      button.textContent = t("menu.copyLog")
    }, 2000)
  }

  private restoreNight() {
    if (!this.saved) return null
    try {
      const log = parseLog(this.saved)
      let tips = pendingTipsOf(log.night)
      const session = Session.restore(log, (events) => {
        for (const event of events)
          tips = tips.filter((tip) => !tipFires(tip, event))
      })
      return session && { session, tips }
    } catch {
      return null
    }
  }

  private continueNight() {
    if (!this.resumable) return
    const { session, tips } = this.resumable
    this.play(session, tips)
    this.pause()
  }

  private translate() {
    for (const root of [
      this.title,
      this.pauseDialog,
      this.resultsDialog,
      document.body,
    ])
      for (const element of root.querySelectorAll<HTMLElement>("[data-label]"))
        element.textContent = t(element.dataset["label"] as MessageKey)
    $(this.title, "[data-play]").textContent = t("menu.play", {
      night: nextNight(this.progress),
    })
    if (this.resumable)
      $(this.title, "[data-continue]").textContent = t("menu.continue", {
        night: this.resumable.session.night.id,
      })
    for (const button of document.querySelectorAll<HTMLElement>("[data-code]"))
      button.setAttribute(
        "aria-pressed",
        String(button.dataset["code"] === language()),
      )
    for (const group of document.querySelectorAll("[data-language]"))
      group.setAttribute("aria-label", t("menu.language"))
    this.hud.translate()
    document.title = `${t("app.title")} · ${t("app.subtitle")}`
    if (this.mode === "results") this.fillResults()
  }

  private runScene(session: Session) {
    this.session = session
    this.endedAt = null
    this.bubbles.clear()
    this.game.scene.stop("night")
    this.game.scene.start("night", {
      hooks: {
        onEvents: (events: SimEvent[]) => this.onEvents(events),
        onFrame: (scene: NightScene) => this.onFrame(scene),
      },
      session,
    })
  }

  showTitle() {
    this.hud.show(false)
    this.title.hidden = false
    this.resumable = this.restoreNight()
    $(this.title, "[data-continue]").hidden = !this.resumable
    const play = $(this.title, "[data-play]")
    play.classList.toggle("ui-filled", !this.resumable)
    play.classList.toggle("ui-primary", !this.resumable)
    play.classList.toggle("ui-outlined", !!this.resumable)
    $(this.title, "[data-copy-log]").hidden = this.log === null
    this.translate()
    const session = new Session(ATTRACT_NIGHT, Math.floor(Math.random() * 1e9))
    session.autopilot = GOOD_BOT
    this.runScene(session)
    this.mode = "attract"
  }

  private play(session: Session, tips: string[]) {
    this.title.hidden = true
    this.banner.replaceChildren()
    session.speed = this.options.speed
    this.lastError = ""
    this.pendingTips = tips
    this.resumable = null
    this.runScene(session)
    this.mode = "playing"
    this.hud.show(true)
  }

  start(night: number, seed = Math.floor(Math.random() * 2 ** 31)) {
    const def = nightById(night) ?? NIGHTS[0]
    if (!def) return
    const session = new Session(def.id, seed)
    if (this.options.auto) session.autopilot = GOOD_BOT
    this.play(session, pendingTipsOf(def.id))
    this.showBanner(def.id)
    def.tips
      .filter((tip) => !(tip in TIP_TRIGGERS))
      .forEach((tip, index) =>
        window.setTimeout(
          () => {
            if (this.session === session) this.tip(tip)
          },
          2200 + index * 5200,
        ),
      )
  }

  private tip(tip: string) {
    if (this.mode !== "playing") return
    toast(t(tip as MessageKey), { severity: "info", toaster: "tips" })
  }

  private triggerTips(event: SimEvent) {
    if (this.pendingTips.length === 0) return
    const ready = this.pendingTips.filter((tip) => tipFires(tip, event))
    if (ready.length === 0) return
    this.pendingTips = this.pendingTips.filter((tip) => !ready.includes(tip))
    ready.forEach((tip, index) =>
      window.setTimeout(() => this.tip(tip), index * 4000),
    )
  }

  private showBanner(night: number) {
    const def = nightById(night)
    if (!def) return
    const card = html("<div><span></span><strong></strong><span></span></div>")
    const [label, name, season] = card.children
    if (label) label.textContent = t("night.label", { night })
    if (name) name.textContent = t(`night.name.${night}` as MessageKey)
    if (season)
      season.textContent = ` · ${t(`season.${def.season}` as MessageKey)}`
    this.banner.replaceChildren(card)
  }

  pause() {
    if (this.mode !== "playing" || !this.session) return
    this.mode = "paused"
    this.session.paused = true
    this.session.note(document.hidden ? "pause (page hidden)" : "pause")
    this.saveLog()
    if (!this.pauseDialog.open) this.pauseDialog.showModal()
  }

  private resume() {
    if (!this.session) return
    this.mode = "playing"
    this.session.paused = false
    this.session.note("resume")
  }

  private onEvents(events: SimEvent[]) {
    if (this.mode === "attract") return
    for (const event of events) {
      this.triggerTips(event)
      if (event.type === "speech") this.bubbles.say(event)
      if (event.type === "score")
        this.bubbles.popup(Math.round(event.amount), event.x, 118)
    }
  }

  private onFrame(scene: NightScene) {
    const now = performance.now()
    const seconds = (now - this.lastFrame) / 1000
    this.lastFrame = now
    const session = this.session
    if (!session) return
    this.bubbles.frame(scene, seconds)
    if (this.mode === "attract") {
      if (session.state.ended) this.showTitle()
      return
    }
    this.hud.update(session.state)
    if (session.checks.length !== this.savedChecks) {
      this.savedChecks = session.checks.length
      if (this.savedChecks > 0) this.saveLog()
    }
    if (session.state.ended && this.mode === "playing") {
      this.endedAt ??= now
      if (now - this.endedAt > 1400) this.finish()
    }
  }

  private finish() {
    const session = this.session
    if (!session) return
    this.mode = "results"
    this.saveLog()
    const score = Math.round(session.state.score)
    const stars = starsFor(session.night, score)
    if (!session.autopilot)
      this.progress = recordNight(
        this.progress,
        session.night.id,
        score,
        stars,
      ).progress
    this.fillResults()
    this.resultsDialog.showModal()
    const next = $<HTMLButtonElement>(this.resultsDialog, "[data-next]")
    ;(next.hidden ? $(this.resultsDialog, "[data-retry]") : next).focus()
  }

  private fillResults() {
    const session = this.session
    if (!session) return
    const s = session.state
    const score = Math.round(s.score)
    const stars = starsFor(session.night, score)
    $(this.resultsDialog, "#results-title").textContent = t("results.title", {
      night: session.night.id,
    })
    $(this.resultsDialog, "[data-reason]").textContent = t(
      s.ended === "vibe" ? "end.vibe" : "end.time",
    )
    const meter = $<HTMLMeterElement>(this.resultsDialog, "[data-stars]")
    meter.value = stars
    meter.setAttribute("aria-label", t("results.stars", { stars }))
    const stats: [MessageKey, number][] = [
      ["results.score", score],
      ["results.guestsHappy", s.stats.guestsHappy],
      ["results.requestsMet", s.stats.requestsMet],
      ["results.anticsStopped", s.stats.anticsStopped],
      ["results.steamedOut", s.stats.steamedOut],
    ]
    $(this.resultsDialog, "[data-stats]").replaceChildren(
      ...stats
        .filter(
          ([key, value]) =>
            key === "results.score" ||
            key === "results.guestsHappy" ||
            value > 0 ||
            session.night.waves.length > 0,
        )
        .map(([key, value]) => {
          const stat = html(
            '<dl class="ui-stat ui-small"><dt class="ui-label"></dt><dd class="ui-value"></dd></dl>',
          )
          $(stat, "dt").textContent = t(key)
          $(stat, "dd").textContent = String(value)
          return stat
        }),
    )
    const next = $<HTMLButtonElement>(this.resultsDialog, "[data-next]")
    next.hidden =
      stars < 1 || session.night.id === 0 || session.night.id >= NIGHTS.length
  }

  private bindKeys() {
    window.addEventListener("keydown", (event) => {
      if (event.repeat) return
      if (event.code === "Escape" || event.code === "KeyP") {
        if (this.mode === "playing") {
          event.preventDefault()
          this.pause()
        }
        return
      }
      if (this.mode !== "playing" || !this.session) return
      const type = KEYS[event.code]
      if (
        type === "stove" ||
        type === "bucket" ||
        type === "woodpile" ||
        type === "plunge" ||
        type === "bench"
      ) {
        this.session.note(`key ${event.code}`)
        this.session.queue({ type })
        event.preventDefault()
      } else if (event.code === "Space") {
        const nazi = urgentNazi(this.session.state)
        this.session.note(`key Space ${nazi ? "intervene" : "nothing"}`)
        if (nazi) this.session.queue({ naziId: nazi.id, type: "intervene" })
        event.preventDefault()
      }
    })
  }
}
