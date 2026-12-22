import Phaser from "phaser"
import { toast } from "opui-css/elements/toaster.js"
import type { Account, Placement } from "../shared/api.ts"
import {
  ENDLESS,
  nightById,
  NIGHTS,
  type AnticKind,
  type NightDef,
} from "../shared/nights.ts"
import { boardFor, modeFor } from "../shared/score.ts"
import { AudioSystem } from "./audio/audio.ts"
import type { AudioSettings } from "./audio/settings.ts"
import { BootScene } from "./game/boot-scene.ts"
import { PORTRAIT_HEIGHT, viewWidth } from "./game/camera.ts"
import { ALLY_KEYS, KEYS, urgentNazi } from "./game/input.ts"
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
import { formatClock } from "./sim/daylight.ts"
import { starsFor } from "./sim/night.ts"
import type {
  Command,
  NightState,
  SimEvent,
  TraditionPhase,
} from "./sim/types.ts"
import { notable, type Notable } from "./sim/weather.ts"
import * as api from "./net/api.ts"
import {
  isUnlocked,
  loadLog,
  loadProgress,
  loadRunId,
  nextNight,
  recordNight,
  storeLog,
  type Progress,
} from "./save.ts"
import { Bubbles } from "./ui/bubbles.ts"
import { AuthDialog } from "./ui/auth.ts"
import { copyText } from "./ui/clipboard.ts"
import { Dock } from "./ui/dock.ts"
import { $, html } from "./ui/dom.ts"
import { Edges } from "./ui/edges.ts"
import { formatTime, Hud } from "./ui/hud.ts"
import { LeaderboardScreen } from "./ui/leaderboard.ts"
import { allyPortrait } from "./ui/portraits.ts"

type Mode = "attract" | "paused" | "playing" | "results"

type Layout = "landscape" | "portrait"

type Post =
  | { kind: "anonymous" }
  | { kind: "error"; message: MessageKey; retry: boolean }
  | { kind: "offline" }
  | { kind: "placed"; placement: Placement }
  | { kind: "posting" }

type Run = { id: string | null; post: Post | null; session: Session }

const postError = (failure: api.Failure): Post => {
  if (failure.error === "expired")
    return { kind: "error", message: "post.expired", retry: false }
  if (
    failure.error === "busy" ||
    failure.error === "network" ||
    failure.error === "server"
  )
    return { kind: "error", message: "post.failed", retry: true }
  return { kind: "error", message: "post.rejected", retry: false }
}

const LOCK_ICON =
  '<svg aria-hidden="true" viewBox="0 0 8 8" width="16" height="16" shape-rendering="crispEdges"><path fill="currentColor" d="M2 1h4v1H2zM1 2h1v2H1zM6 2h1v2H6zM1 4h6v4H1z"/></svg>'

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  sv: "Svenska",
}
const ATTRACT_NIGHT = 6

const TIP_TRIGGERS: Record<
  string,
  AnticKind | "arrival" | "boss" | "windup" | `tradition.${TraditionPhase}`
> = {
  "tip.achtung": "achtung",
  "tip.boss": "boss",
  "tip.bratwurst": "bratwurst",
  "tip.cannonball": "cannonball",
  "tip.gramophone": "gramophone",
  "tip.intervene": "windup",
  "tip.lucia": "tradition.coming",
  "tip.nazi": "arrival",
  "tip.ordnung": "ordnung",
  "tip.pushups": "pushups",
  "tip.tomte": "tradition.arrive",
  "tip.valborg": "tradition.light",
}

const openingHours = (def: NightDef) =>
  Number.isFinite(def.duration)
    ? `${formatClock(def.hours[0])}–${formatClock(def.hours[1])}`
    : `${formatClock(def.hours[0])} →`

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
  if (event.type === "tradition") return trigger === `tradition.${event.phase}`
  return false
}

export type AppOptions = {
  auto: boolean
  night: number | null
  seed: number | null
  speed: number
}

