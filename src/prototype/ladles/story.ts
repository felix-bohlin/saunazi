import type Phaser from "phaser"
import {
  ATLAS,
  SPOT,
  type Cast,
  type LadlesScene,
  type Point,
  type Pose,
} from "./scene.ts"
import { sfx, siren, toggleMuted, unlockSound, type Sound } from "./sound.ts"

export type Speaker = Cast | "gustav"

export type Observation = { note: string; text: string }

type Dark = "black" | "blackout" | "city" | "lamp" | "none"

type Person = { color: string; frame: string; name: string }

const PEOPLE: Record<Speaker, Person> = {
  agda: { color: "#3d5a9a", frame: "agda_stand", name: "Agda" },
  andreas: { color: "#c8a040", frame: "andreas_stand", name: "Andreas" },
  gustav: { color: "#c9c6bd", frame: "swan_0", name: "Gustav" },
  kallfors: {
    color: "#5d6f8a",
    frame: "kallfors_stand",
    name: "Direktör Kallfors",
  },
  keeper: { color: "#4f7f9a", frame: "keeper_stand", name: "Du" },
  kullberg: {
    color: "#d9a43c",
    frame: "kullberg_stand",
    name: "Herr Kullberg",
  },
  pertti: { color: "#3466b8", frame: "pertti_stand", name: "Pertti" },
  vivi: { color: "#9a4a7a", frame: "vivi_stand", name: "Vivi Strand" },
}

const $ = <T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
) => root.querySelector(selector) as T

const html = (markup: string) => {
  const template = document.createElement("template")
  template.innerHTML = markup.trim()
  return template.content.firstElementChild as HTMLElement
}

