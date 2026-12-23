import {
  after,
  CROSSROADS,
  crossroadText,
  ENDINGS,
  isCrossroad,
  knownFlags,
  type Crossroad,
  type Ending,
  type Flags,
  type Happening,
} from "./paths.ts"
import type Phaser from "phaser"
import { GAME_TITLE, THURSDAY, type Chapter } from "./chapters.ts"
import { Apron } from "./apron.ts"
import { Clock } from "./clock.ts"
import { Deduction } from "./deduction.ts"
import { Ear, type Faint, type Place } from "./ear.ts"
import { handful, type Step } from "./help.ts"
import { ICONS } from "./icons.ts"
import { canInstall, install } from "./install.ts"
import { Journal } from "./journal.ts"
import { chooseLanguage, other, place, t, type Values } from "./language.ts"
import { Ladle } from "./ladle.ts"
import { Moves } from "./moves.ts"
import { paginate } from "./pages.ts"
import { faceCrop } from "./people.ts"
import { ENTRIES, KINDS, type About, type EntryId } from "./notebook.ts"
import {
  ATLAS,
  SPOT,
  type Cast,
  type LadlesScene,
  type Point,
  type Pose,
} from "./scene.ts"
import { Said, type LineKind } from "./said.ts"
import * as saves from "./saves.ts"
import {
  hush,
  isMuted,
  sfx,
  siren,
  slam,
  toggleMuted,
  unlockSound,
  type Sound,
} from "./sound.ts"
import { Steam } from "./steam.ts"
import type { Run } from "./tape.ts"
import {
  PATIENCE,
  Testimony,
  type Aftermath,
  type Contradiction,
} from "./testimony.ts"

/** What the swan has to say about being poked, in turn. */
const SQUAWKS = ["KVACK!", "KVACK! KVACK!", "HSSSS!"]

export type Speaker = Cast | "gustav"

export type Observation = {
  id: EntryId
  /** Something to see up close, once the steam has been wiped off it. */
  steamy?: string
  text: string
}

export type Statement = { text: string; who: Speaker }

export type Hit = Contradiction & { run: () => Promise<void> } & (
    { final: true; hint: string } | { final?: never; hint?: never }
  )

/** Help with what to pick from the apron. */
type Help = { lit: boolean; note?: string; step?: Step | undefined }

const HELP = "Tänk efter"
const LIAR = "NU LJUGER DU!"
const WRONG = "Det här stämmer inte: ”{lie}”"
const DISPROVE = "Vad motbevisar det här: ”{lie}”"

/** What the player answers when they want help rather than to pick. */
const ASKS = "?"

export type Dark = "black" | "blackout" | "city" | "lamp" | "none"

type Person = { color: string; frame: string; name: string }

export const NOBODY = "Badmästarn"

const PEOPLE: Record<Speaker, Person> = {
  agda: { color: "#3d5a9a", frame: "agda_stand", name: "Agda" },
  andreas: { color: "#c8a040", frame: "andreas_stand", name: "Andreas" },
  // The id is from before he was renamed, and is kept since saves use it.
  gustav: { color: "#c9c6bd", frame: "swan_0", name: "Gunde" },
  kallfors: {
    color: "#5d6f8a",
    frame: "kallfors_stand",
    name: "Direktör Kallfors",
  },
  kari: { color: "#5b7a52", frame: "kari_stand", name: "Kari" },
  keeper: { color: "#4f7f9a", frame: "keeper_stand", name: "Du" },
  kullberg: {
    color: "#d9a43c",
    frame: "kullberg_stand",
    name: "Herr Kullberg",
  },
  olsson: { color: "#2b3d66", frame: "olsson_stand", name: "Konstapel Olsson" },
  pertti: { color: "#3466b8", frame: "pertti_stand", name: "Pertti" },
  vivi: { color: "#9a4a7a", frame: "vivi_stand", name: "Vivi Strand" },
}

const two = (digits: number) => `${digits}`.padStart(2, "0")

const REBUFFS = [
  "Och vad har det med saken att göra?",
  "Ni är trött, badmästarn. Det förstår vi ju.",
  "Det där bevisar ingenting.",
  "Jaså, och?",
]

const $ = <T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
) => root.querySelector(selector) as T

const html = (markup: string) => {
  const template = document.createElement("template")
  template.innerHTML = markup.trim()
  return template.content.firstElementChild as HTMLElement
}

/** Seconds a toast takes to fade, as in `.ladles-toast.is-out`. */
const TOAST_FADE = 0.4

/** Seconds a toast stays: time to notice it, and then to read it slowly. */
const readingTime = (text: string) => 3 + text.length * 0.06