export class App {
  readonly audio = new AudioSystem()
  private account: Account | null = null
  private readonly auth = new AuthDialog()
  private readonly board: LeaderboardScreen
  private run: Run | null = null
  private starting = 0
  private launching = false
  private readonly bubbles = new Bubbles()
  private readonly dock: Dock
  private readonly edges: Edges
  private layout: Layout = "landscape"
  private readonly view: HTMLElement
  private readonly frame: HTMLElement
  private readonly game: Phaser.Game
  private readonly hud: Hud
  private readonly pauseDialog: HTMLDialogElement
  private readonly resultsDialog: HTMLDialogElement
  private readonly stage: HTMLElement
  private readonly title: HTMLElement
  private readonly nights: HTMLElement
  private readonly banner: HTMLElement
  private endedAt: number | null = null
  private newBest = false
  private lastFrame = performance.now()
  private lastError = ""
  private log = loadLog()
  /** The last log of a night the player played, never of the title demo. */
  private saved = this.log
  /** Kept out of the log, because whoever has it can claim the score. */
  private savedRun = loadRunId()
  private mode: Mode = "attract"
  private readonly options: AppOptions
  private progress: Progress = loadProgress()
  private pendingTips: string[] = []
  private resumable: { session: Session; tips: string[] } | null = null
  private savedChecks = 0
  private weatherTips = new Set<Notable>()
  private session: Session | null = null