export const escape = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (char) =>
      ({ '"': "&quot;", "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char] ?? char,
  )

export const MARKUP = `
<div class="ladles" data-mode="intro">
  <header class="ladles-top">
    <div class="ladles-date"><small>Tors 25 nov 1943</small><b data-clock>16:00</b></div>
    <div class="ladles-pertti" data-pertti hidden></div>
    <button class="ui-button ui-tonal ladles-apron" type="button" data-apron>Förklädet <span data-apron-count>0</span></button>
    <button class="ui-button ui-text ladles-mute" type="button" data-mute>Ljud på</button>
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
    <div class="ladles-closeup" data-closeup hidden></div>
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
  <div class="ladles-screen" data-screen hidden></div>
</div>`

type Bubble = { element: HTMLElement; until: number; who: Speaker }
type Caption = { at: Point | null; element: HTMLElement }

export class Story {
  apron: string[] = []
  auto = false
  name = "Badmästarn"
  notes: string[] = []
  observe: Partial<Record<Speaker, Observation[]>> = {}
  speed = 1
  private readonly root: HTMLElement
  private readonly scene: LadlesScene
  private textures: Phaser.Textures.TextureManager | null = null
  private bubbles: Bubble[] = []
  private captions: Caption[] = []
  private faces = new Map<string, string>()
  private advance: (() => void) | null = null
  private typing: number | null = null
  private full = ""
  private taskDone: (() => void) | null = null
  private taskSpot: Point | null = null
  private taskBusy = false
  private perttiWords = 0
  private choosing = false
  private now = 0
  private looked = new Map<Speaker, number>()
  private lookWait: { id: Speaker; resolve: () => void } | null = null
  private drag: { panning: boolean; x: number } | null = null
  private taskLabel = ""
  private taskFocus: Point | null = null

  constructor(root: HTMLElement, scene: LadlesScene) {
    this.root = root
    this.scene = scene
    $(root, "[data-mute]").addEventListener("click", (event) => {
      const muted = toggleMuted()
      ;(event.currentTarget as HTMLElement).textContent = muted
        ? "Ljud av"
        : "Ljud på"
    })
    const touch = $(root, "[data-touch]")
    touch.addEventListener("pointerdown", (event) => {
      this.drag = { panning: false, x: event.clientX }
    })
    touch.addEventListener("pointermove", (event) => {
      const drag = this.drag
      if (!drag || this.advance || this.choosing) return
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
    })
    $(root, "[data-apron]").addEventListener("click", () => this.sheet())
    $(root, "[data-panel]").addEventListener("click", (event) => {
      if (!(event.target as HTMLElement).closest("[data-choice]")) this.next()
    })
    $(root, "[data-closeup]").addEventListener("click", () => this.next())
  }

  attach(textures: Phaser.Textures.TextureManager) {
    this.textures = textures
  }

  get frame() {
    return $(this.root, "[data-frame]")
  }

  private fill(text: string) {
    return text
      .replaceAll("{name}", this.name)
      .replaceAll("{NAME}", this.name.toUpperCase())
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
    const dx = id === "gustav" ? 1 : 2
    context.drawImage(
      source,
      frame.cutX + dx,
      frame.cutY + 1,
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

  frameUpdate(time: number) {
    this.now = time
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
    for (const caption of this.captions) {
      if (!caption.at) continue
      const point = scene.project(caption.at.x, caption.at.y)
      caption.element.style.left = `${Math.min(82, Math.max(18, point.x * 100))}%`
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
    edge.hidden = !off || !!this.advance
    if (point && off) {
      edge.dataset.side = point.x < 0 ? "left" : "right"
      edge.textContent = point.x < 0 ? "◀" : "▶"
    }
  }

  clock(time: string) {
    $(this.root, "[data-clock]").textContent = time
  }

  async ticking(from: string, to: string, ms = 1000) {
    const [h, m] = from.split(":").map(Number) as [number, number]
    const [h2, m2] = to.split(":").map(Number) as [number, number]
    for (let minute = h * 60 + m; minute <= h2 * 60 + m2; minute++) {
      this.clock(
        `${Math.floor(minute / 60)}:${`${minute % 60}`.padStart(2, "0")}`,
      )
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
  }

  siren(seconds = 6, steady = false) {
    siren(seconds, steady)
  }

  wait(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms / this.speed))
  }

  remove(id: Cast) {
    this.scene.remove(id)
  }

  hint(text: string) {
    this.setTask(text, "hint")
  }

  pocket(item: string) {
    this.apron.push(item)
    const button = $(this.root, "[data-apron]")
    $(button, "[data-apron-count]").textContent = `${this.apron.length}`
    button.classList.remove("is-bump")
    void button.offsetWidth
    button.classList.add("is-bump")
    sfx("sparkle", 0.5)
  }

  private setTask(label: string, kind = "task") {
    const task = $(this.root, "[data-task]")
    task.textContent = this.fill(label)
    task.dataset.kind = kind
  }

  private sheet() {
    const sheet = $(this.root, "[data-sheet]")
    if (!sheet.hidden) {
      sheet.hidden = true
      return
    }
    sheet.innerHTML = `
      <div class="sheet-card">
        <h2>I förklädet</h2>
        <ul data-list="apron"></ul>
        <h2>Det du har lagt märke till</h2>
        <ul data-list="notes"></ul>
        <button class="ui-button ui-tonal" type="button">Stäng</button>
      </div>`
    const fill = (list: string, items: string[], empty: string) => {
      const ul = $(sheet, `[data-list="${list}"]`)
      for (const item of items.length ? items : [empty]) {
        const li = document.createElement("li")
        li.textContent = this.fill(item)
        ul.append(li)
      }
    }
    fill("apron", this.apron, "Ingenting än.")
    fill(
      "notes",
      this.notes,
      "Ingenting än. Tryck på folk för att titta på dem.",
    )
    sheet.hidden = false
    $(sheet, "button").addEventListener("click", () => {
      sheet.hidden = true
    })
  }

  private showLine(
    who: Speaker | null,
    text: string,
    kind: "line" | "narration",
  ) {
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
      $(dialog, "[data-name]").textContent = ""
    }
    const target = $(dialog, "[data-text]")
    this.full = text
    target.textContent = ""
    let index = 0
    if (this.typing) clearInterval(this.typing)
    dialog.classList.add("is-typing")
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
    if (this.choosing) return
    if (this.typing) {
      this.stopTyping()
      return
    }
    const advance = this.advance
    this.advance = null
    advance?.()
  }

  private line(who: Speaker | null, text: string, kind: "line" | "narration") {
    this.showLine(who, this.fill(text), kind)
    this.scene.speaker = who && who !== "gustav" ? who : null
    if (who && who !== "keeper") {
      const at = who === "gustav" ? null : this.scene.position(who)
      const keeper = this.scene.position("keeper")
      if (at && keeper && Math.abs(at.x - keeper.x) > 70)
        this.scene.focus({ x: (at.x * 2 + keeper.x) / 3, y: 122 })
    }
    if (who === "pertti") this.countPertti(text)
    if (this.auto)
      setTimeout(() => {
        this.stopTyping()
        this.next()
      }, 80)
    return new Promise<void>((resolve) => {
      this.advance = () => {
        this.scene.speaker = null
        resolve()
      }
    })
  }

  say(who: Speaker, text: string) {
    sfx("pop", 0.4)
    return this.line(who, text, "line")
  }

  narrate(text: string) {
    return this.line(null, text, "narration")
  }

  closeLine() {
    $(this.root, "[data-dialog]").hidden = true
    this.scene.speaker = null
    this.scene.focus(this.taskFocus)
  }

  async choose(options: string[]) {
    this.choosing = true
    this.stopTyping()
    const box = $(this.root, "[data-choices]")
    box.innerHTML = options
      .map(
        (option, index) =>
          `<button class="ui-button ${index === 0 ? "ui-filled ui-primary" : "ui-tonal"}" type="button" data-choice="${index}">${escape(this.fill(option))}</button>`,
      )
      .join("")
    box.dataset.count = `${options.length}`
    if (this.auto)
      setTimeout(
        () => box.querySelector<HTMLElement>("[data-choice]")?.click(),
        120,
      )
    const picked = await new Promise<number>((resolve) =>
      box.addEventListener(
        "click",
        function handler(event) {
          const button = (event.target as HTMLElement).closest<HTMLElement>(
            "[data-choice]",
          )
          if (!button) {
            box.addEventListener("click", handler, { once: true })
            return
          }
          resolve(Number(button.dataset.choice))
        },
        { once: true },
      ),
    )
    sfx("click")
    box.innerHTML = ""
    this.choosing = false
    this.closeLine()
    return picked
  }

  private countPertti(text: string) {
    const words = text
      .split(/\s+/)
      .filter((word) => /[\p{L}]/u.test(word)).length
    this.perttiWords += words
    const badge = $(this.root, "[data-pertti]")
    badge.hidden = false
    badge.textContent = `Pertti: ${this.perttiWords} ord i kväll`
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
    if (this.auto) setTimeout(() => this.taskDone?.(), 200)
    await new Promise<void>((resolve) => {
      this.taskDone = resolve
    })
    this.taskDone = null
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

  private touch(event: PointerEvent) {
    unlockSound()
    if (this.choosing) return
    if (this.advance || this.typing) {
      this.next()
      return
    }
    if ((!this.taskDone && !this.lookWait) || this.taskBusy) return
    const game = this.root.querySelector("#ladles-game canvas")
    if (!game) return
    const rect = game.getBoundingClientRect()
    const pick = this.scene.pick(
      (event.clientX - rect.left) / rect.width,
      (event.clientY - rect.top) / rect.height,
    )
    if (!pick) return
    if (pick.kind === "hotspot") {
      sfx("click")
      this.taskDone?.()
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
    this.looked.set(id, index + 1)
    const fresh = !this.notes.includes(look.note)
    if (fresh) this.notes.push(look.note)
    this.taskBusy = true
    sfx(fresh ? "chime" : "click", 0.5)
    await this.narrate(look.text)
    this.taskBusy = false
    this.closeLine()
    const wait = this.lookWait
    if (wait?.id === id) {
      this.lookWait = null
      wait.resolve()
      return
    }
    this.setTask(this.taskLabel)
  }

  async lookAt(id: Speaker, label: string) {
    this.closeLine()
    this.taskLabel = label
    this.setTask(label)
    if (id !== "gustav") this.scene.speaker = id
    if (this.auto) setTimeout(() => void this.study(id), 200)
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
    this.frameUpdate(this.now)
    await this.wait(ms)
    element.classList.add("is-gone")
    setTimeout(() => {
      element.remove()
      this.captions = this.captions.filter((item) => item !== caption)
    }, 600)
  }

  async closeup(svg: string, text: string) {
    const box = $(this.root, "[data-closeup]")
    box.innerHTML = `<div class="closeup-card">${svg}<p></p><span class="dialog-next">▼</span></div>`
    $(box, "p").textContent = this.fill(text)
    box.hidden = false
    sfx("chime")
    if (this.auto) setTimeout(() => this.next(), 150)
    await new Promise<void>((resolve) => {
      this.advance = resolve
    })
    box.hidden = true
  }

  async title(lines: string[], tap = "Tryck för att fortsätta") {
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `<div class="title-card">${lines
      .map((_, index) => `<p data-line="${index}"></p>`)
      .join("")}<small>${escape(tap)}</small></div>`
    lines.forEach((line, index) => {
      $(screen, `[data-line="${index}"]`).textContent = this.fill(line)
    })
    screen.hidden = false
    if (this.auto) setTimeout(() => screen.click(), 150)
    await new Promise<void>((resolve) =>
      screen.addEventListener(
        "click",
        () => {
          unlockSound()
          resolve()
        },
        { once: true },
      ),
    )
    screen.hidden = true
  }

  async askName() {
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <form class="name-card">
        <p>Du är badmästare på Hornstulls Bad &amp; Bastu. Du håller kaminen varm, vattnet kallt och reglerna i ordning.</p>
        <p>Här frågar ingen vad du heter.</p>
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
    if (this.auto) {
      input.value = "Saga"
      setTimeout(() => form.requestSubmit(), 100)
    }
    const name = await new Promise<string>((resolve) =>
      form.addEventListener("submit", (event) => {
        event.preventDefault()
        const value = input.value.trim()
        if (value) resolve(value)
      }),
    )
    input.blur()
    screen.hidden = true
    this.name = name
    return name
  }

  end(next: string, total: number) {
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <div class="end-card">
        <h1>Slut på prologen</h1>
        <p class="end-next"></p>
        <h2>I förklädet</h2>
        <ul data-list="apron"></ul>
        <h2>Det du lade märke till <small data-count></small></h2>
        <ul data-list="notes"></ul>
        <p class="end-note">Det här är en prototyp av inledningen. Berätta för Claude vad du lade märke till, vad du misstänker och vad som kändes segt.</p>
        <button class="ui-button ui-filled ui-primary" type="button" data-again>Spela igen</button>
      </div>`
    $(screen, ".end-next").textContent = next
    $(screen, "[data-count]").textContent = `${this.notes.length} av ${total}`
    const fill = (list: string, items: string[], empty: string) => {
      const ul = $(screen, `[data-list="${list}"]`)
      for (const item of items.length ? items : [empty]) {
        const li = document.createElement("li")
        li.textContent = this.fill(item)
        ul.append(li)
      }
    }
    fill("apron", this.apron, "Ingenting.")
    fill(
      "notes",
      this.notes,
      "Du stannade aldrig för att titta på någon. Tryck på folk nästa gång.",
    )
    screen.hidden = false
    $(screen, "[data-again]").addEventListener("click", () => location.reload())
  }
}