export const escape = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (char) =>
      ({ '"': "&quot;", "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char] ?? char,
  )

export const MARKUP = `
<div class="ladles" data-mode="intro">
  <header class="ladles-top">
    <div class="ladles-date"><small data-date>${t(THURSDAY)}</small><b data-clock>16:00</b></div>
    <div class="ladles-status">
      <span class="ladles-pertti" data-pertti hidden></span>
      <span class="ladles-heat" data-heat hidden><small>${t("Värme")}</small><i></i><i></i><i></i><i></i><i></i></span>
    </div>
    <button class="ui-button ui-tonal ladles-apron" type="button" data-apron aria-label="${t("Förklädet, {count} saker", { count: 0 })}" title="${t("Förklädet")}">${ICONS.journal}<span data-apron-count>0</span></button>
    <button class="ui-button ui-text ladles-menu" type="button" data-menu aria-label="${t("Meny")}" title="${t("Meny")}">${ICONS.menu}</button>
  </header>
  <p class="ladles-task" data-task></p>
  <main class="ladles-view" data-view>
    <div class="ladles-game" id="ladles-game"></div>
    <div class="ladles-frame" data-frame>
      <div class="ladles-dark" data-dark></div>
      <div class="ladles-bubbles" data-bubbles></div>
      <div class="ladles-captions" data-captions></div>
      <div class="ladles-edge" data-edge hidden></div>
    </div>
    <div class="ladles-touch" data-touch></div>
    <div class="ladles-ear" data-ear hidden></div>
    <div class="ladles-closeup" data-closeup hidden></div>
    <div class="ladles-toast" data-toast hidden></div>
  </main>
  <footer class="ladles-panel" data-panel>
    <div class="dialog" data-dialog hidden>
      <img class="dialog-face" alt="" data-face>
      <div class="dialog-body">
        <b class="dialog-name" data-name data-read-back></b>
        <p class="dialog-text" data-text></p>
      </div>
      <small class="dialog-page" data-page hidden></small>
      <span class="dialog-next" aria-hidden="true">▼</span>
      <button class="dialog-back" type="button" data-read-back aria-label="${t("Läs tillbaka")}" title="${t("Läs tillbaka")}">${ICONS.back}</button>
    </div>
    <div class="choices" data-choices></div>
  </footer>
  <div class="ladles-sheet" data-sheet hidden></div>
  <div class="ladles-cutin" data-cutin hidden><b></b></div>
  <div class="ladles-screen" data-screen hidden></div>
  <div class="ladles-report" data-note hidden></div>
</div>`

const menuRow = (name: string, label: string) =>
  `<button class="ui-button ui-tonal" type="button" data-${name}>${label}</button>`

/**
 * Switches to the other language, which is named in that language. On the
 * start screens it is `quiet`, so that starting is what stands out.
 */
const languageButton = (quiet = false) =>
  `<button class="ui-button ${quiet ? "ui-text ui-small" : "ui-tonal"}" type="button" data-language lang="${other.id}">${other.name}</button>`

type Bubble = { element: HTMLElement; until: number; who: Speaker }
type Caption = { at: Point | null; element: HTMLElement }

export class Story {
  auto = false
  book: EntryId[] = []
  chapter: Chapter = "prologue"
  flags: Flags = {}
  readonly journal = new Journal()
  readonly moves: Moves
  readonly said = new Said()
  name = NOBODY
  observe: Partial<Record<Speaker, Observation[]>> = {}
  speed = 1
  private readonly root: HTMLElement
  private readonly scene: LadlesScene
  private readonly apron = new Apron()
  private textures: Phaser.Textures.TextureManager | null = null
  private bubbles: Bubble[] = []
  private captions: Caption[] = []
  private faces = new Map<string, string>()
  private typing: number | null = null
  private spoken = ""
  private pages = [""]
  private page = 0
  /** The furthest page of the line that has been shown. */
  private reached = 0
  private boxSize = ""
  private taskSpot: Point | null = null
  private words = 0
  private now = 0
  private pokes = 0
  private looked = new Map<Speaker, number>()
  private drag: { panning: boolean; x: number } | null = null
  private taskLabel = ""
  private taskFocus: Point | null = null
  private toastUntil = 0
  private ear: Ear | null = null
  private caught = false
  private steam: Steam | null = null
  private readonly clockwork: Clock

  constructor(root: HTMLElement, scene: LadlesScene) {
    this.root = root
    this.scene = scene
    this.clockwork = new Clock((dt) => {
      this.now += dt
      return scene.advance(dt)
    })
    this.moves = new Moves(this.clockwork, {
      catchingUp: (on) => this.catchingUp(on),
      log: (text) => this.journal.add(text),
      replay: (kind, value) => {
        if (kind === "look") void this.study(value as Speaker)
        else if (kind === "hear") this.catchSound(value as EntryId)
        else scene.panTo(Number(value))
      },
    })
    $(root, "[data-menu]").addEventListener("click", () => this.menu())
    const touch = $(root, "[data-touch]")
    touch.addEventListener("pointerdown", (event) => {
      this.drag = { panning: false, x: event.clientX }
    })
    touch.addEventListener("pointermove", (event) => {
      const drag = this.drag
      if (
        !drag ||
        this.ear ||
        this.moves.asks("tap") ||
        this.moves.asks("choice")
      )
        return
      const dx = event.clientX - drag.x
      if (!drag.panning && Math.abs(dx) < 10) return
      drag.panning = true
      drag.x = event.clientX
      this.scene.look(-dx / (touch.getBoundingClientRect().width || 1))
    })
    touch.addEventListener("pointerup", (event) => {
      const panned = this.drag?.panning
      this.drag = null
      if (!panned) this.touch(event)
      else if (this.scene.pan !== null)
        this.moves.did("pan", `${Math.round(this.scene.pan)}`)
    })
    $(root, "[data-apron]").addEventListener("click", () => this.sheet())
    $(root, "[data-panel]").addEventListener("click", (event) => {
      const target = event.target as HTMLElement
      if (target.closest("[data-read-back]")) this.readBack()
      // Where the panel is empty, the scene behind it is what was tapped.
      else if (target === event.currentTarget) this.touch(event)
      else if (!target.closest("[data-choice]")) this.next()
    })
    new ResizeObserver(() => this.refit()).observe($(root, "[data-dialog]"))
    document.fonts.addEventListener("loadingdone", () => this.refit(true))
    const closeup = $(root, "[data-closeup]")
    let pressed = { x: 0, y: 0 }
    closeup.addEventListener("pointerdown", ({ clientX: x, clientY: y }) => {
      pressed = { x, y }
    })
    closeup.addEventListener("click", ({ clientX: x, clientY: y }) => {
      // Rubbing at steam that is already gone is not a tap.
      if (Math.hypot(x - pressed.x, y - pressed.y) < 12) this.next()
    })
    root.addEventListener("click", (event) => {
      const target = event.target as HTMLElement
      if (target.closest("[data-language]")) this.switchLanguage()
      if (target.closest("[data-report]")) this.report()
      if (target.closest("[data-install]")) void this.install()
      const button = target.closest<HTMLElement>("[data-copy-log]")
      if (button)
        void this.journal.copy(this.snapshot(), this.moves.tape(), button)
    })
  }

  attach(textures: Phaser.Textures.TextureManager) {
    this.textures = textures
  }

  get frame() {
    return $(this.root, "[data-frame]")
  }

  /** Where the story stands, and what it is waiting for the player to do. */
  private snapshot() {
    return {
      book: this.book,
      chapter: this.chapter,
      clock: $(this.root, "[data-clock]").textContent,
      flags: this.flags,
      task: $(this.root, "[data-task]").textContent,
      waitingFor: this.moves.waitingFor,
      words: this.words,
    }
  }

  /** The text as the player reads it, in their language. */
  fill(text: string, values?: Values) {
    return t(text, values)
      .replaceAll("{name}", this.name)
      .replaceAll("{NAME}", this.name.toUpperCase())
  }

  /** Notes something that the rest of the night depends on. */
  happened(what: Happening) {
    this.flags = after(this.flags, what)
  }

  has(id: EntryId) {
    return this.book.includes(id)
  }

  private autoplay(act: () => void, ms: number) {
    if (this.auto && !this.clockwork.virtual) setTimeout(act, ms)
  }

  /** Lets the player say what is wrong, marked at the moment they asked to. */
  private report(at = performance.now()) {
    const box = $(this.root, "[data-note]")
    if (!box.hidden) return
    box.innerHTML = `
      <form class="name-card">
        <div class="ui-field">
          <label class="ui-label" for="wrong-note">${t("Vad är fel här?")}</label>
          <span class="ui-field-container">
            <textarea id="wrong-note" rows="3" maxlength="500" placeholder="${t("En bugg, en rad som inte sitter, något som känns segt …")}" required></textarea>
          </span>
        </div>
        <div class="report-foot">
          <button class="ui-button ui-filled ui-primary" type="submit" data-save>${t("Spara")}</button>
          <button class="ui-button ui-tonal" type="button" data-drop>${t("Avbryt")}</button>
        </div>
      </form>`
    box.hidden = false
    const input = $<HTMLTextAreaElement>(box, "textarea")
    input.focus()
    $(box, "[data-drop]").addEventListener("click", () => {
      box.hidden = true
    })
    $(box, "form").addEventListener("submit", (event) => {
      event.preventDefault()
      const text = input.value.trim().replace(/\s+/g, " ")
      if (!text) return
      this.moves.did("note", text, at)
      this.journal.add(`** NOTE: ${text}`)
      input.blur()
      box.innerHTML = `
        <div class="name-card">
          <p>${t("Sparat i loggen. Fortsätt spela, eller kopiera loggen och klistra in den hos Claude.")}</p>
          <div class="report-foot">
            <button class="ui-button ui-filled ui-primary" type="button" data-drop>${t("Fortsätt spela")}</button>
            <button class="ui-button ui-tonal" type="button" data-copy-log>${t("Kopiera logg")}</button>
          </div>
        </div>`
      $(box, "[data-drop]").addEventListener("click", () => {
        box.hidden = true
      })
    })
  }

  private progress(): Run {
    return {
      book: this.book,
      chapter: this.chapter,
      flags: this.flags,
      looked: Object.fromEntries(this.looked),
      name: this.name,
      words: this.words,
    }
  }

  mark(at: Crossroad) {
    saves.saveCrossroad(at, this.progress())
  }

  /** Begins a chapter, or picks up the moves of one that was restored. */
  save(chapter: Chapter, from?: string) {
    this.journal.add(`== ${chapter}`)
    this.chapter = chapter
    if (isCrossroad(chapter)) this.mark(chapter)
    this.moves.begin({ ...this.progress(), ...(from ? { from } : {}) })
  }

  private catchingUp(on: boolean) {
    if (!on) this.stopTyping()
    this.scene.frozen = on
    this.journal.quiet = on
    this.root.classList.toggle("is-catching-up", on && !this.moves.onStep)
    hush(on)
  }

  /** Puts a chapter's beginning back. Its moves follow once it is played. */
  restore(saved: Omit<Run, "chapter" | "words"> & { words?: number }) {
    this.book = saved.book.filter((id) => id in ENTRIES)
    this.flags = knownFlags(saved.flags)
    this.looked = new Map(
      Object.entries(saved.looked ?? {}) as [Speaker, number][],
    )
    this.said.clear()
    this.name = saved.name
    this.words = saved.words ?? 0
    this.moves.restore(saved)
    this.updateCount()
    $(this.root, "[data-pertti]").hidden = !this.words
    if (this.words) this.showWords()
  }

  /** A sprite as a picture for the page. */
  private picture(name: string) {
    const frame = this.textures?.getFrame(ATLAS, name)
    const source = this.textures?.get(ATLAS).getSourceImage()
    const canvas = document.createElement("canvas")
    if (!frame || !source) return ""
    canvas.width = frame.cutWidth
    canvas.height = frame.cutHeight
    canvas
      .getContext("2d")
      ?.drawImage(
        source as HTMLImageElement,
        frame.cutX,
        frame.cutY,
        frame.cutWidth,
        frame.cutHeight,
        0,
        0,
        frame.cutWidth,
        frame.cutHeight,
      )
    return canvas.toDataURL()
  }

  private face(id: Speaker) {
    const cached = this.faces.get(id)
    if (cached) return cached
    const textures = this.textures
    if (!textures) return ""
    const frame = textures.getFrame(ATLAS, PEOPLE[id].frame)
    const source = textures.get(ATLAS).getSourceImage()
    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")
    if (
      !frame ||
      !context ||
      !(
        source instanceof HTMLImageElement ||
        source instanceof HTMLCanvasElement
      )
    )
      return ""
    canvas.width = 16
    canvas.height = 16
    const crop = id === "gustav" ? { x: 1, y: 1 } : faceCrop(frame, 16)
    context.drawImage(
      source,
      frame.cutX + crop.x,
      frame.cutY + crop.y,
      16,
      16,
      0,
      0,
      16,
      16,
    )
    const url = canvas.toDataURL()
    this.faces.set(id, url)
    return url
  }

  /** Called every frame. */
  everyFrame(seconds: number) {
    if (!this.clockwork.virtual) {
      this.now += seconds
      this.ear?.listen(seconds)
    }
    this.frameUpdate()
  }

  private frameUpdate() {
    const time = this.now
    const scene = this.scene
    this.bubbles = this.bubbles.filter((bubble) => {
      const anchor = scene.anchor(bubble.who)
      if (time > bubble.until || !anchor) {
        bubble.element.remove()
        return false
      }
      const point = scene.project(anchor.x, anchor.y)
      bubble.element.style.left = `${Math.min(85, Math.max(15, point.x * 100))}%`
      bubble.element.style.top = `${Math.max(10, point.y * 100)}%`
      return true
    })
    const toast = $(this.root, "[data-toast]")
    if (!toast.hidden && time > this.toastUntil) {
      toast.classList.add("is-out")
      if (time > this.toastUntil + TOAST_FADE) toast.hidden = true
    }
    for (const caption of this.captions) {
      if (!caption.at) continue
      const point = scene.project(caption.at.x, caption.at.y)
      const { offsetParent, offsetWidth } = caption.element
      const half = (offsetWidth / (offsetParent?.clientWidth || 1)) * 50 + 2
      caption.element.style.left = `${Math.min(100 - half, Math.max(half, point.x * 100))}%`
      caption.element.style.top = `${Math.min(80, Math.max(12, point.y * 100))}%`
    }
    const keeper = scene.position("keeper")
    if (keeper) {
      const point = scene.project(keeper.x, keeper.y - 12)
      const dark = $(this.root, "[data-dark]")
      dark.style.setProperty("--lx", `${point.x * 100}%`)
      dark.style.setProperty("--ly", `${point.y * 100}%`)
    }
    const edge = $(this.root, "[data-edge]")
    const spot = this.taskSpot
    const point = spot ? scene.project(spot.x, spot.y - 20) : null
    const off = point && (point.x < 0.04 || point.x > 0.96)
    edge.hidden = !off || this.moves.asks("tap")
    if (point && off) {
      edge.dataset.side = point.x < 0 ? "left" : "right"
      edge.textContent = point.x < 0 ? "◀" : "▶"
    }
  }

  clock(time: string) {
    $(this.root, "[data-clock]").textContent = time
  }

  date(text: string) {
    $(this.root, "[data-date]").textContent = t(text)
  }

  async ticking(from: string, to: string, ms = 1000) {
    const [h, m] = from.split(":").map(Number) as [number, number]
    const [h2, m2] = to.split(":").map(Number) as [number, number]
    for (let minute = h * 60 + m; minute <= h2 * 60 + m2; minute++) {
      const hour = Math.floor(minute / 60) % 24
      this.clock(`${two(hour)}:${two(minute % 60)}`)
      if (minute < h2 * 60 + m2) await this.wait(ms)
    }
  }

  mode(mode: string) {
    this.root.dataset.mode = mode
  }

  dark(mode: Dark) {
    $(this.root, "[data-dark]").dataset.dark = mode
    this.scene.setDark(mode === "lamp" ? "none" : mode)
  }

  /** `from` is where in the dark it comes from, for those with headphones. */
  sound(name: Sound, amount = 1, from?: Place) {
    sfx(name, amount, from ? from[0] * 1.6 - 0.8 : 0)
    if (name === "steam") this.scene.puff(1)
    if (name === "megaSteam") this.scene.puff(2)
  }

  siren(seconds = 6, steady = false) {
    siren(seconds, steady)
  }

  wait(ms: number) {
    return this.clockwork.wait(ms / this.speed)
  }

  hint(text: string) {
    this.setTask(text, "hint")
  }

  gain(id: EntryId, quiet = false) {
    if (this.has(id)) return false
    this.book.push(id)
    this.journal.add(`+ ${id}`)
    this.updateCount(true)
    if (quiet) return true
    const spec = ENTRIES[id]
    this.toast(KINDS[spec.kind], spec.text)
    sfx(spec.kind === "deduction" ? "star" : "sparkle", 0.5)
    return true
  }

  private updateCount(bump = false) {
    const button = $(this.root, "[data-apron]")
    const count = this.book.length
    $(button, "[data-apron-count]").textContent = `${count}`
    button.setAttribute(
      "aria-label",
      t(count === 1 ? "Förklädet, 1 sak" : "Förklädet, {count} saker", {
        count,
      }),
    )
    if (!bump) return
    button.classList.remove("is-bump")
    void button.offsetWidth
    button.classList.add("is-bump")
  }

  private toast(label: string, text: string) {
    const toast = $(this.root, "[data-toast]")
    const shown = this.fill(text)
    toast.innerHTML = `<small></small><span></span>`
    $(toast, "small").textContent = t(label)
    $(toast, "span").textContent = shown
    toast.hidden = false
    toast.classList.remove("is-in", "is-out")
    void toast.offsetWidth
    toast.classList.add("is-in")
    this.toastUntil = this.now + readingTime(shown)
  }

  heat(level: number | null) {
    const meter = $(this.root, "[data-heat]")
    this.scene.setHeat(level ?? 0)
    meter.hidden = level === null
    meter.querySelectorAll("i").forEach((pip, index) => {
      pip.classList.toggle("is-on", level !== null && index < level)
    })
  }

  private setTask(label: string, kind = "task", values?: Values) {
    const task = $(this.root, "[data-task]")
    task.textContent = this.fill(label, values)
    task.dataset.kind = kind
  }

  private icon(about: About) {
    if (about === "dark" || about === "ladder")
      return html(`<span class="book-icon">${ICONS[about]}</span>`)
    const image = document.createElement("img")
    image.alt = ""
    image.className = "book-icon"
    image.src = this.face(about)
    return image
  }

  private showBook(card: HTMLElement, picked?: EntryId[], few?: EntryId[]) {
    const list = $(card, "[data-book]")
    this.apron.render(list, this.book, {
      few,
      fill: (text) => this.fill(text),
      icon: (about) => this.icon(about),
      opened: () => sfx("click", 0.3),
      picked,
    })
    if (picked) this.apron.mark(list, picked)
  }

  /** Opens a sheet to read, unless one is open. Gives the sheet if it did. */
  private open(title: string, body: string) {
    const sheet = $(this.root, "[data-sheet]")
    if (!sheet.hidden) {
      if (!sheet.dataset.picking) sheet.hidden = true
      return null
    }
    sheet.innerHTML = `
      <div class="sheet-card">
        <header class="sheet-head">
          <h2>${t(title)}</h2>
        </header>
        <div class="sheet-body">${body}</div>
        <footer class="sheet-foot">
          <button class="ui-button ui-tonal" type="button" data-close>${t("Stäng")}</button>
        </footer>
      </div>`
    sheet.hidden = false
    $(sheet, "[data-close]").addEventListener("click", () => {
      sheet.hidden = true
    })
    return sheet
  }

  private sheet() {
    const sheet = this.open("Förklädet", "<div data-book></div>")
    if (!sheet) return
    this.showBook(sheet)
    this.journal.add("> opens the apron")
  }

  private menu() {
    const at = performance.now()
    const sheet = this.open(
      "Meny",
      `<div class="menu-rows">
        <button class="ui-button ui-tonal menu-sound" type="button" data-mute aria-label="${t("Ljud")}" aria-pressed="${!isMuted()}">${ICONS.soundOn}${ICONS.soundOff}<span></span></button>
        ${menuRow("lines", t("Läs tillbaka"))}
        ${languageButton()}
        ${canInstall() ? menuRow("install", t("Lägg till på hemskärmen")) : ""}
        ${menuRow("wrong", t("Något är fel här"))}
        ${menuRow("copy-log", t("Kopiera logg"))}
      </div>`,
    )
    if (!sheet) return
    const sound = $(sheet, "[data-mute]")
    const name = (muted: boolean) => {
      sound.setAttribute("aria-pressed", String(!muted))
      $(sound, "span").textContent = muted
        ? t("Ljudet är av")
        : t("Ljudet är på")
    }
    name(isMuted())
    sound.addEventListener("click", () => name(toggleMuted()))
    $(sheet, "[data-lines]").addEventListener("click", () => {
      sheet.hidden = true
      this.readBack()
    })
    $(sheet, "[data-wrong]").addEventListener("click", () => {
      sheet.hidden = true
      this.report(at)
    })
  }

  /** Shows what has been said lately, with the latest at the bottom. */
  private readBack() {
    const sheet = this.open("Det här har sagts", `<div class="said"></div>`)
    if (!sheet) return
    this.journal.add("> reads back")
    const list = $(sheet, ".said")
    for (const { kind, text, who } of this.said.lines) {
      const row = document.createElement("p")
      row.dataset.kind = kind
      const name = this.nameOf(who, kind)
      if (name) {
        const label = document.createElement("b")
        label.textContent = name
        if (who) label.style.setProperty("--who", PEOPLE[who].color)
        row.append(label)
      }
      row.append(text)
      list.append(row)
    }
    if (!list.childElementCount)
      list.textContent = t("Ingen har sagt något än.")
    const body = $(sheet, ".sheet-body")
    body.scrollTop = body.scrollHeight
  }

  /** Opens the page again in the other language, at the same spot. */
  private switchLanguage() {
    chooseLanguage(other.id)
    if (this.root.dataset.mode === "play") saves.resumeAtOnce()
    location.href = location.pathname
  }

  private async install() {
    const how = await install()
    if (!how) return
    const box = $(this.root, "[data-note]")
    box.innerHTML = `
      <div class="name-card">
        <p></p>
        <div class="report-foot">
          <button class="ui-button ui-filled ui-primary" type="button" data-drop>${t("Jag förstår")}</button>
        </div>
      </div>`
    $(box, "p").textContent = how
    box.hidden = false
    $(box, "[data-drop]").addEventListener("click", () => {
      box.hidden = true
    })
  }

  private nameOf(who: Speaker | null, kind: LineKind) {
    if (who) return who === "keeper" ? this.name : t(PEOPLE[who].name)
    return kind === "radio"
      ? t("Radiotjänst")
      : kind === "thought"
        ? t("Du tänker")
        : kind === "choice"
          ? t("Du valde")
          : ""
  }

  /** Has the player pick from the apron, or ask for help with it. */
  private async present(
    prompt: string,
    count: 1 | 2,
    expected: EntryId[],
    help: Help,
    shownPrompt = this.fill(prompt),
  ): Promise<EntryId[] | "help"> {
    const sheet = $(this.root, "[data-sheet]")
    sheet.dataset.picking = "true"
    this.journal.add(`evidence (${count}): ${prompt}`)
    sheet.innerHTML = `
      <div class="sheet-card is-picking">
        <header class="sheet-head">
          <h2 data-prompt></h2>
        </header>
        <div class="sheet-body">
          <p class="sheet-hint" data-hint hidden></p>
          <div data-book></div>
        </div>
        <footer class="sheet-foot sheet-actions">
          <button class="ui-button ui-filled ui-primary" type="button" data-show disabled></button>
          <button class="ui-button ui-tonal" type="button" data-cancel>${t("Inte än")}</button>
          <button class="ui-button ui-tonal ui-small think" type="button" data-think>${t(HELP)}</button>
          <button class="ui-button ui-text ui-small copy-log" type="button" data-report>${t("Något är fel")}</button>
        </footer>
      </div>`
    $(sheet, "[data-prompt]").textContent = shownPrompt
    const show = $<HTMLButtonElement>(sheet, "[data-show]")
    const answer = expected.slice(0, count)
    const picked = help.step === "answer" ? [...answer] : []
    const ready = () => {
      show.disabled = picked.length !== count
      show.textContent =
        count === 1
          ? t("Visa")
          : picked.length === 1
            ? t("Lägg ihop (1 av 2)")
            : t("Lägg ihop")
    }
    ready()
    if (help.note) {
      const hint = $(sheet, "[data-hint]")
      hint.textContent = this.fill(help.note)
      hint.hidden = false
    }
    const think = $(sheet, "[data-think]")
    think.classList.toggle("is-lit", help.lit)
    think.hidden = help.step === "answer"
    think.addEventListener("click", () => this.moves.answer("evidence", ASKS))
    const few = help.step === "few" || help.step === "answer"
    this.showBook(
      sheet,
      picked,
      few ? handful(this.book, answer, prompt) : undefined,
    )
    sheet.hidden = false
    const book = $(sheet, "[data-book]")
    book
      .querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: "center" })
    book.addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>(
        "[data-entry]",
      )
      if (!button) return
      const id = button.dataset.entry as EntryId
      const at = picked.indexOf(id)
      if (at >= 0) picked.splice(at, 1)
      else {
        picked.push(id)
        if (picked.length > count) picked.shift()
      }
      this.apron.mark(book, picked)
      ready()
      sfx("click", 0.4)
    })
    this.autoplay(() => {
      picked.splice(0, picked.length, ...answer)
      ready()
      show.click()
    }, 120)
    show.addEventListener("click", () =>
      this.moves.answer("evidence", picked.join("+")),
    )
    $(sheet, "[data-cancel]").addEventListener("click", () =>
      this.moves.answer("evidence"),
    )
    const shown = await this.moves.ask("evidence", prompt)
    sheet.hidden = true
    delete sheet.dataset.picking
    if (shown === ASKS) {
      this.journal.add("> thinks it over")
      return "help"
    }
    const result = shown.split("+").filter(Boolean) as EntryId[]
    this.journal.add(`> shows ${result.join(" + ") || "nothing"}`)
    return result
  }

  async cutIn(text = LIAR, kind = "objection") {
    const cut = $(this.root, "[data-cutin]")
    cut.dataset.kind = kind
    $(cut, "b").textContent = this.fill(text)
    cut.hidden = false
    cut.classList.remove("is-in")
    void cut.offsetWidth
    cut.classList.add("is-in")
    this.root.classList.remove("is-shaking")
    void this.root.offsetWidth
    this.root.classList.add("is-shaking")
    slam()
    await this.wait(1300)
    cut.hidden = true
  }

  async testimony(
    title: string,
    statements: Statement[],
    hits: Hit[],
    options: {
      hint: () => Promise<void>
      lost: () => Promise<void>
      need?: number
    },
  ) {
    for (const hit of hits.filter((item) => item.final))
      await this.remember(hit.evidence)
    const testimony = new Testimony(statements.length, hits, options.need)
    const follow = async (aftermath: Aftermath) => {
      for (const next of aftermath) {
        if (next === "again") await this.narrate("Vi tar det från början igen.")
        else if (next.kind === "hint") await options.hint()
        else {
          const known = next.evidence.find((id) => this.has(id))
          const lie = statements[next.at]?.text ?? ""
          await (known
            ? this.thought(
                "Det här stämmer inte: ”{lie}” Tänk på det här: {clue}",
                { clue: ENTRIES[known].text, lie },
              )
            : this.thought(WRONG, { lie }))
        }
      }
    }
    /** Gives one step of help. True if it is time to pick from the apron. */
    const think = async (picking: boolean) => {
      const { at } = testimony
      const help = testimony.think()
      if (!help) return false
      const { hit, step } = help
      if (step === "answer" || (picking && hit.at === at)) return true
      await (step === "hint"
        ? this.thought(hit.hint ?? "")
        : this.thought(WRONG, { lie: statements[hit.at]?.text ?? "" }))
      return false
    }
    let picking = false
    this.setTask("Vittnesmål: {title}", "testimony", { title })
    if (!this.flags.taught) {
      this.happened("taughtTestimony")
      await this.narrate(
        "Lyssna noga. Tryck på ”Det stämmer inte!” när någon säger något som inte går ihop med det du vet.",
      )
    }
    while (!testimony.won) {
      const { at, lie, misses, spent } = testimony
      const statement = statements[at]
      if (!statement) break
      this.setTask(
        spent
          ? "Vittnesmål: {title} · {count} · redan bemött"
          : "Vittnesmål: {title} · {count}",
        "testimony",
        {
          count: `${at + 1}/${statements.length} ${"●".repeat(PATIENCE - misses)}${"○".repeat(misses)}`,
          title,
        },
      )
      this.journal.add(
        `testimony ${at + 1}/${statements.length} ${statement.who}: ${statement.text}`,
      )
      this.showLine(statement.who, this.fill(statement.text), "testimony")
      this.scene.speaker = statement.who === "gustav" ? null : statement.who
      this.lookCloser(statement.who)
      const { help } = testimony
      const lit = testimony.stuck && !help
      if (!picking) {
        const pick = await this.choose(
          ["Nästa", "Det stämmer inte!"],
          true,
          lie ? 1 : 0,
          { lit },
        )
        if (pick === 0) {
          await follow(testimony.next())
          continue
        }
        if (pick === "help") {
          picking = await think(false)
          continue
        }
      }
      picking = false
      const shown = await this.present(
        place(DISPROVE, { lie: statement.text }),
        1,
        lie?.evidence.filter((each) => this.has(each)) ?? [],
        help && help.hit === lie
          ? { lit, note: help.hit.hint, step: help.step }
          : { lit },
        this.fill(DISPROVE, { lie: statement.text }),
      )
      if (shown === "help") {
        picking = await think(true)
        continue
      }
      const [id] = shown
      if (!id) continue
      const outcome = testimony.show(id)
      if (outcome.kind === "proof") {
        await this.cutIn()
        await outcome.hit.run()
      } else if (outcome.kind === "dent") {
        sfx("tell", 0.6)
        await outcome.hit.run()
        if (!this.flags.dented) {
          this.happened("dented")
          await this.thought(
            "Det räckte inte. Jag behöver något som de inte kan bortförklara. Vi hör på resten.",
          )
        }
      } else if (outcome.kind === "said")
        await this.thought("Det har jag redan sagt, och det räckte inte.")
      else {
        sfx("womp", 0.5)
        await this.say(
          statement.who,
          REBUFFS[testimony.misses % REBUFFS.length] ?? "Jaså.",
        )
        if (outcome.kind === "lost") {
          this.happened("lostTestimony")
          this.setTask("")
          await this.thought(
            "Nu har jag haft fel tre gånger, och ingen lyssnar på mig längre. Vi får gå vidare.",
          )
          await options.lost()
          return
        }
        if (!this.flags.warned) {
          this.happened("warnedOfMisses")
          await this.thought(
            "De börjar tröttna på mig. Har jag fel tre gånger slutar de lyssna.",
          )
        }
      }
      await follow(outcome.after)
    }
    this.setTask("")
  }

  async deduce(
    prompt: string,
    first: EntryId | EntryId[],
    second: EntryId | EntryId[],
    gives: EntryId,
    hint: string,
  ) {
    const deduction = new Deduction(first, second)
    const [a, b] = deduction.halves
    await this.remember(a)
    await this.remember(b)
    for (;;) {
      this.setTask(prompt, "testimony")
      const { step, stuck } = deduction
      const picked = await this.present(
        prompt,
        2,
        [a, b].flatMap((half) => half.find((id) => this.has(id)) ?? []),
        { lit: stuck && !step, ...(step && { note: hint, step }) },
      )
      if (picked === "help") {
        deduction.think()
        continue
      }
      const result = deduction.join(picked)
      if (result === "right") break
      if (result === "none") {
        await this.thought("Jag ska välja två saker som hör ihop.")
        continue
      }
      sfx("womp", 0.5)
      await this.thought("Nej, de där två hör inte ihop.")
      if (deduction.stuck) await this.thought(hint)
    }
    this.setTask("")
    this.gain(gives, true)
    sfx("star", 0.5)
    await this.thought(ENTRIES[gives].text)
  }

  private async remember(ids: EntryId[]) {
    const [id] = ids
    if (!id || ids.some((each) => this.has(each))) return
    this.gain(id, true)
    await this.thought("Du minns: {clue}", { clue: ENTRIES[id].text })
  }

  private showLine(who: Speaker | null, text: string, kind: LineKind) {
    const dialog = $(this.root, "[data-dialog]")
    const face = $<HTMLImageElement>(dialog, "[data-face]")
    dialog.hidden = false
    dialog.dataset.kind = kind
    this.said.add({ kind, text, who })
    $(dialog, "[data-name]").textContent = this.nameOf(who, kind)
    face.hidden = !who
    if (who) {
      face.src = this.face(who)
      face.style.setProperty("--who", PEOPLE[who].color)
    }
    this.spoken = text
    dialog.classList.remove("is-asking")
    this.split()
    this.reached = 0
    this.turnTo(0)
  }

  /** Splits the line into pages that fit in the box as it is now. */
  private split() {
    const dialog = $(this.root, "[data-dialog]")
    const target = $(dialog, "[data-text]")
    const room = target.clientHeight
    this.boxSize = `${dialog.clientWidth}x${dialog.clientHeight}`
    // Letters may reach a little below the last line without being cut off.
    const fits = (part: string) => {
      target.textContent = part
      return target.scrollHeight <= room + 4
    }
    this.pages = room ? paginate(this.spoken, fits) : [this.spoken]
  }

  /** Splits the line again if the box or font changed, at the same words. */
  private refit(always = false) {
    const dialog = $(this.root, "[data-dialog]")
    const { clientHeight, clientWidth } = dialog
    if (!clientHeight) return
    if (!always && this.boxSize === `${clientWidth}x${clientHeight}`) return
    const { page, pages, reached } = this
    this.split()
    if (this.pages.join("\n") === pages.join("\n")) {
      if (!this.typing) this.stopTyping()
      return
    }
    const now = (old: number) => {
      const before = pages.slice(0, old).join(" ").length
      let end = 0
      const at = this.pages.findIndex((part) => {
        end += part.length + 1
        return end > before + 1
      })
      return at < 0 ? this.pages.length - 1 : at
    }
    const done = reached === pages.length - 1 && !this.moves.asks("tap")
    this.reached = done ? this.pages.length - 1 : now(reached)
    this.turnTo(page === pages.length - 1 && done ? this.reached : now(page))
    this.stopTyping()
  }

  private turnTo(page: number) {
    const dialog = $(this.root, "[data-dialog]")
    const target = $(dialog, "[data-text]")
    const count = this.pages.length
    const text = this.pages[page] ?? ""
    const number = $(dialog, "[data-page]")
    this.page = page
    this.reached = Math.max(this.reached, page)
    number.hidden = count < 2
    number.textContent = `${page + 1}/${count}`
    target.textContent = ""
    let index = 0
    if (this.typing) clearInterval(this.typing)
    dialog.classList.add("is-typing")
    if (this.clockwork.virtual) {
      this.stopTyping()
      return
    }
    this.typing = window.setInterval(() => {
      index += 2
      target.textContent = text.slice(0, index)
      if (index >= text.length) this.stopTyping()
    }, 28)
  }

  /** Turns to a page and shows all of it at once. */
  private showPage(page: number) {
    this.turnTo(page)
    this.stopTyping()
  }

  private stopTyping() {
    if (this.typing) clearInterval(this.typing)
    this.typing = null
    $(this.root, "[data-text]").textContent = this.pages[this.page] ?? ""
    $(this.root, "[data-dialog]").classList.remove("is-typing")
  }

  private next() {
    if (this.steam?.covers) return
    // With the answers up, a tap leafs through the line they are about.
    if (this.moves.asks("choice")) {
      if (this.pages.length > 1)
        this.showPage((this.page + 1) % this.pages.length)
      return
    }
    if (this.typing) {
      this.stopTyping()
      return
    }
    const more = this.page < this.pages.length - 1
    const reading = $(this.root, "[data-closeup]").hidden
    if (more && reading && this.moves.asks("tap")) this.turnTo(this.page + 1)
    else this.moves.answer("tap")
  }

  private async line(
    who: Speaker | null,
    text: string,
    kind: LineKind,
    about = who,
    values: Values = {},
  ) {
    const said = place(text, values)
    this.journal.add(`${who ?? kind}: ${said}`)
    this.showLine(who, this.fill(text, values), kind)
    this.scene.speaker = who && who !== "gustav" ? who : null
    this.lookCloser(about)
    if (who === "pertti") this.countWords(this.fill(text))
    this.autoplay(() => {
      this.showPage(this.pages.length - 1)
      this.next()
    }, 80)
    await this.moves.ask("tap", `${who ?? kind}: ${said}`)
    this.scene.speaker = null
  }

  /** Moves in on whoever speaks. The keeper is heard, not looked at. */
  private lookCloser(who: Speaker | null) {
    if (who !== "keeper") this.scene.closeUp = who === "gustav" ? null : who
  }

  say(who: Speaker, text: string) {
    sfx("pop", 0.4)
    return this.line(who, text, "line")
  }

  narrate(text: string) {
    return this.line(null, text, "narration")
  }

  thought(text: string, values?: Values) {
    return this.line(null, text, "thought", null, values)
  }

  radio(text: string) {
    sfx("needle", 0.4)
    return this.line(null, text, "radio")
  }

  closeLine() {
    $(this.root, "[data-dialog]").hidden = true
    this.scene.speaker = null
    this.scene.closeUp = null
    this.scene.focus(this.taskFocus)
  }

  async choose(options: string[]): Promise<number>
  async choose(
    options: string[],
    keepLine: boolean,
    auto: number,
    help: Pick<Help, "lit">,
  ): Promise<number | "help">
  async choose(
    options: string[],
    keepLine = false,
    auto = 0,
    help?: Pick<Help, "lit">,
  ) {
    if (!keepLine) this.journal.add(`choice: ${options.join(" | ")}`)
    if (keepLine) this.stopTyping()
    else this.showPage(this.pages.length - 1)
    $(this.root, "[data-dialog]").classList.add("is-asking")
    const box = $(this.root, "[data-choices]")
    box.innerHTML = options
      .map(
        (option, index) =>
          `<button class="ui-button ${index === 0 && (keepLine || options.length === 1) ? "ui-filled ui-primary" : "ui-tonal"}" type="button" data-choice="${index}">${escape(this.fill(option))}</button>`,
      )
      .join("")
    if (help)
      box.insertAdjacentHTML(
        "beforeend",
        `<button class="ui-button ui-tonal think${help.lit ? " is-lit" : ""}" type="button" data-choice="${ASKS}">${t(HELP)}</button>`,
      )
    box.dataset.count = `${options.length}`
    box.dataset.kind = keepLine ? "testimony" : ""
    this.autoplay(() => {
      this.showPage(this.pages.length - 1)
      $(box, `[data-choice="${auto}"]`).click()
    }, 120)
    for (const button of box.querySelectorAll<HTMLElement>("[data-choice]"))
      button.addEventListener("click", () => {
        const { choice } = button.dataset
        // "Next" shows the rest of a statement before it goes on.
        if (keepLine && choice === "0" && this.reached < this.pages.length - 1)
          this.showPage(this.reached + 1)
        else this.moves.answer("choice", choice)
      })
    const answer = await this.moves.ask("choice", options.join(" | "))
    sfx("click")
    box.innerHTML = ""
    if (answer === ASKS) {
      this.journal.add("> thinks it over")
      return "help"
    }
    const picked = Number(answer)
    this.journal.add(`> picks ${options[picked]}`)
    if (!keepLine) {
      this.said.add({
        kind: "choice",
        text: this.fill(options[picked] ?? ""),
        who: null,
      })
      this.closeLine()
    }
    return picked
  }

  private countWords(text: string) {
    const words = text
      .split(/\s+/)
      .filter((word) => /[\p{L}\d]/u.test(word)).length
    this.words += words
    this.showWords(true)
  }

  private showWords(bump = false) {
    const badge = $(this.root, "[data-pertti]")
    badge.hidden = false
    badge.textContent = t("Pertti: {count} ord i kväll", {
      count: this.words,
    })
    if (!bump) return
    badge.classList.remove("is-bump")
    void badge.offsetWidth
    badge.classList.add("is-bump")
  }

  walk(who: Cast, to: Point, pose: Pose = "stand", flip?: boolean) {
    if (who !== "kallfors") return this.scene.walk(who, to, pose, flip)
    const clack = window.setInterval(() => sfx("click", 0.3), 380)
    return this.scene
      .walk(who, to, pose, flip)
      .finally(() => clearInterval(clack))
  }

  async task(
    label: string,
    at: Point,
    options: { flip?: boolean; ms?: number; pose?: Pose } = {},
  ) {
    this.closeLine()
    this.taskLabel = label
    this.setTask(label)
    this.journal.add(`task: ${label}`)
    this.taskSpot = at
    this.scene.setHotspot(at)
    const keeper = this.scene.position("keeper")
    const width = this.scene.viewWidth
    const gap = keeper ? keeper.x - at.x : 0
    this.taskFocus =
      Math.abs(gap) > width * 0.4
        ? {
            x:
              Math.abs(gap) > width * 0.75
                ? at.x + Math.sign(gap) * width * 0.3
                : at.x + gap / 2,
            y: 122,
          }
        : null
    this.scene.focus(this.taskFocus)
    this.autoplay(() => this.moves.answer("task"), 200)
    await this.moves.ask("task", label)
    this.journal.add("> does the task")
    this.taskSpot = null
    this.taskFocus = null
    this.scene.setHotspot(null)
    this.scene.focus(null)
    this.setTask("")
    await this.scene.walk(
      "keeper",
      { x: at.x, y: Math.max(at.y, SPOT.deck.y) },
      options.pose ?? "work",
      options.flip,
    )
    if (options.pose !== "stand") await this.wait(options.ms ?? 700)
    this.scene.setPose("keeper", "stand")
  }

  async freeLook(label: string, button = "Gå vidare") {
    this.closeLine()
    this.taskLabel = label
    this.setTask(label, "hint")
    this.journal.add(`free look: ${label}`)
    const box = $(this.root, "[data-choices]")
    box.innerHTML = `<button class="ui-button ui-tonal" type="button" data-done></button>`
    $(box, "[data-done]").textContent = this.fill(button)
    $(box, "[data-done]").addEventListener("click", () =>
      this.moves.answer("done"),
    )
    this.autoplay(() => $(box, "[data-done]").click(), 150)
    await this.moves.ask("done", label)
    this.journal.add(`> ${button}`)
    box.innerHTML = ""
    this.setTask("")
  }

  /** Pokes the swan. It is only for fun, so it is not one of the moves. */
  private poke() {
    const squawk = SQUAWKS[this.pokes++ % SQUAWKS.length] ?? ""
    this.journal.add("> pokes the swan")
    this.bubbles = this.bubbles.filter((bubble) => {
      if (bubble.who === "gustav") bubble.element.remove()
      return bubble.who !== "gustav"
    })
    this.scene.flap()
    sfx(squawk === "HSSSS!" ? "honk" : "quack")
    this.bubble("gustav", squawk, 1300)
  }

  private touch(event: MouseEvent) {
    unlockSound()
    const game = this.root.querySelector("#ladles-game canvas")
    if (!game) return
    const rect = game.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    const poked = !this.ear && this.scene.onSwan(x, y)
    if (poked) this.poke()
    if (this.moves.asks("choice")) {
      this.journal.add("> taps the scene, but a choice is open")
      return
    }
    if (this.moves.asks("tap") || this.typing) {
      this.next()
      return
    }
    if (this.ear) return
    if (!this.moves.canLook) {
      this.journal.add("> taps the scene, but the story is busy")
      return
    }
    const pick = this.scene.pick(x, y)
    const hit = pick?.kind === "hotspot" ? "the hotspot" : pick?.id
    this.journal.add(
      `> taps ${hit ?? "nothing"} at ${Math.round(x * 100)}%,${Math.round(y * 100)}%`,
    )
    if (!pick) return
    if (pick.kind === "hotspot") {
      sfx("click")
      this.moves.answer("task")
      return
    }
    // Once there is no more to learn about him, he can be poked in peace.
    const known =
      (this.looked.get(pick.id) ?? 0) >= (this.observe[pick.id]?.length ?? 0)
    if (poked && known && !this.moves.asks("look")) return
    void this.study(pick.id)
  }

  private async study(id: Speaker) {
    const looks = this.observe[id]
    if (!looks?.length) return
    const index = this.looked.get(id) ?? 0
    const look = looks[index % looks.length]
    if (!look) return
    this.moves.did("look", id)
    this.looked.set(id, index + 1)
    const choices = $(this.root, "[data-choices]")
    choices.hidden = true
    if (look.steamy) await this.closeup(look.steamy, look.text, true)
    else await this.line(null, look.text, "narration", id)
    if (!this.gain(look.id)) sfx("click", 0.4)
    choices.hidden = false
    this.closeLine()
    if (this.moves.looked(id)) return
    this.setTask(this.taskLabel, this.moves.asks("done") ? "hint" : "task")
  }

  async lookAt(id: Speaker, label: string) {
    this.closeLine()
    this.taskLabel = label
    this.setTask(label)
    this.journal.add(`look at ${id}: ${label}`)
    if (id !== "gustav") this.scene.speaker = id
    this.autoplay(() => void this.study(id), 200)
    await this.moves.ask("look", id)
    this.setTask("")
  }

  bubble(who: Speaker, text: string, ms = 2400) {
    const element = html(`<div class="bubble" data-kind="${who}"></div>`)
    element.textContent = this.fill(text)
    $(this.root, "[data-bubbles]").append(element)
    this.bubbles.push({ element, until: this.now + ms / 1000, who })
  }

  async caption(text: string, at: Point | null, ms = 2400, kind = "sound") {
    this.journal.add(`${kind}: ${text}`)
    this.said.add({ kind: "sound", text: this.fill(text), who: null })
    for (const old of this.captions) old.element.classList.add("is-gone")
    const element = html(`<div class="caption" data-kind="${kind}"></div>`)
    element.textContent = this.fill(text)
    if (!at) {
      element.style.left = "50%"
      element.style.top = "45%"
    }
    $(this.root, "[data-captions]").append(element)
    const caption = { at, element }
    this.captions.push(caption)
    this.frameUpdate()
    await this.wait(ms)
    element.classList.add("is-gone")
    void this.clockwork.wait(600).then(() => {
      element.remove()
      this.captions = this.captions.filter((item) => item !== caption)
    })
  }

  /** A picture to look at. A `steamy` one has to be wiped before it is read. */
  async closeup(svg: string, text: string, steamy = false) {
    this.journal.add(`closeup: ${text}`)
    if (steamy) this.closeLine()
    const box = $(this.root, "[data-closeup]")
    box.innerHTML = `<div class="closeup-card">${svg}<p></p><span class="dialog-next">▼</span></div>`
    $(box, "p").textContent = this.fill(text)
    this.said.add({ kind: "narration", text: this.fill(text), who: null })
    box.hidden = false
    sfx("chime")
    if (steamy) this.cover(box)
    // A toast is behind the picture, so it waits until it can be read.
    const left = this.toastUntil - this.now
    this.toastUntil = Infinity
    this.autoplay(() => {
      this.steam?.clear(0)
      this.next()
    }, 150)
    await this.moves.ask("tap", `closeup: ${text}`)
    this.steam = null
    this.toastUntil = this.now + left
    box.hidden = true
  }

  private cover(box: HTMLElement) {
    const card = $(box, ".closeup-card")
    const picture = $<SVGSVGElement>(card, "svg")
    const { height, width } = picture.viewBox.baseVal
    card.classList.add("is-steamy")
    const steam = new Steam(height / width, () => {
      card.classList.remove("is-steamy")
      sfx("sparkle", 0.4)
    })
    this.steam = steam
    const pane = document.createElement("div")
    pane.className = "steam-pane"
    picture.replaceWith(pane)
    pane.append(picture, steam.canvas)
    const wipe = html(
      `<div class="steam-wipe"><span>${t("Gnugga bort imman")}</span><button class="ui-button ui-tonal" type="button">${t("Torka av")}</button></div>`,
    )
    wipe.addEventListener("click", (event) => {
      event.stopPropagation()
      if (!(event.target as HTMLElement).closest("button")) return
      steam.clear()
      card.classList.remove("is-steamy")
    })
    card.append(wipe)
  }

  /** Has the player throw a ladle of water on the stones. */
  async throwWater(sound: "megaSteam" | "steam" = "steam") {
    this.closeLine()
    this.setTask("Svep uppåt för att kasta på")
    this.journal.add("throw water")
    const box = $(this.root, "[data-choices]")
    box.innerHTML = `<button class="ui-button ui-filled ui-primary" type="button" data-throw>${t("Kasta på")}</button>`
    const toss = (force = 1) => this.moves.answer("task", `${force}`)
    $(box, "[data-throw]").addEventListener("click", () => toss())
    const ladle = new Ladle(
      $(this.root, "[data-view]"),
      this.picture("ladle"),
      toss,
    )
    this.autoplay(toss, 200)
    const force = Number(await this.moves.ask("task", "throw water")) || 1
    this.journal.add(`> throws ${force}`)
    ladle.close()
    box.innerHTML = ""
    this.setTask("")
    const at = this.scene.position("keeper")
    this.scene.cast("keeper", SPOT.stove, "work", true)
    this.sound(sound, force > 1 ? 1.3 : 1)
    if (force > 1) this.scene.puff(2)
    await this.wait(700)
    if (at) this.scene.cast("keeper", at)
  }

  /** Begins or stops listening in the dark. */
  listen(on: boolean) {
    this.ear?.close()
    this.ear = null
    if (!on) {
      this.setTask("")
      return
    }
    this.setTask("Dra genom mörkret för att höra bättre", "hint")
    this.ear = new Ear(
      $(this.root, "[data-ear]"),
      $(this.root, "[data-touch]"),
      ({ id }) => {
        if (this.clockwork.virtual || this.caught) return
        this.moves.did("hear", id)
        this.catchSound(id)
      },
    )
  }

  private catchSound(id: EntryId) {
    this.caught = true
    this.ear?.catch(id)
    sfx("sparkle", 0.3)
    const text = this.fill(ENTRIES[id].text)
    this.said.add({ kind: "sound", text, who: null })
    this.gain(id, true)
  }

  /**
   * Something heard in the dark. It comes through in the end even to those who
   * listen somewhere else. Of what is `faint`, only one can be caught.
   */
  async hear(
    text: string,
    at: Place,
    {
      faint = [],
      kind = "sound",
      ms = 3000,
    }: {
      faint?: Faint[]
      kind?: string
      ms?: number
    } = {},
  ) {
    this.journal.add(`${kind}: ${text}`)
    this.caught = false
    this.ear?.begin(at, this.fill(text), kind, faint)
    await this.wait(ms * 0.55)
    this.ear?.clear()
    this.said.add({ kind: "sound", text: this.fill(text), who: null })
    await this.wait(ms * 0.45)
    if (this.caught) await this.wait(1800)
    this.ear?.hushed()
  }

  async title(lines: string[], tap = "Tryck för att fortsätta", kind = "") {
    this.journal.add(`title: ${lines.join(" / ")}`)
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `<div class="title-card" data-kind="${kind}">${lines
      .map((_, index) => `<p data-line="${index}"></p>`)
      .join("")}${
      kind === "cover"
        ? `<div class="menu-actions"><button class="ui-button ui-filled ui-primary" type="button">${escape(t(tap))}</button>${languageButton(true)}</div>`
        : `<small>${escape(t(tap))}</small>`
    }</div>`
    lines.forEach((line, index) => {
      $(screen, `[data-line="${index}"]`).textContent = this.fill(line)
    })
    screen.hidden = false
    const go = (event: Event) => {
      if ((event.target as Element).closest("[data-language]")) return
      unlockSound()
      this.moves.answer("title")
    }
    screen.addEventListener("click", go)
    this.autoplay(() => screen.click(), 150)
    await this.moves.ask("title", lines.join(" / "))
    screen.removeEventListener("click", go)
    screen.hidden = true
  }

  chapterCard(name: string, title: string, time: string) {
    return this.title([name, title, time], "Tryck för att börja", "chapter")
  }

  async startMenu(chapterName: string, before: string[]) {
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <div class="title-card" data-kind="menu">
        <p>${t(GAME_TITLE)}</p>
        <p>${escape(t("Ett mord på Hornstulls Bad & Bastu"))}</p>
        <div class="menu-recap"><b>${t("Det här har hänt")}</b></div>
        <div class="menu-actions">
          <button class="ui-button ui-filled ui-primary" type="button" data-go="continue"></button>
          <button class="ui-button ui-tonal" type="button" data-go="restart">${t("Börja från början")}</button>
          ${canInstall() ? `<button class="ui-button ui-tonal" type="button" data-install>${t("Lägg till på hemskärmen")}</button>` : ""}
          <div class="menu-asides">
            ${languageButton(true)}
            <button class="ui-button ui-text ui-small copy-log" type="button" data-copy-log>${t("Kopiera logg")}</button>
          </div>
        </div>
      </div>`
    $(screen, '[data-go="continue"]').textContent = t("Fortsätt: {chapter}", {
      chapter: chapterName,
    })
    for (const line of before) {
      const p = document.createElement("p")
      p.textContent = t(line)
      $(screen, ".menu-recap").append(p)
    }
    screen.hidden = false
    this.autoplay(() => $(screen, '[data-go="continue"]').click(), 150)
    const choice = await new Promise<string>((resolve) =>
      screen.addEventListener("click", (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>(
          "[data-go]",
        )
        if (!button) return
        unlockSound()
        resolve(button.dataset.go ?? "")
      }),
    )
    screen.hidden = true
    return choice
  }

  async askName() {
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <form class="name-card">
        <p>${escape(t("Du är badmästare på Hornstulls Bad & Bastu. Du ser till att kaminen är varm, att vattnet är kallt och att alla följer reglerna."))}</p>
        <p>${t("Det är aldrig någon som frågar vad du heter.")}</p>
        <div class="ui-field">
          <label class="ui-label" for="keeper-name">${t("Vad heter du?")}</label>
          <span class="ui-field-container">
            <input id="keeper-name" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="${t("Ditt namn")}" required>
          </span>
        </div>
        <button class="ui-button ui-filled ui-primary" type="submit">${t("Det är jag")}</button>
      </form>`
    screen.hidden = false
    const form = $<HTMLFormElement>(screen, "form")
    const input = $<HTMLInputElement>(screen, "input")
    input.focus()
    if (this.auto) input.value = "Saga"
    this.autoplay(() => form.requestSubmit(), 100)
    form.addEventListener("submit", (event) => {
      event.preventDefault()
      const value = input.value.trim()
      if (value) this.moves.answer("name", value)
    })
    const name = await this.moves.ask("name", "name")
    input.blur()
    screen.hidden = true
    this.name = name
    return name
  }

  end(result: Ending, lines: string[]) {
    this.journal.add(`end: ${result}`)
    const seen = saves.see(result)
    const marks = saves.crossroads()
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <div class="end-card">
        <header class="sheet-head">
          <h1 data-heading></h1>
        </header>
        <div class="sheet-body">
          <p class="end-seen" data-seen></p>
          <div class="end-lines" data-lines></div>
          <h2>${t("Vägskälen")}</h2>
          <div class="end-roads" data-roads></div>
          <h2>${t("Förklädet")} <small data-count></small></h2>
          <div data-book></div>
          <p class="end-note">${t("Det här är en prototyp. Berätta för Claude vilken väg du tog, vem du misstänkte och var det blev segt.")}</p>
        </div>
        <footer class="sheet-foot">
          <button class="ui-button ui-filled ui-primary" type="button" data-again>${t("Börja om från början")}</button>
          <button class="ui-button ui-text ui-small copy-log" type="button" data-report>${t("Något är fel")}</button>
          <button class="ui-button ui-text ui-small copy-log" type="button" data-copy-log>${t("Kopiera logg")}</button>
        </footer>
      </div>`
    $(screen, "[data-heading]").textContent = t(ENDINGS[result])
    $(screen, "[data-seen]").textContent = t(
      "Du har sett {seen} av {all} slut.",
      { all: Object.keys(ENDINGS).length, seen: seen.length },
    )
    for (const line of lines) {
      const p = document.createElement("p")
      p.textContent = this.fill(line)
      $(screen, "[data-lines]").append(p)
    }
    $(screen, "[data-count]").textContent = t("{count} av {all}", {
      all: Object.keys(ENTRIES).length,
      count: this.book.length,
    })
    this.showBook(screen)
    screen.hidden = false
    $(screen, "[data-again]").addEventListener("click", () => {
      saves.forget()
      location.href = location.pathname
    })
    return new Promise<Crossroad>((resolve) => {
      for (const at of CROSSROADS) {
        const row = document.createElement("p")
        row.textContent = t(crossroadText(at, this.flags))
        const mark = marks[at]
        if (mark) {
          const button = document.createElement("button")
          button.className = "ui-button ui-tonal"
          button.dataset.back = at
          button.type = "button"
          button.textContent = t("Gå tillbaka hit")
          button.addEventListener("click", () => {
            screen.hidden = true
            screen.innerHTML = ""
            this.restore(mark)
            resolve(at)
          })
          row.append(button)
        }
        $(screen, "[data-roads]").append(row)
      }
    })
  }
}