  constructor(root: HTMLElement, options: AppOptions) {
    this.options = options
    this.stage = html(
      '<main class="stage"><div class="view"><div id="game"></div><div class="frame"></div></div></main>',
    )
    this.view = $(this.stage, ".view")
    this.frame = $(this.stage, ".frame")
    this.setLayout(root)
    this.hud = new Hud({
      onAlly: (ally) => this.press({ ally, type: "ally" }),
      onPause: () => this.pause(),
      portrait: (kind) => allyPortrait(this.game.textures, kind),
    })
    this.title = this.buildTitle()
    this.nights = this.buildNights()
    this.dock = new Dock({
      onCommand: (command) => this.press(command),
      textures: () => this.game.textures,
    })
    this.edges = new Edges((naziId) =>
      this.press({ naziId, type: "intervene" }),
    )
    this.board = new LeaderboardScreen({
      account: () => this.account,
      onBack: () => this.closeBoard(),
      onLogin: () => void this.login(),
      onLogout: () => void this.logout(),
    })
    this.banner = html('<div class="banner layer" aria-live="polite"></div>')
    this.pauseDialog = this.buildPause()
    this.resultsDialog = this.buildResults()
    this.frame.append(this.bubbles.root, this.bubbles.popups, this.edges.root)
    this.stage.append(
      this.hud.root,
      this.dock.root,
      this.banner,
      this.title,
      this.nights,
      this.board.root,
    )
    root.append(
      this.stage,
      this.pauseDialog,
      this.resultsDialog,
      this.auth.root,
      html(`<opui-toaster id="tips" class="ui-toaster ui-align-center ui-block-start" role="region" aria-label="Tips" duration="5000" limit="1">
        <ol popover="manual"></ol>
        <div class="ui-sr-only" role="status"></div>
        <div class="ui-sr-only" role="alert"></div>
      </opui-toaster>`),
    )

    this.game = new Phaser.Game({
      audio: { noAudio: true },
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
    this.game.scale.on("resize", () => this.placeFrame())
    new ResizeObserver(() => this.syncView()).observe($(this.stage, "#game"))
    new ResizeObserver(() => {
      if (this.setLayout(root)) this.syncView()
    }).observe(root)
    this.game.events.once("assets-ready", () => {
      if (options.night !== null)
        void this.start(options.night, options.seed ?? undefined)
      else this.showTitle()
    })
    void this.loadAccount()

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

  private setLayout(root: HTMLElement) {
    const layout: Layout =
      root.clientWidth < root.clientHeight ? "portrait" : "landscape"
    if (layout === this.layout && document.documentElement.dataset["layout"])
      return false
    this.layout = layout
    document.documentElement.dataset["layout"] = layout
    return true
  }

  private syncView() {
    const box = $(this.stage, "#game").getBoundingClientRect()
    if (!this.game || box.width === 0 || box.height === 0) return
    const portrait = this.layout === "portrait"
    const height = portrait ? PORTRAIT_HEIGHT : HEIGHT
    const width = portrait
      ? viewWidth(box.width, box.height, PORTRAIT_HEIGHT)
      : WIDTH
    const size = this.game.scale.gameSize
    if (size.width === width && size.height === height)
      this.game.scale.refresh()
    else this.game.scale.setGameSize(width, height)
    this.hud.setLayout(this.layout)
    this.placeFrame()
  }

  private placeFrame() {
    const canvas = this.game.canvas
    if (!canvas) return
    const inner = canvas.getBoundingClientRect()
    const outer = this.view.getBoundingClientRect()
    Object.assign(this.frame.style, {
      height: `${inner.height}px`,
      left: `${inner.left - outer.left}px`,
      top: `${inner.top - outer.top}px`,
      width: `${inner.width}px`,
    })
  }

  private buildTitle() {
    const element = html(`
      <section class="screen layer" hidden data-title>
        <h1 data-label="app.title"></h1>
        <p data-label="app.subtitle"></p>
        <div class="actions">
          <button class="ui-button ui-filled ui-primary ui-large" type="button" data-continue hidden></button>
          <button class="ui-button ui-large" type="button" data-play></button>
          <button class="ui-button ui-outlined ui-large" type="button" data-nights data-label="menu.nights"></button>
          <button class="ui-button ui-outlined ui-large" type="button" data-board data-label="menu.leaderboard"></button>
        </div>
        <div class="actions" role="group" data-language></div>
        <button class="ui-button ui-small ui-outlined" type="button" data-copy-log data-label="menu.copyLog"></button>
      </section>`)
    element.append(this.audioSwitches())
    $(element, "[data-continue]").addEventListener("click", () =>
      this.continueNight(),
    )
    $(element, "[data-play]").addEventListener(
      "click",
      () => void this.start(nextNight(this.progress)),
    )
    $(element, "[data-nights]").addEventListener("click", () =>
      this.showNights(),
    )
    $(element, "[data-board]").addEventListener("click", () => this.showBoard())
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

  private buildNights() {
    const element = html(`
      <section class="screen nights layer" hidden aria-labelledby="nights-title">
        <header class="nights-header">
          <button class="ui-button ui-outlined ui-small" type="button" data-back data-label="menu.back"></button>
          <h2 id="nights-title" data-label="nights.title"></h2>
        </header>
        <ol class="nights-grid" data-grid></ol>
      </section>`)
    $(element, "[data-back]").addEventListener("click", () =>
      this.closeNights(),
    )
    $(element, "[data-grid]").addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>(
        "[data-night]",
      )
      if (button && !button.disabled) {
        this.nights.hidden = true
        void this.start(Number(button.dataset["night"]))
      }
    })
    return element
  }

  private fillNights() {
    const ids = [...NIGHTS.map((night) => night.id), ENDLESS.id]
    const next = nextNight(this.progress)
    $(this.nights, "[data-grid]").replaceChildren(
      ...ids.map((id) => {
        const key = String(id)
        const unlocked = isUnlocked(this.progress, id)
        const stars = this.progress.stars[key] ?? 0
        const best = this.progress.best[key]
        const card = html(`
          <li class="ui-card ui-tonal ui-dense night-card">
            <hgroup class="ui-header">
              <h3><button class="ui-card-link" type="button" data-night="${id}"></button></h3>
              <p></p>
              <p class="night-hours"></p>
            </hgroup>
            <div class="ui-content"></div>
          </li>`)
        const button = $<HTMLButtonElement>(card, "[data-night]")
        button.textContent =
          id === ENDLESS.id ? "∞" : t("night.label", { night: id })
        button.disabled = !unlocked
        if (id === next) card.classList.add("is-next")
        $(card, "p").textContent = t(`night.name.${id}` as MessageKey)
        const def = nightById(id)
        if (def) $(card, ".night-hours").textContent = openingHours(def)
        const content = $(card, ".ui-content")
        if (!unlocked) {
          card.classList.add("is-locked")
          content.innerHTML = `${LOCK_ICON}<span></span>`
          $(content, "span").textContent = t("nights.locked", {
            night: id === ENDLESS.id ? NIGHTS.length : id - 1,
          })
          return card
        }
        const meter = html(
          '<meter class="ui-rating ui-small" min="0" max="3" style="--_max: 3"></meter>',
        ) as HTMLMeterElement
        meter.value = stars
        meter.setAttribute("aria-label", t("results.stars", { stars }))
        content.append(meter)
        if (best !== undefined)
          content.append(
            html(
              `<span class="night-best">${t("nights.best", { score: best })}</span>`,
            ),
          )
        return card
      }),
    )
  }

  private showNights() {
    this.title.hidden = true
    this.nights.hidden = false
    this.fillNights()
    const next = this.nights.querySelector<HTMLElement>(".is-next [data-night]")
    next?.scrollIntoView({ block: "nearest" })
    next?.focus()
  }

  private closeNights() {
    this.nights.hidden = true
    this.title.hidden = false
    $(this.title, "[data-nights]").focus()
  }

  private showBoard(board?: string) {
    this.title.hidden = true
    this.nights.hidden = true
    this.board.show(board)
  }

  private closeBoard() {
    this.board.hide()
    this.title.hidden = false
    $(this.title, "[data-board]").focus()
  }

  private async loadAccount() {
    const result = await api.me()
    if (result.ok) this.setAccount(result.value.user)
  }

  private setAccount(account: Account | null) {
    this.account = account
    this.board.renderAccount()
    this.board.refresh()
  }

  private async login() {
    const account = await this.auth.open()
    if (account) this.setAccount(account)
    return account
  }

  private async logout() {
    const result = await api.logout()
    if (result.ok) this.setAccount(null)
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
    $(dialog, ".ui-content").append(this.audioSwitches())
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

  private audioSwitches() {
    const group = html(
      '<div class="audio-switches" role="group" data-label-aria="menu.audio"></div>',
    )
    const kinds: [keyof AudioSettings, MessageKey][] = [
      ["music", "menu.music"],
      ["sounds", "menu.sounds"],
    ]
    for (const [kind, label] of kinds) {
      const toggle = html(
        `<label class="ui-switch"><input type="checkbox" role="switch" data-audio="${kind}"><span class="ui-label" data-label="${label}"></span></label>`,
      )
      const input = $<HTMLInputElement>(toggle, "input")
      input.checked = this.audio.settings[kind]
      input.addEventListener("change", () => {
        this.audio.set(kind, input.checked)
        this.syncAudioSwitches()
      })
      group.append(toggle)
    }
    return group
  }

  private syncAudioSwitches() {
    for (const input of document.querySelectorAll<HTMLInputElement>(
      "[data-audio]",
    ))
      input.checked =
        this.audio.settings[input.dataset["audio"] as keyof AudioSettings]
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
          <div class="results-post" data-post hidden>
            <p role="status" data-post-text></p>
            <button class="ui-button ui-small ui-outlined" type="button" data-post-action></button>
            <button class="ui-button ui-small ui-outlined" type="button" data-post-board data-label="menu.leaderboard"></button>
          </div>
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
      if (this.session) void this.start(this.session.night.id)
    })
    $(dialog, "[data-next]").addEventListener("click", () => {
      dialog.close()
      void this.start(nextNight(this.progress))
    })
    $(dialog, "[data-post-action]").addEventListener(
      "click",
      () => void this.postAction(),
    )
    $(dialog, "[data-post-board]").addEventListener("click", () => {
      const night = this.session?.night.id ?? 1
      dialog.close()
      this.showTitle()
      this.showBoard(boardFor(modeFor(night), night))
    })
    $(dialog, "[data-menu]").addEventListener("click", () => {
      dialog.close()
      this.showTitle()
    })
    return dialog
  }

  private press(command: Command) {
    this.session?.note(`button ${command.type}`)
    this.session?.queue(command)
  }

  private saveLog() {
    const session = this.session
    if (!session) return
    const device = `${navigator.userAgent}, ${innerWidth}x${innerHeight}@${devicePixelRatio}, ${language()}`
    this.log = formatLog(session, BUILD_ID, device)
    if (this.mode === "attract") return
    this.saved = this.log
    this.savedRun = this.run?.session === session ? this.run.id : null
    storeLog(this.log, this.savedRun)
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
    const id = this.savedRun
    this.starting += 1
    this.run = { id, post: id ? null : { kind: "offline" }, session }
    this.play(session, tips)
    this.pause()
  }

  private translate() {
    for (const root of [
      this.title,
      this.nights,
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
        night: this.resumable.session.night.id || "∞",
      })
    for (const button of document.querySelectorAll<HTMLElement>("[data-code]"))
      button.setAttribute(
        "aria-pressed",
        String(button.dataset["code"] === language()),
      )
    for (const group of document.querySelectorAll("[data-language]"))
      group.setAttribute("aria-label", t("menu.language"))
    for (const group of document.querySelectorAll<HTMLElement>(
      "[data-label-aria]",
    ))
      group.setAttribute(
        "aria-label",
        t(group.dataset["labelAria"] as MessageKey),
      )
    this.hud.translate()
    this.dock.translate()
    this.auth.translate()
    this.board.translate()
    if (!this.nights.hidden) this.fillNights()
    document.title = `${t("app.title")} · ${t("app.subtitle")}`
    if (this.mode === "results") this.fillResults()
  }

  private runScene(session: Session) {
    this.session = session
    this.endedAt = null
    this.weatherTips = new Set()
    this.bubbles.clear()
    this.edges.clear()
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
    this.starting += 1
    this.launching = false
    this.run = null
    this.hud.show(false)
    this.dock.show(false)
    this.nights.hidden = true
    this.board.hide()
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
    this.dock.show(true)
  }

  async start(night: number, fixedSeed?: number) {
    const def = nightById(night) ?? NIGHTS[0]
    if (!def) return
    const token = ++this.starting
    this.title.hidden = true
    this.nights.hidden = true
    this.board.hide()
    let seed = fixedSeed ?? Math.floor(Math.random() * 2 ** 31)
    let run: { id: string | null; post: Post | null } | null = null
    if (fixedSeed === undefined && !this.options.auto) {
      this.launching = true
      const result = await api.startRun(def.id)
      if (token !== this.starting) return
      this.launching = false
      if (result.ok) {
        seed = result.value.seed
        run = { id: result.value.runId, post: null }
      } else run = { id: null, post: { kind: "offline" } }
    }
    const session = new Session(def.id, seed)
    this.run = run && { ...run, session }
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

  private weatherTip(s: NightState) {
    const kind = notable(s)
    if (!kind || this.weatherTips.has(kind) || s.tick < 30) return
    this.weatherTips.add(kind)
    this.tip(`weather.tip.${kind}`)
  }

  private showBanner(night: number) {
    const def = nightById(night)
    if (!def) return
    const card = html("<div><span></span><strong></strong><span></span></div>")
    const [label, name, season] = card.children
    if (label) label.textContent = t("night.label", { night })
    if (name) name.textContent = t(`night.name.${night}` as MessageKey)
    if (season)
      season.textContent = `${t(`season.${def.season}` as MessageKey)} · ${openingHours(def)}`
    this.banner.replaceChildren(card)
  }

  pause() {
    if (this.mode !== "playing" || !this.session) return
    this.mode = "paused"
    this.session.paused = true
    this.session.note(document.hidden ? "pause (page hidden)" : "pause")
    this.saveLog()
    this.syncAudioSwitches()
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
    if (this.session) this.audio.events(events, this.session.state)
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
    this.audio.update(session.state, this.mode)
    if (this.mode === "attract") {
      if (session.state.ended && !this.launching) this.showTitle()
      return
    }
    this.hud.update(session.state)
    if (session.checks.length !== this.savedChecks) {
      this.savedChecks = session.checks.length
      if (this.savedChecks > 0) this.saveLog()
    }
    this.dock.update(session.state)
    this.edges.frame(scene, session.state)
    const lighting = scene.sky.lighting
    this.hud.sky({
      clock: formatClock(lighting.hour),
      day: lighting.daylight.elevation > -0.04,
      weather: lighting.weather.kind,
    })
    this.weatherTip(session.state)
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
    this.newBest = false
    if (!session.autopilot) {
      const recorded = recordNight(
        this.progress,
        session.night.id,
        score,
        stars,
      )
      this.progress = recorded.progress
      this.newBest = recorded.newBest && score > 0
    }
    if (this.run?.session === session && this.run.id && !session.autopilot)
      void this.post(this.run)
    this.fillResults()
    this.audio.results(stars, session.state.ended)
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
    const endless = session.night.id === ENDLESS.id
    $(this.resultsDialog, "#results-title").textContent = endless
      ? t("results.endless")
      : t("results.title", { night: session.night.id })
    $(this.resultsDialog, "[data-reason]").textContent = [
      t(s.ended === "vibe" ? "end.vibe" : "end.time"),
      this.newBest ? t("results.newBest") : "",
    ]
      .filter(Boolean)
      .join(" ")
    const meter = $<HTMLMeterElement>(this.resultsDialog, "[data-stars]")
    meter.value = stars
    meter.setAttribute("aria-label", t("results.stars", { stars }))
    const stats: [MessageKey, number | string][] = [
      ["results.score", score],
      ...(endless
        ? [
            ["results.survived", formatTime(s.tick / 10)] as [
              MessageKey,
              string,
            ],
          ]
        : []),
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
            key === "results.survived" ||
            Number(value) > 0 ||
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
    this.fillPost()
  }

  private fillPost() {
    const run = this.run?.session === this.session ? this.run : null
    const post = run?.post ?? null
    const element = $(this.resultsDialog, "[data-post]")
    element.hidden = post === null
    if (!post) return
    const text = $(element, "[data-post-text]")
    const action = $<HTMLButtonElement>(element, "[data-post-action]")
    action.hidden = true
    $(element, "[data-post-board]").hidden = post.kind !== "placed"
    if (post.kind === "placed")
      text.textContent = post.placement.improved
        ? t("post.placed", { rank: post.placement.rank })
        : t("post.kept", {
            best: post.placement.best,
            rank: post.placement.rank,
          })
    else if (post.kind === "anonymous") {
      text.textContent = t("post.signIn")
      action.hidden = false
      action.textContent = t("account.login")
    } else if (post.kind === "error") {
      text.textContent = t(post.message)
      action.hidden = !post.retry
      action.textContent = t("post.retry")
    } else text.textContent = t(`post.${post.kind}`)
  }

  private setPost(run: Run, post: Post) {
    run.post = post
    if (this.run === run) this.fillPost()
  }

  private async post(run: Run) {
    if (!run.id) return
    this.setPost(run, { kind: "posting" })
    const s = run.session.state
    const result = await api.finishRun(run.id, {
      commands: run.session.commands,
      score: s.score,
      ticks: s.tick,
    })
    if (result.ok)
      this.setPost(
        run,
        result.value.placement
          ? { kind: "placed", placement: result.value.placement }
          : { kind: "anonymous" },
      )
    else if (result.error === "finished") await this.claim(run)
    else this.setPost(run, postError(result))
  }

  private async claim(run: Run) {
    if (!run.id) return
    if (!this.account) {
      this.setPost(run, { kind: "anonymous" })
      return
    }
    this.setPost(run, { kind: "posting" })
    const result = await api.claimRun(run.id)
    if (result.ok)
      this.setPost(run, { kind: "placed", placement: result.value.placement })
    else if (result.error === "unauthorized") {
      this.setAccount(null)
      this.setPost(run, { kind: "anonymous" })
    } else this.setPost(run, postError(result))
  }

  private async postAction() {
    const run = this.run
    if (!run?.post) return
    if (run.post.kind === "anonymous") {
      if (await this.login()) await this.claim(run)
    } else if (run.post.kind === "error" && run.post.retry) await this.post(run)
  }

  private bindKeys() {
    window.addEventListener("keydown", (event) => {
      if (event.repeat) return
      if (
        event.target instanceof Element &&
        event.target.closest("dialog, input, select, textarea")
      )
        return
      if (event.code === "Escape" && !this.nights.hidden) {
        event.preventDefault()
        this.closeNights()
        return
      }
      if (event.code === "Escape" && !this.board.hidden) {
        event.preventDefault()
        this.closeBoard()
        return
      }
      if (event.code === "Escape" || event.code === "KeyP") {
        if (this.mode === "playing") {
          event.preventDefault()
          this.pause()
        }
        return
      }
      if (this.mode !== "playing" || !this.session) return
      const allyIndex = ALLY_KEYS.indexOf(
        event.code as (typeof ALLY_KEYS)[number],
      )
      const ally = this.session.state.allies[allyIndex]
      if (ally) {
        this.session.note(`key ${event.code}`)
        this.session.queue({ ally: ally.kind, type: "ally" })
        event.preventDefault()
        return
      }
      const type = KEYS[event.code]
      if (
        type === "stove" ||
        type === "bucket" ||
        type === "woodpile" ||
        type === "plunge" ||
        type === "bench" ||
        type === "pole"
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
