import type Phaser from "phaser"
import {
  JUMPS,
  MAX_TRICKS,
  NAMES,
  TRICKS,
  type Card,
  type GameEvent,
  type Kind,
  type Plunge,
  type Trick,
  type Verdict,
} from "./game.ts"
import { glyphPath, recognize, type Point } from "./gestures.ts"
import { ATLAS, type PlungeScene } from "./scene.ts"
import { sfx, sting, toggleMuted, unlockSound } from "./sound.ts"

const FACE: Record<Kind, { frame: string; sepia: boolean }> = {
  birgitta: { frame: "birgitta_stand", sepia: false },
  champion: { frame: "techbro_stand", sepia: true },
  hipster: { frame: "hipster_stand", sepia: false },
  nazi: { frame: "soldier_stand", sepia: false },
  pertti: { frame: "pertti_stand", sepia: false },
  techbro: { frame: "techbro_stand", sepia: false },
  viking: { frame: "pertti_stand", sepia: true },
}

const COLOR: Record<Kind, string> = {
  birgitta: "#8b4fd8",
  champion: "#b8894a",
  hipster: "#1f9e8c",
  nazi: "#5e6650",
  pertti: "#2f7d3a",
  techbro: "#2f63d8",
  viking: "#c8621e",
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

const html = (markup: string) => {
  const template = document.createElement("template")
  template.innerHTML = markup.trim()
  return template.content.firstElementChild as HTMLElement
}

const $ = <T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
) => root.querySelector(selector) as T

const glyphSvg = (trick: Trick) =>
  `<svg viewBox="-0.25 -0.25 1.5 1.5" aria-hidden="true"><path d="${glyphPath(TRICKS[trick].glyph)}"/></svg>`

const mood = (goodwill: number) =>
  goodwill >= 2
    ? "♥♥"
    : goodwill === 1
      ? "♥"
      : goodwill === 0
        ? "·"
        : goodwill === -1
          ? "✖"
          : "✖✖"

type Bubble = { element: HTMLElement; until: number; who: number }

export const MARKUP = `
<div class="plunge" data-phase="intro">
  <header class="plunge-top">
    <div class="plunge-count"><small>Jump</small><b data-jump>1/${JUMPS}</b></div>
    <div class="plunge-count"><small>Score</small><b data-total>0</b></div>
    <div class="plunge-judges" data-judges aria-label="Your judges"></div>
    <button class="ui-button ui-text plunge-mute" type="button" data-mute>Sound on</button>
  </header>
  <p class="plunge-hint" data-hint></p>
  <main class="plunge-view" data-view>
    <div class="plunge-game" id="plunge-game"></div>
    <div class="plunge-frame" data-frame>
      <div class="plunge-tint" data-tint></div>
      <div class="plunge-vignette" data-vignette></div>
      <div class="plunge-bubbles" data-bubbles></div>
      <div class="plunge-pops" data-pops></div>
      <div class="plunge-cards" data-cards></div>
    </div>
    <canvas class="plunge-trail" data-trail></canvas>
  </main>
  <section class="plunge-tray" data-tray aria-label="Your tricks"></section>
  <footer class="plunge-actions" data-actions>
    <button class="ui-button ui-tonal" type="button" data-ask>Ask, then throw</button>
    <button class="ui-button ui-filled" type="button" data-throw>Just throw</button>
    <button class="ui-button ui-filled ui-primary" type="button" data-leave>Go jump!</button>
  </footer>
  <div class="plunge-cutin" data-cutin hidden>
    <div class="cutin-lines"></div>
    <img class="cutin-face" alt="" data-cutin-face>
    <div class="cutin-name" data-cutin-name></div>
    <div class="cutin-burst"><span data-cutin-word></span></div>
  </div>
  <div class="plunge-flash" data-flash></div>
  <div class="plunge-screen" data-screen hidden></div>
  <pre class="plunge-debug" data-debug hidden></pre>
</div>`

export class Ui {
  private readonly root: HTMLElement
  private readonly model: () => Plunge
  private readonly debug: boolean
  private scene: PlungeScene | null = null
  private textures: Phaser.Textures.TextureManager | null = null
  private bubbles: Bubble[] = []
  private faces = new Map<string, string>()
  private stroke: { at: number; points: Point[]; start: Point } | null = null
  private writes = new Map<string, string>()
  private lastBeat = 0
  private busy = false
  onRestart: () => void = () => {}
  onFreeze: (frozen: boolean) => void = () => {}

