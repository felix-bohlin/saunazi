import {
  CROSSROADS,
  crossroadText,
  ENDINGS,
  isCrossroad,
  type Crossroad,
  type Ending,
} from "./paths.ts"
import type Phaser from "phaser"
import { Clock } from "./clock.ts"
import { ICONS } from "./icons.ts"
import { Journal } from "./journal.ts"
import { faceCrop } from "./people.ts"
import {
  CHAPTERS,
  ENTRIES,
  KINDS,
  type Chapter,
  type EntryId,
  type Kind,
} from "./notebook.ts"
import {
  ATLAS,
  SPOT,
  type Cast,
  type LadlesScene,
  type Point,
  type Pose,
} from "./scene.ts"
import {
  hush,
  sfx,
  siren,
  slam,
  toggleMuted,
  unlockSound,
  type Sound,
} from "./sound.ts"
import {
  decode,
  encode,
  fingerprint,
  LONGEST,
  writeRuns,
  type Move,
  type MoveKind,
  type Run,
} from "./tape.ts"

export type Speaker = Cast | "gustav"

export type Observation = { id: EntryId; text: string }

export type Statement = { text: string; who: Speaker }

export type Hit = {
  at: number
  evidence: EntryId[]
  final?: boolean
  run: () => Promise<void>
}

type Dark = "black" | "blackout" | "city" | "lamp" | "none"

type LineKind = "line" | "narration" | "radio" | "testimony" | "thought"

type Person = { color: string; frame: string; name: string }

type Gate = { answer: (value: string) => void; mark: string; prompt: string }

/** Called with the screen as it was just before a move, or after the last. */
export type OnStep = (step: {
  index: number
  kind: MoveKind | "now"
  prompt: string
  value: string
}) => Promise<void>

export const NOBODY = "Badmästarn"

const SAVE = "ladles-save"
const PAST = "ladles-past"
const SEEN = "ladles-endings"
const MARKS = "ladles-crossroads"
const PATIENCE = 3

const read = <T>(key: string, fallback: T) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    return
  }
}

const PEOPLE: Record<Speaker, Person> = {
  agda: { color: "#3d5a9a", frame: "agda_stand", name: "Agda" },
  andreas: { color: "#c8a040", frame: "andreas_stand", name: "Andreas" },
  gustav: { color: "#c9c6bd", frame: "swan_0", name: "Gustav" },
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

const FILTERS = ["all", "deduction", "item", "note", "dark"] as const

const SHORT: Record<Kind, string> = {
  dark: "Mörkret",
  deduction: "Slutsatser",
  item: "Föremål",
  note: "Det du vet",
}

const HOURS: Record<Chapter, string> = {
  ch1: "23:00",
  ch2: "00:00",
  ch3: "01:00",
  ch4: "02:00",
  ch5: "03:00",
  ch6: "05:00",
  dawn: "06:00",
  epilogue: "Epilog",
  prologue: "Torsdag",
}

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
    <div class="ladles-date"><small data-date>Tors 25 nov 1943</small><b data-clock>16:00</b></div>
    <div class="ladles-status">
      <span class="ladles-pertti" data-pertti hidden></span>
      <span class="ladles-heat" data-heat hidden><small>Värme</small><i></i><i></i><i></i><i></i><i></i></span>
    </div>
    <button class="ui-button ui-tonal ladles-apron" type="button" data-apron aria-label="Förklädet, 0 saker" title="Förklädet">${ICONS.journal}<span data-apron-count>0</span></button>
    <button class="ui-button ui-text ladles-mute" type="button" data-mute aria-label="Ljud" aria-pressed="true" title="Ljud på">${ICONS.soundOn}${ICONS.soundOff}</button>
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
    <button class="ui-button ui-tonal ui-small ladles-wrong" type="button" data-report aria-label="Något är fel här">Fel?</button>
    <div class="ladles-closeup" data-closeup hidden></div>
    <div class="ladles-toast" data-toast hidden></div>
  </main>
  <footer class="ladles-panel" data-panel>
    <div class="dialog" data-dialog hidden>
      <img class="dialog-face" alt="" data-face>
      <div class="dialog-body">
        <b class="dialog-name" data-name></b>
        <p class="dialog-text" data-text></p>
      </div>
      <span class="dialog-next" aria-hidden="true">▼</span>
    </div>
    <div class="choices" data-choices></div>
  </footer>
  <div class="ladles-sheet" data-sheet hidden></div>
  <div class="ladles-cutin" data-cutin hidden><b></b></div>
  <div class="ladles-screen" data-screen hidden></div>
  <div class="ladles-report" data-note hidden></div>
</div>`

type Bubble = { element: HTMLElement; until: number; who: Speaker }
type Caption = { at: Point | null; element: HTMLElement }

export class Story {
  auto = false
  book: EntryId[] = []
  chapter: Chapter = "prologue"
  flags: Record<string, number> = {}
  readonly journal = new Journal()
  name = NOBODY
  observe: Partial<Record<Speaker, Observation[]>> = {}
  speed = 1
  private readonly root: HTMLElement
  private readonly scene: LadlesScene
  private textures: Phaser.Textures.TextureManager | null = null
  private bubbles: Bubble[] = []
  private captions: Caption[] = []
  private faces = new Map<string, string>()
  private typing: number | null = null
  private full = ""
  private taskSpot: Point | null = null
  private taskBusy = false
  private words = 0
  private now = 0
  private looked = new Map<Speaker, number>()
  private lookWait: { id: Speaker; resolve: () => void } | null = null
  private drag: { panning: boolean; x: number } | null = null
  private taskLabel = ""
  private taskFocus: Point | null = null
  private toastUntil = 0
  private readonly clockwork: Clock
  private gates = new Map<MoveKind, Gate>()
  private run: Run | null = null
  private moves: string[] = []
  private past: Run[] = []
  private replaying: Move[] = []
  private lastMove = 0
  /** Set by the replay tool to look at every step. */
  onStep: OnStep | null = null

  constructor(root: HTMLElement, scene: LadlesScene) {
    this.root = root
    this.scene = scene
    this.clockwork = new Clock((dt) => {
      this.now += dt
      return scene.advance(dt)
    })
    $(root, "[data-mute]").addEventListener("click", (event) => {
      const button = event.currentTarget as HTMLElement
      const muted = toggleMuted()
      button.setAttribute("aria-pressed", String(!muted))
      button.title = muted ? "Ljud av" : "Ljud på"
    })
    const touch = $(root, "[data-touch]")
    touch.addEventListener("pointerdown", (event) => {
      this.drag = { panning: false, x: event.clientX }
    })
    touch.addEventListener("pointermove", (event) => {
      const drag = this.drag
      if (!drag || this.asks("tap") || this.asks("choice")) return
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
        this.record("pan", "", `${Math.round(this.scene.pan)}`)
    })
    $(root, "[data-apron]").addEventListener("click", () => this.sheet())
    $(root, "[data-panel]").addEventListener("click", (event) => {
      if (!(event.target as HTMLElement).closest("[data-choice]")) this.next()
    })
    $(root, "[data-closeup]").addEventListener("click", () => this.next())
    root.addEventListener("click", (event) => {
      const target = event.target as HTMLElement
      if (target.closest("[data-report]")) this.report()
      const button = target.closest<HTMLElement>("[data-copy-log]")
      if (button) void this.journal.copy(this.snapshot(), this.tape(), button)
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
    const picking = $(this.root, "[data-sheet]").dataset.picking
    return {
      book: this.book,
      busy: this.taskBusy,
      chapter: this.chapter,
      clock: $(this.root, "[data-clock]").textContent,
      flags: this.flags,
      task: $(this.root, "[data-task]").textContent,
      waitingFor: picking
        ? "evidence"
        : this.asks("choice")
          ? "choice"
          : this.asks("tap")
            ? "tap to continue"
            : this.asks("task")
              ? "task"
              : this.lookWait
                ? `look at ${this.lookWait.id}`
                : this.asks("done")
                  ? "free look"
                  : "the story",
      words: this.words,
    }
  }

  fill(text: string) {
    return text
      .replaceAll("{name}", this.name)
      .replaceAll("{NAME}", this.name.toUpperCase())
  }

  has(id: EntryId) {
    return this.book.includes(id)
  }

  private asks(kind: MoveKind) {
    return this.gates.has(kind)
  }

  /** Waits for the player. Every way the story can wait goes through here. */
  private ask(kind: MoveKind, prompt: string) {
    return new Promise<string>((resolve) => {
      const asked = fingerprint(prompt)
      this.gates.set(kind, {
        answer: (value) => {
          this.gates.delete(kind)
          this.record(kind, asked, value)
          resolve(value)
        },
        mark: asked,
        prompt,
      })
    })
  }

  private answer(kind: MoveKind, value = "") {
    this.gates.get(kind)?.answer(value)
  }

  private autoplay(act: () => void, ms: number) {
    if (this.auto && !this.clockwork.virtual) setTimeout(act, ms)
  }

  private get idle() {
    return Math.min(LONGEST, (performance.now() - this.lastMove) / 100)
  }

  private record(
    kind: MoveKind,
    asked: string,
    value: string,
    at = performance.now(),
  ) {
    if (this.clockwork.virtual) return
    const after = (at - this.lastMove) / 100
    this.moves.push(encode({ after, kind, mark: asked, value }))
    this.lastMove = Math.max(this.lastMove, at)
    this.keep()
  }

  /** Lets the player say what is wrong, marked at the moment they asked to. */
  private report() {
    const box = $(this.root, "[data-note]")
    if (!box.hidden) return
    const at = performance.now()
    box.innerHTML = `
      <form class="name-card">
        <div class="ui-field">
          <label class="ui-label" for="wrong-note">Vad är fel här?</label>
          <span class="ui-field-container">
            <textarea id="wrong-note" rows="3" maxlength="500" placeholder="En bugg, en rad som inte sitter, något som känns segt …" required></textarea>
          </span>
        </div>
        <div class="report-foot">
          <button class="ui-button ui-filled ui-primary" type="submit" data-save>Spara</button>
          <button class="ui-button ui-tonal" type="button" data-drop>Avbryt</button>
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
      this.record("note", "", text, at)
      this.journal.add(`** NOTE: ${text}`)
      input.blur()
      box.innerHTML = `
        <div class="name-card">
          <p>Sparat i loggen. Fortsätt spela, eller kopiera loggen och klistra in den hos Claude.</p>
          <div class="report-foot">
            <button class="ui-button ui-filled ui-primary" type="button" data-drop>Fortsätt spela</button>
            <button class="ui-button ui-tonal" type="button" data-copy-log>Kopiera logg</button>
          </div>
        </div>`
      $(box, "[data-drop]").addEventListener("click", () => {
        box.hidden = true
      })
    })
  }

  private keep() {
    if (!this.run) return
    this.run.moves = this.moves.join(" ")
    write(SAVE, this.run)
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
    write(MARKS, { ...Story.marks(), [at]: this.progress() })
  }

  static marks() {
    return read<Partial<Record<Crossroad, Run>>>(MARKS, {})
  }

  private tape() {
    const run = this.run && { ...this.run, idle: Math.round(this.idle) }
    return writeRuns([...this.past, ...(run ? [run] : [])])
  }

  /** Begins a chapter, or picks up the moves of one that was restored. */
  save(chapter: Chapter, from?: string) {
    this.journal.add(`== ${chapter}`)
    if (this.run && this.run.chapter !== chapter) {
      this.past.push({ ...this.run, moves: this.moves.join(" ") })
      write(PAST, this.past)
    }
    this.chapter = chapter
    // A copy, since the book and flags change as the chapter goes on.
    this.run = structuredClone({
      ...this.progress(),
      ...(from ? { from } : {}),
    })
    if (isCrossroad(chapter)) this.mark(chapter)
    this.moves = []
    this.lastMove = performance.now()
    const moves = this.replaying
    this.replaying = []
    if (this.clockwork.virtual) return
    if (moves.length > 0 || this.onStep) void this.catchUp(moves)
    else this.keep()
  }

  private fits(move: Move) {
    if (move.kind === "pan" || move.kind === "note") return true
    if (move.kind === "look")
      return (
        !this.taskBusy &&
        (this.asks("task") || this.asks("done") || !!this.lookWait)
      )
    return this.asks(move.kind)
  }

  /** Plays old moves at once, through the same story, to get back to a spot. */
  private async catchUp(moves: Move[], idle = this.restoredIdle) {
    const clock = this.clockwork
    this.scene.frozen = true
    this.journal.quiet = true
    this.root.classList.toggle("is-catching-up", !this.onStep)
    hush(true)
    const started = clock.start()
    let last = clock.now()
    let index = 0
    let lost = ""
    try {
      await started
      for (const move of moves) {
        const there = await clock.until(
          () => this.fits(move),
          last + move.after * 100,
        )
        const gate = this.gates.get(move.kind)
        if (!there || (gate && gate.mark !== move.mark)) {
          lost = `${move.kind} ${move.value}`
          break
        }
        await this.onStep?.({
          index,
          kind: move.kind,
          prompt: gate?.prompt ?? "",
          value: move.value,
        })
        last = clock.now()
        if (move.kind === "look") void this.study(move.value as Speaker)
        else if (move.kind === "pan") this.scene.panTo(Number(move.value))
        else if (move.kind !== "note") this.answer(move.kind, move.value)
        this.moves.push(encode(move))
        index++
        await clock.settle()
      }
      if (this.onStep) {
        if (!lost) await clock.until(() => true, last + idle * 100)
        await this.onStep({
          index,
          kind: "now",
          prompt: lost && `lost: the story has changed before "${lost}"`,
          value: "",
        })
      }
    } finally {
      this.stopTyping()
      clock.stop()
      this.scene.frozen = false
      this.journal.quiet = false
      hush(false)
      this.root.classList.remove("is-catching-up")
      this.lastMove = performance.now()
      this.keep()
    }
    this.journal.add(
      lost
        ? `-- resumed at move ${index} of ${moves.length}: the story has changed before "${lost}"`
        : `-- resumed at move ${index}`,
    )
  }

  static saved() {
    const saved = read<Run | null>(SAVE, null)
    return saved && CHAPTERS.includes(saved.chapter) ? saved : null
  }

  static forget() {
    try {
      localStorage.removeItem(SAVE)
      localStorage.removeItem(PAST)
    } catch {
      return
    }
  }

  private restoredIdle = 0

  /** Puts a chapter's beginning back. Its moves follow once it is played. */
  restore(saved: Omit<Run, "chapter" | "words"> & { words?: number }) {
    this.book = saved.book.filter((id) => id in ENTRIES)
    this.flags = { ...saved.flags }
    this.looked = new Map(
      Object.entries(saved.looked ?? {}) as [Speaker, number][],
    )
    this.name = saved.name
    this.words = saved.words ?? 0
    this.restoredIdle = saved.idle ?? 0
    this.past = read<Run[]>(PAST, [])
    try {
      this.replaying = decode(saved.moves ?? "")
    } catch (error) {
      this.journal.add(`-- cannot resume: ${String(error)}`)
    }
    this.updateCount()
    $(this.root, "[data-pertti]").hidden = !this.words
    if (this.words) this.showWords()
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
    if (!this.clockwork.virtual) this.now += seconds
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
    edge.hidden = !off || this.asks("tap")
    if (point && off) {
      edge.dataset.side = point.x < 0 ? "left" : "right"
      edge.textContent = point.x < 0 ? "◀" : "▶"
    }
  }

  clock(time: string) {
    $(this.root, "[data-clock]").textContent = time
  }

  date(text: string) {
    $(this.root, "[data-date]").textContent = text
  }

  async ticking(from: string, to: string, ms = 1000) {
    const [h, m] = from.split(":").map(Number) as [number, number]
    const [h2, m2] = to.split(":").map(Number) as [number, number]
    for (let minute = h * 60 + m; minute <= h2 * 60 + m2; minute++) {
      const hour = Math.floor(minute / 60) % 24
      this.clock(`${hour}:${`${minute % 60}`.padStart(2, "0")}`)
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

  sound(name: Sound, amount = 1) {
    sfx(name, amount)
    if (name === "steam") this.scene.puff(1)
    if (name === "megaSteam") this.scene.puff(2)
  }

  siren(seconds = 6, steady = false) {
    siren(seconds, steady)
  }

  wait(ms: number) {
    return this.clockwork.wait(ms / this.speed)
  }

  remove(id: Cast) {
    this.scene.remove(id)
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
      `Förklädet, ${count} ${count === 1 ? "sak" : "saker"}`,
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
    $(toast, "small").textContent = label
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

  private setTask(label: string, kind = "task") {
    const task = $(this.root, "[data-task]")
    task.textContent = this.fill(label)
    task.dataset.kind = kind
  }

  private groups(ids: EntryId[], filter: Kind | "all") {
    const order: Kind[] = ["deduction", "item", "dark", "note"]
    const newest = (a: EntryId, b: EntryId) => ids.indexOf(b) - ids.indexOf(a)
    return order
      .filter((kind) => filter === "all" || filter === kind)
      .flatMap((kind) => {
        const of = ids.filter((id) => ENTRIES[id].kind === kind)
        if (kind === "dark")
          return [
            {
              ids: of.toSorted((a, b) =>
                ENTRIES[a].text.localeCompare(ENTRIES[b].text),
              ),
              label: KINDS[kind],
            },
          ]
        if (kind !== "note")
          return [{ ids: of.toSorted(newest), label: KINDS[kind] }]
        return CHAPTERS.toReversed().map((chapter) => ({
          ids: of
            .filter((id) => ENTRIES[id].chapter === chapter)
            .toSorted(newest),
          label: `${KINDS.note} · ${HOURS[chapter]}`,
        }))
      })
      .filter((group) => group.ids.length > 0)
  }

  private renderBook(
    card: HTMLElement,
    picked: EntryId[] | null,
    filter: Kind | "all" = "all",
  ) {
    const list = $(card, "[data-book]")
    const chips = card.querySelector<HTMLElement>("[data-filter]")
    list.innerHTML = ""
    list.classList.add("book")
    if (chips) {
      chips.innerHTML = ""
      chips.hidden = this.book.length <= 6
      const counts = new Map<Kind | "all", number>([["all", this.book.length]])
      for (const id of this.book)
        counts.set(ENTRIES[id].kind, (counts.get(ENTRIES[id].kind) ?? 0) + 1)
      for (const kind of FILTERS) {
        const count = counts.get(kind)
        if (!count) continue
        const chip = document.createElement("button")
        chip.type = "button"
        chip.className = "ui-chip"
        chip.setAttribute("aria-pressed", `${kind === filter}`)
        chip.textContent = `${kind === "all" ? "Allt" : SHORT[kind]} ${count}`
        chip.addEventListener("click", () => {
          sfx("click", 0.3)
          this.renderBook(card, picked, kind)
          card.querySelector(".sheet-body")?.scrollTo({ top: 0 })
        })
        chips.append(chip)
      }
    }
    if (this.book.length === 0) {
      const empty = document.createElement("p")
      empty.className = "book-empty"
      empty.textContent =
        "Här är det tomt än så länge. Tryck på någon för att titta närmare på dem."
      list.append(empty)
    }
    for (const group of this.groups(this.book, filter)) {
      const heading = document.createElement("h3")
      heading.textContent = group.label
      list.append(heading)
      for (const id of group.ids) {
        const item = document.createElement(picked ? "button" : "p")
        item.className = "book-entry"
        item.dataset.kind = ENTRIES[id].kind
        item.dataset.entry = id
        if (picked && item instanceof HTMLButtonElement) {
          item.type = "button"
          item.setAttribute("aria-pressed", `${picked.includes(id)}`)
        }
        item.textContent = this.fill(ENTRIES[id].text)
        list.append(item)
      }
    }
  }

  private sheet() {
    const sheet = $(this.root, "[data-sheet]")
    if (!sheet.hidden) {
      if (!sheet.dataset.picking) sheet.hidden = true
      return
    }
    sheet.innerHTML = `
      <div class="sheet-card">
        <header class="sheet-head">
          <h2>Förklädet</h2>
          <div class="book-filter" data-filter></div>
        </header>
        <div class="sheet-body"><div data-book></div></div>
        <footer class="sheet-foot">
          <button class="ui-button ui-tonal" type="button" data-close>Stäng</button>
          <button class="ui-button ui-text ui-small copy-log" type="button" data-copy-log>Kopiera logg</button>
        </footer>
      </div>`
    this.renderBook($(sheet, ".sheet-card"), null)
    delete sheet.dataset.picking
    sheet.hidden = false
    this.journal.add("> opens the apron")
    $(sheet, "[data-close]").addEventListener("click", () => {
      sheet.hidden = true
    })
  }

  async present(prompt: string, count = 1, expected: EntryId[] = []) {
    const sheet = $(this.root, "[data-sheet]")
    sheet.dataset.picking = "true"
    this.journal.add(`evidence (${count}): ${prompt}`)
    sheet.innerHTML = `
      <div class="sheet-card is-picking">
        <header class="sheet-head">
          <h2 data-prompt></h2>
          <div class="book-filter" data-filter></div>
        </header>
        <div class="sheet-body"><div data-book></div></div>
        <footer class="sheet-foot sheet-actions">
          <button class="ui-button ui-filled ui-primary" type="button" data-show disabled></button>
          <button class="ui-button ui-tonal" type="button" data-cancel>Inte än</button>
          <button class="ui-button ui-text ui-small copy-log" type="button" data-report>Något är fel</button>
        </footer>
      </div>`
    $(sheet, "[data-prompt]").textContent = this.fill(prompt)
    const show = $<HTMLButtonElement>(sheet, "[data-show]")
    show.textContent = count === 2 ? "Lägg ihop" : "Visa"
    const picked: EntryId[] = []
    this.renderBook($(sheet, ".sheet-card"), picked)
    sheet.hidden = false
    const book = $(sheet, "[data-book]")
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
      book.querySelectorAll<HTMLElement>("[data-entry]").forEach((entry) => {
        entry.setAttribute(
          "aria-pressed",
          `${picked.includes(entry.dataset.entry as EntryId)}`,
        )
      })
      show.disabled = picked.length !== count
      sfx("click", 0.4)
    })
    this.autoplay(() => {
      picked.splice(0, picked.length, ...expected.slice(0, count))
      show.disabled = false
      show.click()
    }, 120)
    show.addEventListener("click", () =>
      this.answer("evidence", picked.join("+")),
    )
    $(sheet, "[data-cancel]").addEventListener("click", () =>
      this.answer("evidence"),
    )
    const shown = await this.ask("evidence", prompt)
    const result = shown.split("+").filter(Boolean) as EntryId[]
    sheet.hidden = true
    delete sheet.dataset.picking
    this.journal.add(`> shows ${result.join(" + ") || "nothing"}`)
    return result
  }

  async cutIn(text = "NU LJUGER DU!", kind = "objection") {
    const cut = $(this.root, "[data-cutin]")
    cut.dataset.kind = kind
    $(cut, "b").textContent = text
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
    const need = options.need ?? hits.filter((hit) => hit.final).length
    for (const hit of hits.filter((item) => item.final))
      await this.remember(hit.evidence)
    const done = new Set<Hit>()
    let index = 0
    let found = 0
    let misses = 0
    let stuck = 0
    const nudge = async () => {
      stuck++
      const next = hits.find((item) => item.final && !done.has(item))
      const line = next && statements[next.at]
      if (!next || !line) return
      if (stuck === 2) {
        await options.hint()
        return
      }
      if (stuck < 3) return
      const known = next.evidence.find((id) => this.book.includes(id))
      const lead = `Det här stämmer inte: ”${this.fill(line.text)}”`
      await this.thought(
        stuck > 3 && known
          ? `${lead} Tänk på det här: ${this.fill(ENTRIES[known].text)}`
          : lead,
      )
    }
    const advance = async () => {
      index = (index + 1) % statements.length
      if (index > 0) return
      await this.narrate("Vi tar det från början igen.")
      await nudge()
    }
    this.setTask(`Vittnesmål: ${title}`, "testimony")
    if (!this.flags.taught) {
      this.flags.taught = 1
      await this.narrate(
        "Lyssna noga. Tryck på ”Det stämmer inte!” när någon säger något som inte går ihop med det du vet.",
      )
    }
    while (found < need) {
      const statement = statements[index]
      if (!statement) break
      const here = hits.filter((item) => item.at === index)
      const spent = here.length > 0 && here.every((item) => done.has(item))
      this.setTask(
        `Vittnesmål: ${title} · ${index + 1}/${statements.length} ${"●".repeat(PATIENCE - misses)}${"○".repeat(misses)}${spent ? " · redan bemött" : ""}`,
        "testimony",
      )
      this.journal.add(
        `testimony ${index + 1}/${statements.length} ${statement.who}: ${statement.text}`,
      )
      this.showLine(statement.who, this.fill(statement.text), "testimony")
      this.scene.speaker = statement.who === "gustav" ? null : statement.who
      const lie = here.find((item) => item.final && !done.has(item))
      const pick = await this.choose(
        ["Nästa", "Det stämmer inte!"],
        true,
        lie ? 1 : 0,
      )
      if (pick === 0) {
        await advance()
        continue
      }
      const [id] = await this.present(
        `Vad motbevisar det här: ”${statement.text}”`,
        1,
        lie?.evidence.filter((each) => this.has(each)),
      )
      if (!id) continue
      const hit = hits.find(
        (item) =>
          item.at === index && item.evidence.includes(id) && !done.has(item),
      )
      if (hit) {
        done.add(hit)
        if (hit.final) {
          found++
          stuck = 0
          await this.cutIn()
        } else sfx("tell", 0.6)
        await hit.run()
        if (!hit.final && !this.flags.dented) {
          this.flags.dented = 1
          await this.thought(
            "Det räckte inte. Jag behöver något som de inte kan bortförklara. Vi hör på resten.",
          )
        }
        if (found < need) await advance()
        continue
      }
      if (here.some((item) => done.has(item) && item.evidence.includes(id))) {
        await this.thought("Det har jag redan sagt, och det räckte inte.")
        await nudge()
        await advance()
        continue
      }
      misses++
      sfx("womp", 0.5)
      await this.say(statement.who, REBUFFS[misses % REBUFFS.length] ?? "Jaså.")
      if (misses === PATIENCE) {
        this.flags.doubt = (this.flags.doubt ?? 0) + 1
        this.setTask("")
        await this.thought(
          "Nu har jag haft fel tre gånger, och ingen lyssnar på mig längre. Vi får gå vidare.",
        )
        await options.lost()
        return
      }
      if (!this.flags.warned) {
        this.flags.warned = 1
        await this.thought(
          "De börjar tröttna på mig. Har jag fel tre gånger slutar de lyssna.",
        )
      }
      await nudge()
    }
    this.setTask("")
  }

  async deduce(
    prompt: string,
    first: EntryId | EntryId[],
    second: EntryId | EntryId[],
    gives: EntryId,
    hint?: string,
  ) {
    const a = [first].flat()
    const b = [second].flat()
    await this.remember(a)
    await this.remember(b)
    let misses = 0
    for (;;) {
      this.setTask(prompt, "testimony")
      const picked = await this.present(prompt, 2, [a[0], b[0]] as EntryId[])
      const [x, y] = picked
      if (
        x &&
        y &&
        ((a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x)))
      )
        break
      if (picked.length === 0) {
        await this.thought("Tänk efter. Jag ska välja två saker som hör ihop.")
        continue
      }
      misses++
      sfx("womp", 0.5)
      await this.thought("Nej, de där två hör inte ihop.")
      if (hint && misses >= 2) await this.thought(hint)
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
    await this.thought(`Du minns: ${ENTRIES[id].text}`)
  }

  private showLine(who: Speaker | null, text: string, kind: LineKind) {
    const dialog = $(this.root, "[data-dialog]")
    const face = $<HTMLImageElement>(dialog, "[data-face]")
    dialog.hidden = false
    dialog.dataset.kind = kind
    if (who) {
      face.src = this.face(who)
      face.hidden = false
      face.style.setProperty("--who", PEOPLE[who].color)
      $(dialog, "[data-name]").textContent =
        who === "keeper" ? this.name : PEOPLE[who].name
    } else {
      face.hidden = true
      $(dialog, "[data-name]").textContent =
        kind === "radio" ? "Radiotjänst" : kind === "thought" ? "Du tänker" : ""
    }
    const target = $(dialog, "[data-text]")
    this.full = text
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

  private stopTyping() {
    if (this.typing) clearInterval(this.typing)
    this.typing = null
    $(this.root, "[data-text]").textContent = this.full
    $(this.root, "[data-dialog]").classList.remove("is-typing")
  }

  private next() {
    if (this.asks("choice")) return
    if (this.typing) {
      this.stopTyping()
      return
    }
    this.answer("tap")
  }

  private async line(who: Speaker | null, text: string, kind: LineKind) {
    this.journal.add(`${who ?? kind}: ${text}`)
    this.showLine(who, this.fill(text), kind)
    this.scene.speaker = who && who !== "gustav" ? who : null
    if (who && who !== "keeper") {
      const at = who === "gustav" ? null : this.scene.position(who)
      const keeper = this.scene.position("keeper")
      if (at && keeper && Math.abs(at.x - keeper.x) > 70)
        this.scene.focus({ x: (at.x * 2 + keeper.x) / 3, y: 122 })
    }
    if (who === "pertti") this.countWords(text)
    this.autoplay(() => {
      this.stopTyping()
      this.next()
    }, 80)
    await this.ask("tap", `${who ?? kind}: ${text}`)
    this.scene.speaker = null
  }

  say(who: Speaker, text: string) {
    sfx("pop", 0.4)
    return this.line(who, text, "line")
  }

  narrate(text: string) {
    return this.line(null, text, "narration")
  }

  thought(text: string) {
    return this.line(null, text, "thought")
  }

  radio(text: string) {
    sfx("needle", 0.4)
    return this.line(null, text, "radio")
  }

  closeLine() {
    $(this.root, "[data-dialog]").hidden = true
    this.scene.speaker = null
    this.scene.focus(this.taskFocus)
  }

  async choose(options: string[], keepLine = false, auto = 0) {
    if (!keepLine) this.journal.add(`choice: ${options.join(" | ")}`)
    this.stopTyping()
    const box = $(this.root, "[data-choices]")
    box.innerHTML = options
      .map(
        (option, index) =>
          `<button class="ui-button ${index === 0 ? "ui-filled ui-primary" : "ui-tonal"}" type="button" data-choice="${index}">${escape(this.fill(option))}</button>`,
      )
      .join("")
    box.dataset.count = `${options.length}`
    box.dataset.kind = keepLine ? "testimony" : ""
    this.autoplay(() => $(box, `[data-choice="${auto}"]`).click(), 120)
    for (const button of box.querySelectorAll<HTMLElement>("[data-choice]"))
      button.addEventListener("click", () =>
        this.answer("choice", button.dataset.choice),
      )
    const picked = Number(await this.ask("choice", options.join(" | ")))
    this.journal.add(`> picks ${options[picked]}`)
    sfx("click")
    box.innerHTML = ""
    if (!keepLine) this.closeLine()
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
    badge.textContent = `Pertti: ${this.words} ord i kväll`
    if (!bump) return
    badge.classList.remove("is-bump")
    void badge.offsetWidth
    badge.classList.add("is-bump")
  }

  get perttiWords() {
    return this.words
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
    this.autoplay(() => this.answer("task"), 200)
    await this.ask("task", label)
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
    $(box, "[data-done]").textContent = button
    $(box, "[data-done]").addEventListener("click", () => this.answer("done"))
    this.autoplay(() => $(box, "[data-done]").click(), 150)
    await this.ask("done", label)
    this.journal.add(`> ${button}`)
    box.innerHTML = ""
    this.setTask("")
  }

  private touch(event: PointerEvent) {
    unlockSound()
    if (this.asks("choice")) {
      this.journal.add("> taps the scene, but a choice is open")
      return
    }
    if (this.asks("tap") || this.typing) {
      this.next()
      return
    }
    if (
      (!this.asks("task") && !this.lookWait && !this.asks("done")) ||
      this.taskBusy
    ) {
      this.journal.add("> taps the scene, but the story is busy")
      return
    }
    const game = this.root.querySelector("#ladles-game canvas")
    if (!game) return
    const rect = game.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    const pick = this.scene.pick(x, y)
    const hit = pick?.kind === "hotspot" ? "the hotspot" : pick?.id
    this.journal.add(
      `> taps ${hit ?? "nothing"} at ${Math.round(x * 100)}%,${Math.round(y * 100)}%`,
    )
    if (!pick) return
    if (pick.kind === "hotspot") {
      sfx("click")
      this.answer("task")
      return
    }
    void this.study(pick.id)
  }

  private async study(id: Speaker) {
    const looks = this.observe[id]
    if (!looks?.length) return
    const index = this.looked.get(id) ?? 0
    const look = looks[index % looks.length]
    if (!look) return
    this.record("look", fingerprint(""), id)
    this.looked.set(id, index + 1)
    this.taskBusy = true
    const choices = $(this.root, "[data-choices]")
    choices.hidden = true
    await this.narrate(look.text)
    if (!this.gain(look.id)) sfx("click", 0.4)
    this.taskBusy = false
    choices.hidden = false
    this.closeLine()
    const wait = this.lookWait
    if (wait?.id === id) {
      this.lookWait = null
      wait.resolve()
      return
    }
    this.setTask(this.taskLabel, this.asks("done") ? "hint" : "task")
  }

  async lookAt(id: Speaker, label: string) {
    this.closeLine()
    this.taskLabel = label
    this.setTask(label)
    this.journal.add(`look at ${id}: ${label}`)
    if (id !== "gustav") this.scene.speaker = id
    this.autoplay(() => void this.study(id), 200)
    await new Promise<void>((resolve) => {
      this.lookWait = { id, resolve }
    })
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

  async closeup(svg: string, text: string) {
    this.journal.add(`closeup: ${text}`)
    const box = $(this.root, "[data-closeup]")
    box.innerHTML = `<div class="closeup-card">${svg}<p></p><span class="dialog-next">▼</span></div>`
    $(box, "p").textContent = this.fill(text)
    box.hidden = false
    sfx("chime")
    this.autoplay(() => this.next(), 150)
    await this.ask("tap", `closeup: ${text}`)
    box.hidden = true
  }

  async title(lines: string[], tap = "Tryck för att fortsätta", kind = "") {
    this.journal.add(`title: ${lines.join(" / ")}`)
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `<div class="title-card" data-kind="${kind}">${lines
      .map((_, index) => `<p data-line="${index}"></p>`)
      .join("")}<small>${escape(tap)}</small></div>`
    lines.forEach((line, index) => {
      $(screen, `[data-line="${index}"]`).textContent = this.fill(line)
    })
    screen.hidden = false
    const go = () => {
      unlockSound()
      this.answer("title")
    }
    screen.addEventListener("click", go)
    this.autoplay(() => screen.click(), 150)
    await this.ask("title", lines.join(" / "))
    screen.removeEventListener("click", go)
    screen.hidden = true
  }

  chapterCard(number: string, title: string, time: string) {
    return this.title([number, title, time], "Tryck för att börja", "chapter")
  }

  async startMenu(chapterName: string) {
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <div class="title-card" data-kind="menu">
        <p>Tre skopor, inte fler</p>
        <p>Ett mord på Hornstulls Bad &amp; Bastu</p>
        <div class="menu-actions">
          <button class="ui-button ui-filled ui-primary" type="button" data-go="continue"></button>
          <button class="ui-button ui-tonal" type="button" data-go="restart">Börja från början</button>
          <button class="ui-button ui-text ui-small copy-log" type="button" data-copy-log>Kopiera logg</button>
        </div>
      </div>`
    $(screen, '[data-go="continue"]').textContent = `Fortsätt: ${chapterName}`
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
        <p>Du är badmästare på Hornstulls Bad &amp; Bastu. Du ser till att kaminen är varm, att vattnet är kallt och att alla följer reglerna.</p>
        <p>Det är aldrig någon som frågar vad du heter.</p>
        <div class="ui-field">
          <label class="ui-label" for="keeper-name">Vad heter du?</label>
          <span class="ui-field-container">
            <input id="keeper-name" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Ditt namn" required>
          </span>
        </div>
        <button class="ui-button ui-filled ui-primary" type="submit">Det är jag</button>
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
      if (value) this.answer("name", value)
    })
    const name = await this.ask("name", "name")
    input.blur()
    screen.hidden = true
    this.name = name
    return name
  }

  end(result: Ending, lines: string[]) {
    this.journal.add(`end: ${result}`)
    const seen = [...new Set([...read<Ending[]>(SEEN, []), result])]
    write(SEEN, seen)
    const marks = Story.marks()
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <div class="end-card">
        <header class="sheet-head">
          <h1 data-heading></h1>
        </header>
        <div class="sheet-body">
          <p class="end-seen" data-seen></p>
          <div class="end-lines" data-lines></div>
          <h2>Vägskälen</h2>
          <div class="end-roads" data-roads></div>
          <h2>Förklädet <small data-count></small></h2>
          <div data-book></div>
          <p class="end-note">Det här är en prototyp. Berätta för Claude vilken väg du tog, vem du misstänkte och var det blev segt.</p>
        </div>
        <footer class="sheet-foot">
          <button class="ui-button ui-filled ui-primary" type="button" data-again>Börja om från början</button>
          <button class="ui-button ui-text ui-small copy-log" type="button" data-report>Något är fel</button>
          <button class="ui-button ui-text ui-small copy-log" type="button" data-copy-log>Kopiera logg</button>
        </footer>
      </div>`
    $(screen, "[data-heading]").textContent = ENDINGS[result]
    $(screen, "[data-seen]").textContent =
      `Du har sett ${seen.length} av ${Object.keys(ENDINGS).length} slut.`
    for (const line of lines) {
      const p = document.createElement("p")
      p.textContent = this.fill(line)
      $(screen, "[data-lines]").append(p)
    }
    $(screen, "[data-count]").textContent =
      `${this.book.length} av ${Object.keys(ENTRIES).length}`
    this.renderBook($(screen, ".end-card"), null)
    screen.hidden = false
    $(screen, "[data-again]").addEventListener("click", () => {
      Story.forget()
      location.href = location.pathname
    })
    return new Promise<Crossroad>((resolve) => {
      for (const at of CROSSROADS) {
        const row = document.createElement("p")
        row.textContent = crossroadText(at, this.flags)
        const mark = marks[at]
        if (mark) {
          const button = document.createElement("button")
          button.className = "ui-button ui-tonal"
          button.dataset.back = at
          button.type = "button"
          button.textContent = "Gå tillbaka hit"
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