  constructor(root: HTMLElement, model: () => Plunge, debug: boolean) {
    this.root = root
    this.model = model
    this.debug = debug
    $(root, "[data-debug]").hidden = !debug
    $(root, "[data-ask]").addEventListener("click", () => this.model().ask())
    $(root, "[data-throw]").addEventListener("click", () =>
      this.model().throwWater(),
    )
    $(root, "[data-leave]").addEventListener("click", () => {
      this.model().leave()
      sfx("whoosh")
    })
    $(root, "[data-mute]").addEventListener("click", (event) => {
      const muted = toggleMuted()
      ;(event.currentTarget as HTMLElement).textContent = muted
        ? "Sound off"
        : "Sound on"
    })
    this.bindTrail()
  }

  attach(scene: PlungeScene, textures: Phaser.Textures.TextureManager) {
    this.scene = scene
    this.textures = textures
  }

  get frame() {
    return $(this.root, "[data-frame]")
  }

  intro(skip: boolean) {
    if (skip) {
      this.setPhase("seat")
      return
    }
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <div class="screen-card">
        <h1>Saunazi: the plunge</h1>
        <p class="screen-tag">A prototype of the new core loop. Four jumps, one evening.</p>
        <ol>
          <li><b>Sit.</b> The two people next to you judge your jump.</li>
          <li><b>Heat up.</b> Hotter means a longer jump. Steam heats you faster, but it cracks time…</li>
          <li><b>Dream.</b> When the sauna gets weird, draw the shapes you see to catch tricks.</li>
          <li><b>Jump.</b> Draw your tricks in the air. Finish before you hit the water.</li>
        </ol>
        <p class="screen-tag">Don't faint.</p>
        <button class="ui-button ui-filled ui-primary" type="button" data-start>Start</button>
      </div>`
    screen.hidden = false
    $(screen, "[data-start]").addEventListener("click", () => {
      unlockSound()
      sfx("chime")
      screen.hidden = true
      this.setPhase("seat")
    })
  }

  private setPhase(phase: string) {
    this.write("phase", phase, () => {
      this.root.dataset.phase = phase
    })
  }

  private write(key: string, value: string, apply: () => void) {
    if (this.writes.get(key) === value) return
    this.writes.set(key, value)
    apply()
  }

  frameUpdate(events: GameEvent[]) {
    const model = this.model()
    if (this.root.dataset.phase !== "intro") this.setPhase(model.phase)
    for (const event of events) this.consume(event, model)
    this.renderHud(model)
    this.renderBubbles(model)
    this.renderHeat(model)
    if (this.debug) this.renderDebug(model)
  }

  private consume(event: GameEvent, model: Plunge) {
    switch (event.type) {
      case "say":
        if (event.text) this.say(event.who, event.kind, event.text, model)
        break
      case "goodwill":
        this.pop(
          event.who,
          event.delta > 0 ? "♥" : "✖",
          event.delta > 0 ? "good" : "bad",
        )
        if (event.delta < 0) sfx("womp", 0.4)
        break
      case "steam":
        sfx("steam", 1)
        sfx("sizzle")
        break
      case "catch":
        sfx("sparkle")
        this.flashText(`Caught: ${TRICKS[event.trick].name}`)
        break
      case "fizzle":
        sfx("plink")
        break
      case "lost":
        this.flashText(`He knocked your ${TRICKS[event.trick].name} away!`)
        break
      case "crack":
        sfx("creak", event.level)
        this.flashText(
          [
            "",
            "Something cracked in the wall…",
            "The crack is growing. Something is peeking out!",
            "Time cracks open!",
          ][event.level] ?? "Time cracks open!",
        )
        break
      case "visitor":
        this.flashText(`${NAMES[event.kind]} stepped out of the crack!`)
        sfx(
          event.kind === "nazi"
            ? "achtung"
            : event.kind === "champion"
              ? "fanfare"
              : "bellow",
        )
        break
      case "tell":
        sfx("tell")
        break
      case "snap":
        sfx("snap")
        break
      case "flee":
        sfx("steamedOut")
        break
      case "trick":
        sfx("whoosh")
        this.trickPop(TRICKS[event.trick].name)
        break
      case "entry":
        sfx(event.belly ? "bigSplash" : "splash")
        if (event.belly) this.trickPop("BELLY FLOP!")
        break
      case "faint":
        sfx("faint")
        break
      case "verdict":
        void this.verdict(event.verdict, model)
        break
    }
  }

  private face(kind: Kind) {
    const look = FACE[kind]
    const cached = this.faces.get(kind)
    if (cached) return cached
    const textures = this.textures
    if (!textures) return ""
    const frame = textures.getFrame(ATLAS, look.frame)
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
    if (look.sepia) context.filter = "sepia(1) saturate(1.4)"
    context.drawImage(
      source,
      frame.cutX + 2,
      frame.cutY + 1,
      16,
      16,
      0,
      0,
      16,
      16,
    )
    if (kind === "viking") {
      context.filter = "none"
      context.fillStyle = "#f0e2c0"
      context.fillRect(1, 1, 2, 3)
      context.fillRect(13, 1, 2, 3)
    }
    const url = canvas.toDataURL()
    this.faces.set(kind, url)
    return url
  }

  private renderHud(model: Plunge) {
    this.write("jump", `${model.jump}`, () => {
      $(this.root, "[data-jump]").textContent = `${model.jump}/${JUMPS}`
    })
    const total = model.total
    this.write("total", `${total}`, () => {
      $(this.root, "[data-total]").textContent = `${total}`
    })
    const judges = model.judges
    const key = judges.map((judge) => `${judge.kind}${judge.goodwill}`).join()
    this.write("judges", key, () => {
      const list = $(this.root, "[data-judges]")
      list.innerHTML =
        judges.length === 0
          ? `<span class="judges-empty">No judges yet</span>`
          : judges
              .map(
                (judge) =>
                  `<div class="judge" title="${NAMES[judge.kind]}" style="--judge:${COLOR[judge.kind]}"><img alt="${NAMES[judge.kind]}" src="${this.face(judge.kind)}"><span class="judge-mood" data-mood="${Math.sign(judge.goodwill)}">${mood(judge.goodwill)}</span></div>`,
              )
              .join("")
    })
    this.write("hint", this.hint(model), () => {
      $(this.root, "[data-hint]").textContent = this.hint(model)
    })
    const air = model.air
    const trayKey = [
      model.phase,
      model.inventory.join(),
      air?.performed.join() ?? "",
      air?.current?.trick ?? "",
      air?.queued ?? "",
    ].join("|")
    this.write("tray", trayKey, () => {
      const slots = Array.from({ length: MAX_TRICKS }, (_, index) => {
        const trick = model.inventory[index]
        if (!trick) return `<div class="chip is-empty"></div>`
        const state = air?.performed.includes(trick)
          ? "done"
          : air?.current?.trick === trick
            ? "active"
            : air?.queued === trick
              ? "queued"
              : ""
        return `<div class="chip" data-state="${state}">${glyphSvg(trick)}<span>${TRICKS[trick].name}</span></div>`
      })
      $(this.root, "[data-tray]").innerHTML = slots.join("")
    })
  }

  private hint(model: Plunge) {
    if (model.phase === "seat")
      return "Tap a free seat. The two people next to you judge your jump."
    if (model.phase === "run") return "Here we go…"
    if (model.phase === "air")
      return model.inventory.length === 0
        ? "No tricks. Just enjoy the view."
        : "Draw your tricks! Land before the water or it's a belly flop."
    if (model.phase !== "inside") return ""
    if (model.people.some((person) => person.windup > 0))
      return "He's winding up a towel snap! Tap him to shush him."
    if (model.stage >= 4) return "WAY too hot. Get out before you faint!"
    if (model.refusing)
      return "Someone said no. Throw anyway and they'll remember it."
    if (model.inventory.length >= MAX_TRICKS)
      return "Hands full of tricks. Time to jump?"
    if (model.stage >= 2)
      return "Things drift through the steam. Draw their shape to catch a trick."
    return "Warm up. Hotter means a longer jump. Steam heats you faster."
  }

  private renderHeat(model: Plunge) {
    const heat =
      model.phase === "inside"
        ? model.heat
        : model.phase === "seat"
          ? 0
          : model.heat * 0.4
    const tint = Math.max(0, Math.min(1, (heat - 30) / 70))
    const edge = Math.max(0, Math.min(1, (heat - 84) / 16))
    this.write("tint", tint.toFixed(2), () => {
      $(this.root, "[data-tint]").style.opacity = `${tint * 0.75}`
    })
    this.write("edge", edge.toFixed(2), () => {
      $(this.root, "[data-vignette]").style.setProperty("--edge", `${edge}`)
    })
    this.write("stage", `${model.phase === "inside" ? model.stage : 0}`, () => {
      this.frame.dataset.stage = `${model.phase === "inside" ? model.stage : 0}`
    })
    if (
      model.phase === "inside" &&
      model.stage >= 4 &&
      model.time - this.lastBeat > 0.8
    ) {
      this.lastBeat = model.time
      sfx("thud", 1)
    }
  }

  private say(
    who: number,
    kind: Kind | "player" | "stove",
    text: string,
    model: Plunge,
  ) {
    const existing = this.bubbles.find((bubble) => bubble.who === who)
    existing?.element.remove()
    this.bubbles = this.bubbles.filter((bubble) => bubble !== existing)
    const element = html(`<div class="bubble" data-kind="${kind}"></div>`)
    element.textContent = text
    $(this.root, "[data-bubbles]").append(element)
    const long = kind === "nazi" || kind === "viking" || kind === "champion"
    this.bubbles.push({
      element,
      until: model.time + (long ? 3.2 : 2.4) + text.length * 0.03,
      who,
    })
    if (this.bubbles.length > 4) this.bubbles.shift()?.element.remove()
  }

  private renderBubbles(model: Plunge) {
    const scene = this.scene
    if (!scene) return
    this.bubbles = this.bubbles.filter((bubble) => {
      const anchor = scene.anchor(bubble.who)
      if (model.time > bubble.until || !anchor) {
        bubble.element.remove()
        return false
      }
      const point = scene.project(anchor.x, anchor.y)
      bubble.element.style.left = `${Math.min(80, Math.max(20, point.x * 100))}%`
      bubble.element.style.top = `${Math.max(14, point.y * 100)}%`
      bubble.element.style.translate = "0 0"
      return true
    })
    const placed: DOMRect[] = []
    for (const bubble of this.bubbles.toSorted(
      (a, b) =>
        b.element.getBoundingClientRect().bottom -
        a.element.getBoundingClientRect().bottom,
    )) {
      let rect = bubble.element.getBoundingClientRect()
      let lift = 0
      for (let tries = 0; tries < 4; tries++) {
        const hit = placed.find(
          (other) =>
            rect.left < other.right &&
            rect.right > other.left &&
            rect.top - lift < other.bottom &&
            rect.bottom - lift > other.top,
        )
        if (!hit) break
        lift += rect.bottom - lift - hit.top + 3
      }
      if (lift > 0) {
        bubble.element.style.translate = `0 ${-lift}px`
        rect = bubble.element.getBoundingClientRect()
      }
      placed.push(rect)
    }
  }

  private pop(who: number, text: string, tone: string) {
    const scene = this.scene
    const anchor = scene?.anchor(who)
    if (!scene || !anchor) return
    const point = scene.project(anchor.x, anchor.y - 4)
    const element = html(`<div class="pop" data-tone="${tone}"></div>`)
    element.textContent = text
    element.style.left = `${point.x * 100}%`
    element.style.top = `${point.y * 100}%`
    $(this.root, "[data-pops]").append(element)
    setTimeout(() => element.remove(), 1100)
  }

  private flashText(text: string) {
    for (const old of this.root.querySelectorAll(".toast")) old.remove()
    const element = html(`<div class="toast"></div>`)
    element.textContent = text
    $(this.root, "[data-pops]").append(element)
    setTimeout(() => element.remove(), 1600)
  }

  private trickPop(text: string) {
    const element = html(`<div class="trick-pop"></div>`)
    element.textContent = text
    $(this.root, "[data-pops]").append(element)
    setTimeout(() => element.remove(), 1000)
  }

  private bindTrail() {
    const canvas = $<HTMLCanvasElement>(this.root, "[data-trail]")
    const context = canvas.getContext("2d")
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.round(rect.width * devicePixelRatio)
      canvas.height = Math.round(rect.height * devicePixelRatio)
    }
    new ResizeObserver(resize).observe(canvas)
    const local = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }
    const draw = (color: string) => {
      if (!context || !this.stroke) return
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.save()
      context.scale(devicePixelRatio, devicePixelRatio)
      context.lineCap = "round"
      context.lineJoin = "round"
      context.strokeStyle = color
      context.shadowColor = color
      context.shadowBlur = 14
      context.lineWidth = 7
      context.beginPath()
      this.stroke.points.forEach((point, index) =>
        index === 0
          ? context.moveTo(point.x, point.y)
          : context.lineTo(point.x, point.y),
      )
      context.stroke()
      context.restore()
    }
    canvas.addEventListener("pointerdown", (event) => {
      unlockSound()
      const phase = this.model().phase
      if (!["air", "inside", "seat"].includes(phase)) return
      canvas.setPointerCapture(event.pointerId)
      this.model().slow = phase === "air"
      const point = local(event)
      this.stroke = { at: performance.now(), points: [point], start: point }
      draw("#fff2c8")
    })
    canvas.addEventListener("pointermove", (event) => {
      if (!this.stroke) return
      this.stroke.points.push(local(event))
      draw("#fff2c8")
    })
    const end = (event: PointerEvent) => {
      this.model().slow = false
      const stroke = this.stroke
      if (!stroke) return
      const last = local(event)
      const moved = Math.hypot(last.x - stroke.start.x, last.y - stroke.start.y)
      const quick = performance.now() - stroke.at < 450
      if (moved < 12 && quick && stroke.points.length < 12) {
        this.stroke = null
        context?.clearRect(0, 0, canvas.width, canvas.height)
        this.tap(event)
        return
      }
      const result = recognize(stroke.points)
      const accepted = this.model().gesture(result?.glyph ?? null)
      draw(accepted ? "#9dff8a" : "#ff8a7a")
      this.stroke = null
      setTimeout(() => {
        if (!this.stroke) context?.clearRect(0, 0, canvas.width, canvas.height)
      }, 260)
    }
    canvas.addEventListener("pointerup", end)
    canvas.addEventListener("pointercancel", () => {
      this.model().slow = false
      this.stroke = null
      context?.clearRect(0, 0, canvas.width, canvas.height)
    })
  }

  private tap(event: PointerEvent) {
    const scene = this.scene
    const game = this.root.querySelector("#plunge-game canvas")
    if (!scene || !game) return
    const rect = game.getBoundingClientRect()
    scene.tapAt(
      (event.clientX - rect.left) / rect.width,
      (event.clientY - rect.top) / rect.height,
    )
  }

  private async verdict(verdict: Verdict, model: Plunge) {
    if (this.busy) return
    this.busy = true
    if (verdict.fainted) await this.faint(verdict)
    else await sleep(1100)
    const ordered = verdict.cards.toSorted(
      (a, b) => Math.abs(b.score - 5) - Math.abs(a.score - 5),
    )
    const [first, second] = ordered
    this.onFreeze(true)
    if (first) await this.cutin(first, "left")
    if (first && second && Math.abs(first.score - second.score) >= 4)
      await this.cutin(second, "right")
    this.onFreeze(false)
    await this.cards(verdict.cards, model)
    this.busy = false
  }

  private async faint(verdict: Verdict) {
    const screen = $(this.root, "[data-screen]")
    const names = verdict.cards.map((card) => NAMES[card.judge]).join(" and ")
    screen.innerHTML = `<div class="screen-faint"><p data-line>You fainted.</p></div>`
    screen.hidden = false
    await sleep(1300)
    const line = $(screen, "[data-line]")
    line.textContent = `${names || "Someone"} carry you out and drop you in the water.`
    await sleep(1600)
    sfx("bigSplash")
    await sleep(500)
    screen.hidden = true
  }

  private async cutin(card: Card, side: "left" | "right") {
    const cutin = $(this.root, "[data-cutin]")
    const word = $(cutin, "[data-cutin-word]")
    $<HTMLImageElement>(cutin, "[data-cutin-face]").src = this.face(card.judge)
    $(cutin, "[data-cutin-name]").textContent = NAMES[card.judge]
    word.textContent = card.shout
    cutin.dataset.side = side
    cutin.style.setProperty("--judge", COLOR[card.judge])
    const flash = $(this.root, "[data-flash]")
    flash.classList.remove("is-on")
    void flash.offsetWidth
    flash.classList.add("is-on")
    cutin.hidden = false
    cutin.classList.remove("is-in")
    void cutin.offsetWidth
    cutin.classList.add("is-in")
    this.root.classList.remove("is-shaking")
    void this.root.offsetWidth
    this.root.classList.add("is-shaking")
    sting(card.score >= 5)
    await sleep(1250)
    cutin.classList.remove("is-in")
    await sleep(160)
    cutin.hidden = true
  }

  private async cards(cards: Card[], model: Plunge) {
    const box = $(this.root, "[data-cards]")
    box.innerHTML = ""
    for (const card of cards) {
      const element = html(`
        <div class="card" style="--judge:${COLOR[card.judge]}">
          <img alt="" src="${this.face(card.judge)}">
          <b>${card.score.toFixed(1)}</b>
          <span></span>
        </div>`)
      $(element, "span").textContent = card.reason
      box.append(element)
      sfx("thud", 1)
      await sleep(380)
    }
    const sum = cards.reduce((total, card) => total + card.score, 0)
    const last = model.jump >= JUMPS
    const footer = html(`
      <div class="cards-footer">
        <div class="cards-sum">+${sum.toFixed(1)}</div>
        <button class="ui-button ui-filled ui-primary" type="button">${last ? "Closing time" : "Next round"}</button>
      </div>`)
    box.append(footer)
    sfx(sum >= 14 ? "fanfare" : "pop")
    await new Promise<void>((resolve) =>
      $(footer, "button").addEventListener("click", () => resolve(), {
        once: true,
      }),
    )
    box.innerHTML = ""
    model.next()
    if (model.phase === "results") this.results(model)
  }

  private results(model: Plunge) {
    const screen = $(this.root, "[data-screen]")
    const rows = model.history
      .map((verdict, index) => {
        const what = verdict.fainted
          ? "Fainted"
          : verdict.tricks.length === 0
            ? "No tricks"
            : verdict.tricks.map((trick) => TRICKS[trick].name).join(", ")
        const scores = verdict.cards
          .map((card) => card.score.toFixed(1))
          .join(" + ")
        return `<li><span>${index + 1}. ${what}${verdict.belly && !verdict.fainted ? " (belly flop)" : ""}</span><b>${scores || "0"}</b></li>`
      })
      .join("")
    screen.innerHTML = `
      <div class="screen-card">
        <h1>Closing time!</h1>
        <p class="screen-total">${model.total.toFixed(1)}</p>
        <ol class="screen-rows">${rows}</ol>
        <p class="screen-tag">This is a prototype. Tell Claude what felt fun, what was confusing and what was missing.</p>
        <button class="ui-button ui-filled ui-primary" type="button" data-again>Play again</button>
      </div>`
    screen.hidden = false
    sfx("fanfare")
    $(screen, "[data-again]").addEventListener("click", () => this.onRestart())
  }

  private renderDebug(model: Plunge) {
    if (Math.floor(model.time * 4) === Math.floor((model.time - 0.02) * 4))
      return
    $(this.root, "[data-debug]").textContent = [
      `phase ${model.phase}  jump ${model.jump}  heat ${model.heat.toFixed(1)}  stage ${model.stage}`,
      `steam ${model.steam.toFixed(2)}  crack ${model.crack}  tricks ${model.inventory.join(",") || "-"}`,
      `judges ${model.judges.map((judge) => `${judge.kind}(${judge.goodwill})`).join(" ") || "-"}`,
      `room ${model.people.map((person) => `${person.kind}@${person.seat}${person.leaving ? "!" : ""}(${person.goodwill})`).join(" ")}`,
      model.air
        ? `air ${model.air.t.toFixed(2)}/${model.air.duration.toFixed(2)} done ${model.air.performed.join(",") || "-"}`
        : "",
    ].join("\n")
  }
}
