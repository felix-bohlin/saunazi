import type Phaser from "phaser"
import { faceCrop } from "../../game/people.ts"
import {
  NAMES,
  ROUNDS,
  TRICKS,
  type Card,
  type Evening,
  type GameEvent,
  type Kind,
  type Moment,
  type Speaker,
  type Verdict,
} from "./game.ts"
import { classify, swipeSvg, type Point, type Swipe } from "./gestures.ts"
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

const SWIPE_WORD: Record<Swipe, string> = {
  circle: "Draw a circle",
  down: "Swipe down",
  side: "Swipe sideways",
  up: "Swipe up",
  zigzag: "Zigzag",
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

const escape = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (char) =>
      ({ '"': "&quot;", "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char] ?? char,
  )

const hearts = (bond: number) =>
  bond > 0 ? "♥".repeat(bond) : bond < 0 ? "✖".repeat(-bond) : "·"

const signed = (value: number) =>
  value > 0 ? `+${value}` : value < 0 ? `−${-value}` : "±0"

type Bubble = {
  element: HTMLElement
  sticky: boolean
  until: number
  who: number
}

export const MARKUP = `
<div class="plunge" data-phase="intro">
  <header class="plunge-top">
    <div class="plunge-round"><small>Round</small><b data-round>1/${ROUNDS}</b></div>
    <div class="plunge-heat">
      <small>Heat: <span data-heat-word></span></small>
      <div class="heat-bar"><i data-heat></i><em style="left:58%"></em><em style="left:80%"></em></div>
    </div>
    <button class="ui-button ui-text plunge-mute" type="button" data-mute>Sound on</button>
    <div class="plunge-people" data-people aria-label="People tonight"></div>
  </header>
  <p class="plunge-hint" data-hint></p>
  <main class="plunge-view" data-view>
    <div class="plunge-game" id="plunge-game"></div>
    <div class="plunge-frame" data-frame>
      <div class="plunge-tint" data-tint></div>
      <div class="plunge-vignette" data-vignette></div>
      <div class="plunge-bubbles" data-bubbles></div>
      <div class="plunge-pops" data-pops></div>
      <div class="plunge-swipe" data-swipe hidden></div>
      <div class="plunge-cards" data-cards></div>
    </div>
    <canvas class="plunge-trail" data-trail></canvas>
  </main>
  <section class="plunge-tray" data-tray aria-label="Your tricks"></section>
  <footer class="plunge-panel" data-panel></footer>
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
  private readonly model: () => Evening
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

  constructor(root: HTMLElement, model: () => Evening, debug: boolean) {
    this.root = root
    this.model = model
    this.debug = debug
    $(root, "[data-debug]").hidden = !debug
    $(root, "[data-panel]").addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest("button")
      if (!button) return
      unlockSound()
      this.act(button.dataset.act ?? "", button.dataset.option ?? "")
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

  private act(act: string, option: string) {
    const model = this.model()
    if (act === "option") {
      sfx("click")
      model.choose(option)
    } else if (act === "throw") {
      sfx("click")
      model.throwWater()
    } else if (act === "leave") {
      sfx("whoosh")
      model.leave()
    } else if (act === "inside") {
      sfx("creak", 1)
      model.backInside()
    }
  }

  intro(skip: boolean) {
    if (skip) {
      this.setPhase("seat")
      return
    }
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <div class="screen-card">
        <h1>An evening at the bastu</h1>
        <p class="screen-tag">A prototype. Three rounds in the heat with the regulars, then one big plunge, judged by everyone you spent the evening with.</p>
        <ol>
          <li><b>Be a good sauna guest.</b> People remember how you treat them, and it counts in the final score.</li>
          <li><b>Get hot enough to dream.</b> Swipe the shape you see to learn a trick for your plunge.</li>
          <li><b>Step out before you faint.</b></li>
        </ol>
        <button class="ui-button ui-filled ui-primary" type="button" data-start>Start the evening</button>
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
    this.renderTop(model)
    this.renderPanel(model)
    this.renderTray(model)
    this.renderSwipe(model)
    this.renderBubbles(model)
    this.renderHeat(model)
    if (this.debug) this.renderDebug(model)
  }

  private consume(event: GameEvent, model: Evening) {
    switch (event.type) {
      case "say":
        if (event.text) this.say(event.who, event.kind, event.text, model)
        break
      case "bond":
        this.bondPop(event.who, event.delta, model)
        break
      case "moment":
        this.openMoment(event.moment, model)
        break
      case "steam":
        sfx("steam", 1)
        sfx("sizzle")
        break
      case "learn":
        sfx("sparkle")
        sfx("fanfare")
        this.stamp(
          `${TRICKS[event.trick].name}!`,
          `Learned. ${SWIPE_WORD[TRICKS[event.trick].swipe]} during your plunge.`,
          TRICKS[event.trick].swipe,
        )
        break
      case "fizzle":
        sfx("plink")
        this.wrong()
        break
      case "crack":
        sfx("creak", event.level)
        if (event.level < 3)
          this.toast(
            event.level === 1
              ? "Something cracked in the wall…"
              : "The crack is growing. Something is peeking through!",
          )
        break
      case "visitor":
        sfx(
          event.kind === "nazi"
            ? "achtung"
            : event.kind === "champion"
              ? "fanfare"
              : "bellow",
        )
        this.flash()
        break
      case "storm":
        sfx("sad")
        break
      case "swim":
        sfx("splash")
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
        this.flash()
        if (model.phase === "deck")
          this.toast("You fainted! Someone drags you out to the deck.")
        break
      case "verdict":
        void this.verdict(event.verdict, model)
        break
    }
  }

  private wrong() {
    const card = this.root.querySelector<HTMLElement>(".swipe-card")
    if (!card) return
    card.classList.remove("is-wrong")
    void card.offsetWidth
    card.classList.add("is-wrong")
  }

  private openMoment(moment: Moment, model: Evening) {
    for (const bubble of this.bubbles)
      if (bubble.sticky) bubble.element.remove()
    this.bubbles = this.bubbles.filter((bubble) => !bubble.sticky)
    const speaker =
      moment.speaker !== null && moment.speaker > 0
        ? model.person(moment.speaker)
        : undefined
    if (speaker) this.say(speaker.id, speaker.kind, moment.line, model, true)
    if (moment.id === "snap") sfx("tell")
    else if (moment.trick) sfx("chime")
    else if (moment.speaker !== 0) sfx("pop")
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
    const crop = faceCrop(frame, 16)
    canvas.width = 16
    canvas.height = 16
    if (look.sepia) context.filter = "sepia(1) saturate(1.4)"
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

  private renderTop(model: Evening) {
    this.write("round", `${model.round}`, () => {
      $(this.root, "[data-round]").textContent = `${model.round}/${ROUNDS}`
    })
    const people = model.present
    const key = people
      .map((person) => `${person.id}:${person.bond}:${person.away}`)
      .join()
    this.write("people", key, () => {
      $(this.root, "[data-people]").innerHTML = people
        .map(
          (person) =>
            `<div class="person" data-id="${person.id}" data-away="${person.away}" title="${NAMES[person.kind]}" style="--judge:${COLOR[person.kind]}"><img alt="${NAMES[person.kind]}" src="${this.face(person.kind)}"><span class="person-bond" data-mood="${Math.sign(person.bond)}">${hearts(person.bond)}</span></div>`,
        )
        .join("")
    })
    const hint = this.hint(model)
    this.write("hint", hint, () => {
      $(this.root, "[data-hint]").textContent = hint
    })
  }

  private hint(model: Evening) {
    const moment = model.moment
    const last = model.round >= ROUNDS
    switch (model.phase) {
      case "seat": {
        const friend = model.saved ? model.person(model.saved.by) : undefined
        return friend
          ? `${NAMES[friend.kind]} saved you a seat (pink arrow). Or sit anywhere.`
          : "Tap a free seat. The upper bench is hotter."
      }
      case "deck":
        return model.deckDone && !moment
          ? "Cooled off. Head back in when you're ready."
          : "Out on the deck, cooling off."
      case "run":
        return "Everyone's watching…"
      case "air":
        return model.tricks.length === 0
          ? "No tricks learned. Just enjoy the view!"
          : "Swipe your tricks! Hold your finger down to slow time."
      case "verdict":
      case "results":
        return ""
    }
    if (moment?.trick) return "Swipe anywhere. Big and simple is fine."
    if (moment) return ""
    if (model.stage >= 4)
      return last
        ? "WAY too hot! Go do your plunge before you faint!"
        : "WAY too hot! Step outside before you faint!"
    if (model.stage >= 3)
      return last
        ? "Hotter jumps go higher. Plunge now, or risk one more dream?"
        : "Stay for another dream, or step out to cool off?"
    if (model.stage >= 2) return "Almost hot enough to dream…"
    return last
      ? "Last round. When you step out, it's time for your plunge."
      : "Relax. Throwing water heats you up faster (and cracks time)."
  }

  private renderPanel(model: Evening) {
    const moment = model.moment
    const key = [
      model.phase,
      moment?.id ?? "",
      moment?.options.map((option) => option.id).join() ?? "",
      model.busy,
      model.deckDone,
      model.round,
    ].join("|")
    this.write("panel", key, () => {
      $(this.root, "[data-panel]").innerHTML = this.panelMarkup(model)
    })
  }

  private panelMarkup(model: Evening) {
    const moment = model.moment
    if (moment?.trick) return ""
    if (moment) {
      const speaker =
        moment.speaker !== null && moment.speaker > 0
          ? model.person(moment.speaker)
          : undefined
      const face = speaker
        ? `<img class="moment-face" alt="" src="${this.face(speaker.kind)}" style="--judge:${COLOR[speaker.kind]}">`
        : ""
      const title = speaker
        ? NAMES[speaker.kind]
        : (moment.title.split(":")[0] ?? "")
      const options = moment.options
        .map(
          (option, index) =>
            `<button class="ui-button ${index === 0 ? "ui-filled ui-primary" : "ui-tonal"}" type="button" data-act="option" data-option="${option.id}">${escape(option.label)}</button>`,
        )
        .join("")
      return `<div class="moment">${face}<div class="moment-text"><b>${escape(title)}</b><p>${escape(moment.line)}</p></div></div><div class="moment-options" data-count="${moment.options.length}">${options}</div>`
    }
    if (model.phase === "inside") {
      const last = model.round >= ROUNDS
      const disabled = model.busy ? "disabled" : ""
      return `<div class="moment-options" data-count="2"><button class="ui-button ui-tonal" type="button" data-act="throw" ${disabled}>Throw water</button><button class="ui-button ui-filled ui-primary" type="button" data-act="leave" ${disabled}>${last ? "Last plunge!" : "Step outside"}</button></div>`
    }
    if (model.phase === "deck" && model.deckDone && !model.busy)
      return `<div class="moment-options" data-count="1"><button class="ui-button ui-filled ui-primary" type="button" data-act="inside">Back inside (round ${model.round + 1}/${ROUNDS})</button></div>`
    return ""
  }

  private renderTray(model: Evening) {
    const air = model.air
    const key = [
      model.phase,
      model.tricks.join(),
      air?.performed.join() ?? "",
      air?.current?.trick ?? "",
      air?.queued ?? "",
    ].join("|")
    this.write("tray", key, () => {
      $(this.root, "[data-tray]").innerHTML =
        model.tricks.length === 0
          ? `<div class="tray-empty">No tricks yet. Get hot enough to dream.</div>`
          : model.tricks
              .map((trick) => {
                const state = air?.performed.includes(trick)
                  ? "done"
                  : air?.current?.trick === trick
                    ? "active"
                    : air?.queued === trick
                      ? "queued"
                      : ""
                return `<div class="chip" data-state="${state}">${swipeSvg(TRICKS[trick].swipe)}<span>${TRICKS[trick].name}</span></div>`
              })
              .join("")
    })
  }

  private renderSwipe(model: Evening) {
    const moment = model.moment
    const trick = moment?.trick
    const box = $(this.root, "[data-swipe]")
    this.write("swipe", trick ? `${moment.id}:${trick}` : "", () => {
      box.hidden = !trick
      this.root.dataset.swiping = trick ? "on" : "off"
      if (!trick) return
      const info = TRICKS[trick]
      box.innerHTML = `
        <div class="swipe-card">
          <div class="swipe-glyph" data-swipe="${info.swipe}">${swipeSvg(info.swipe)}</div>
          <b>${SWIPE_WORD[info.swipe]}</b>
          <span>to learn ${escape(info.name.startsWith("The ") ? info.name.replace("The ", "the ") : `the ${info.name}`)}</span>
          <div class="swipe-timer"><i data-timer></i></div>
        </div>`
    })
    if (!trick || moment.until === undefined) return
    const total = moment.id === "lesson" ? 8 : 7
    const left = Math.max(0, (moment.until - model.time) / total)
    const bar = box.querySelector<HTMLElement>("[data-timer]")
    if (bar) bar.style.width = `${left * 100}%`
  }

  private renderHeat(model: Evening) {
    const heat = model.phase === "seat" ? 15 : model.heat
    const percent = Math.max(0, Math.min(100, heat))
    this.write("heat", percent.toFixed(0), () => {
      const bar = $(this.root, "[data-heat]")
      bar.style.width = `${percent}%`
      bar.dataset.stage = `${model.stage}`
      $(this.root, "[data-heat-word]").textContent =
        ["mild", "warm", "hot", "dreamy", "TOO HOT"][model.stage] ?? ""
    })
    const inside = model.phase === "inside"
    const tint = inside ? Math.max(0, Math.min(1, (heat - 30) / 70)) : 0
    const edge = inside ? Math.max(0, Math.min(1, (heat - 84) / 16)) : 0
    this.write("tint", tint.toFixed(2), () => {
      $(this.root, "[data-tint]").style.opacity = `${tint * 0.75}`
    })
    this.write("edge", edge.toFixed(2), () => {
      $(this.root, "[data-vignette]").style.setProperty("--edge", `${edge}`)
    })
    this.write("stage", `${inside ? model.stage : 0}`, () => {
      this.frame.dataset.stage = `${inside ? model.stage : 0}`
    })
    if (inside && model.stage >= 4 && model.time - this.lastBeat > 0.8) {
      this.lastBeat = model.time
      sfx("thud", 1)
    }
  }

  private say(
    who: number,
    kind: Speaker,
    text: string,
    model: Evening,
    sticky = false,
  ) {
    const existing = this.bubbles.find((bubble) => bubble.who === who)
    existing?.element.remove()
    this.bubbles = this.bubbles.filter((bubble) => bubble !== existing)
    const element = html(`<div class="bubble" data-kind="${kind}"></div>`)
    element.textContent = text
    $(this.root, "[data-bubbles]").append(element)
    this.bubbles.push({
      element,
      sticky,
      until: model.time + 2.6 + text.length * 0.035,
      who,
    })
    if (this.bubbles.length > 5) this.bubbles.shift()?.element.remove()
  }

  private renderBubbles(model: Evening) {
    const scene = this.scene
    if (!scene) return
    const speaker = model.moment?.speaker
    this.bubbles = this.bubbles.filter((bubble) => {
      const anchor = scene.anchor(bubble.who)
      const alive = bubble.sticky
        ? speaker === bubble.who
        : model.time <= bubble.until
      if (!alive || !anchor) {
        bubble.element.remove()
        return false
      }
      const point = scene.project(anchor.x, anchor.y)
      const offscreen = point.x < -0.05 || point.x > 1.05 || point.y > 1.05
      bubble.element.hidden = offscreen
      bubble.element.style.left = `${Math.min(80, Math.max(20, point.x * 100))}%`
      bubble.element.style.top = `${Math.max(16, point.y * 100)}%`
      bubble.element.style.translate = "0 0"
      return true
    })
    const placed: DOMRect[] = []
    for (const bubble of this.bubbles
      .filter((item) => !item.element.hidden)
      .toSorted(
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

  private bondPop(who: number, delta: number, model: Evening) {
    sfx(delta > 0 ? "happy" : "sad", 0.5)
    const chip = this.root.querySelector<HTMLElement>(
      `.person[data-id="${who}"]`,
    )
    if (chip) {
      chip.classList.remove("is-up", "is-down")
      void chip.offsetWidth
      chip.classList.add(delta > 0 ? "is-up" : "is-down")
    }
    const scene = this.scene
    const anchor = scene?.anchor(who)
    if (!scene || !anchor || !model.person(who)) return
    const point = scene.project(anchor.x, anchor.y - 2)
    if (point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return
    const element = html(
      `<div class="pop" data-tone="${delta > 0 ? "good" : "bad"}"></div>`,
    )
    element.textContent = `${delta > 0 ? "♥" : "✖"} ${signed(delta)}`
    element.style.left = `${point.x * 100}%`
    element.style.top = `${point.y * 100}%`
    $(this.root, "[data-pops]").append(element)
    setTimeout(() => element.remove(), 1500)
  }

  private toast(text: string) {
    for (const old of this.root.querySelectorAll(".toast")) old.remove()
    const element = html(`<div class="toast"></div>`)
    element.textContent = text
    $(this.root, "[data-pops]").append(element)
    setTimeout(() => element.remove(), 2400)
  }

  private stamp(title: string, line: string, swipe: Swipe) {
    const element = html(
      `<div class="stamp"><div class="swipe-glyph">${swipeSvg(swipe)}</div><b></b><span></span></div>`,
    )
    $(element, "b").textContent = title
    $(element, "span").textContent = line
    $(this.root, "[data-pops]").append(element)
    setTimeout(() => element.remove(), 2300)
  }

  private trickPop(text: string) {
    const element = html(`<div class="trick-pop"></div>`)
    element.textContent = text
    $(this.root, "[data-pops]").append(element)
    setTimeout(() => element.remove(), 1000)
  }

  private flash() {
    const flash = $(this.root, "[data-flash]")
    flash.classList.remove("is-on")
    void flash.offsetWidth
    flash.classList.add("is-on")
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
    const clear = () => context?.clearRect(0, 0, canvas.width, canvas.height)
    const draw = (points: Point[], color: string) => {
      if (!context) return
      clear()
      context.save()
      context.scale(devicePixelRatio, devicePixelRatio)
      context.lineCap = "round"
      context.lineJoin = "round"
      context.strokeStyle = color
      context.shadowColor = color
      context.shadowBlur = 16
      context.lineWidth = 10
      context.beginPath()
      points.forEach((point, index) =>
        index === 0
          ? context.moveTo(point.x, point.y)
          : context.lineTo(point.x, point.y),
      )
      context.stroke()
      context.restore()
    }
    const swiping = () => {
      const model = this.model()
      return model.phase === "air" || Boolean(model.moment?.trick)
    }
    canvas.addEventListener("pointerdown", (event) => {
      unlockSound()
      const model = this.model()
      if (!swiping() && model.phase !== "seat") return
      canvas.setPointerCapture(event.pointerId)
      model.slow = model.phase === "air"
      const point = local(event)
      this.stroke = { at: performance.now(), points: [point], start: point }
    })
    canvas.addEventListener("pointermove", (event) => {
      if (!this.stroke) return
      this.stroke.points.push(local(event))
      if (swiping()) draw(this.stroke.points, "#fff2c8")
    })
    canvas.addEventListener("pointerup", (event) => {
      const model = this.model()
      model.slow = false
      const stroke = this.stroke
      this.stroke = null
      if (!stroke) return
      const last = local(event)
      const moved = Math.hypot(last.x - stroke.start.x, last.y - stroke.start.y)
      if (model.phase === "seat") {
        clear()
        if (moved < 16 && performance.now() - stroke.at < 450) this.tap(event)
        return
      }
      const swipe = classify(stroke.points)
      if (!swipe && moved < 16) {
        clear()
        return
      }
      const accepted = model.swipe(swipe)
      draw(stroke.points, accepted ? "#9dff8a" : "#ff8a7a")
      setTimeout(() => {
        if (!this.stroke) clear()
      }, 300)
    })
    canvas.addEventListener("pointercancel", () => {
      this.model().slow = false
      this.stroke = null
      clear()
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

  private async verdict(verdict: Verdict, model: Evening) {
    if (this.busy) return
    this.busy = true
    if (verdict.fainted) await this.faint(verdict)
    else await sleep(1100)
    const ordered = verdict.cards.toSorted(
      (a, b) => Math.abs(b.total - 5) - Math.abs(a.total - 5),
    )
    const [first] = ordered
    const opposite = first
      ? ordered.find((card) => Math.abs(card.total - first.total) >= 4)
      : undefined
    this.onFreeze(true)
    if (first) await this.cutin(first, "left")
    if (opposite) await this.cutin(opposite, "right")
    this.onFreeze(false)
    await this.cards(verdict.cards)
    this.results(model)
    this.busy = false
  }

  private async faint(verdict: Verdict) {
    const screen = $(this.root, "[data-screen]")
    const names = verdict.cards
      .slice(0, 2)
      .map((card) => NAMES[card.judge])
      .join(" and ")
    screen.innerHTML = `<div class="screen-faint"><p data-line>You fainted.</p></div>`
    screen.hidden = false
    await sleep(1300)
    $(screen, "[data-line]").textContent =
      `${names || "Someone"} carry you out and drop you in the water.`
    await sleep(1700)
    sfx("bigSplash")
    await sleep(500)
    screen.hidden = true
  }

  private async cutin(card: Card, side: "left" | "right") {
    const cutin = $(this.root, "[data-cutin]")
    $<HTMLImageElement>(cutin, "[data-cutin-face]").src = this.face(card.judge)
    $(cutin, "[data-cutin-name]").textContent = NAMES[card.judge]
    $(cutin, "[data-cutin-word]").textContent = card.shout
    cutin.dataset.side = side
    cutin.style.setProperty("--judge", COLOR[card.judge])
    this.flash()
    cutin.hidden = false
    cutin.classList.remove("is-in")
    void cutin.offsetWidth
    cutin.classList.add("is-in")
    this.root.classList.remove("is-shaking")
    void this.root.offsetWidth
    this.root.classList.add("is-shaking")
    sting(card.total >= 5)
    await sleep(1250)
    cutin.classList.remove("is-in")
    await sleep(160)
    cutin.hidden = true
  }

  private async cards(cards: Card[]) {
    const box = $(this.root, "[data-cards]")
    box.innerHTML = ""
    for (const card of cards) {
      const bond =
        card.bond === 0
          ? ""
          : `<em data-mood="${Math.sign(card.bond)}">${card.bond > 0 ? "♥" : "✖"} ${signed(card.bond)}</em>`
      const element = html(`
        <div class="card" style="--judge:${COLOR[card.judge]}">
          <img alt="" src="${this.face(card.judge)}">
          <b>${card.total.toFixed(1)}</b>
          <small>dive ${card.dive.toFixed(1)}</small>
          ${bond}
          <span></span>
        </div>`)
      $(element, "span").textContent = card.reason
      box.append(element)
      sfx("thud", 1)
      await sleep(420)
    }
    const sum = cards.reduce((total, card) => total + card.total, 0)
    const footer = html(`
      <div class="cards-footer">
        <div class="cards-sum">${sum.toFixed(1)}</div>
        <button class="ui-button ui-filled ui-primary" type="button">How did the evening go?</button>
      </div>`)
    box.append(footer)
    sfx(sum >= 30 ? "fanfare" : "pop")
    await new Promise<void>((resolve) =>
      $(footer, "button").addEventListener("click", () => resolve(), {
        once: true,
      }),
    )
    box.innerHTML = ""
  }

  private results(model: Evening) {
    model.finish()
    const verdict = model.verdict
    const total = model.total
    const max = (verdict?.cards.length ?? 1) * 13
    const title =
      total >= max * 0.7
        ? "Legend of Hornstull"
        : total >= max * 0.5
          ? "A fine evening"
          : total >= max * 0.3
            ? "Mixed reviews"
            : "Never coming back"
    const rows = (verdict?.cards ?? [])
      .map(
        (card) =>
          `<li><img alt="" src="${this.face(card.judge)}"><span>${NAMES[card.judge]}</span><em data-mood="${Math.sign(card.bond)}">${hearts(card.bond)}</em><b>${card.total.toFixed(1)}</b></li>`,
      )
      .join("")
    const tricks = verdict?.fainted
      ? "You fainted before your plunge."
      : verdict?.tricks.length
        ? `Your plunge: ${verdict.tricks.map((trick) => TRICKS[trick].name).join(", ")}${verdict.belly ? " (belly flop)" : ""}.`
        : `No tricks${verdict?.belly ? ", and a belly flop" : ""}.`
    const screen = $(this.root, "[data-screen]")
    screen.innerHTML = `
      <div class="screen-card">
        <h1>${title}</h1>
        <p class="screen-total">${total.toFixed(1)}</p>
        <p class="screen-tag">${escape(tricks)} Hearts are what people thought of you. They're added to each score.</p>
        <ol class="screen-rows">${rows}</ol>
        <p class="screen-tag">This is a prototype. Tell Claude what felt fun, what was confusing and what was missing.</p>
        <button class="ui-button ui-filled ui-primary" type="button" data-again>Another evening</button>
      </div>`
    screen.hidden = false
    sfx("fanfare")
    $(screen, "[data-again]").addEventListener("click", () => this.onRestart())
  }

  private renderDebug(model: Evening) {
    if (Math.floor(model.time * 4) === Math.floor((model.time - 0.02) * 4))
      return
    $(this.root, "[data-debug]").textContent = [
      `phase ${model.phase}  round ${model.round}  heat ${model.heat.toFixed(1)}  stage ${model.stage}  t ${model.time.toFixed(1)}`,
      `steam ${model.steam.toFixed(2)}  crack ${model.crack}  tricks ${model.tricks.join(",") || "-"}`,
      `moment ${model.moment?.id ?? "-"}  busy ${model.busy}`,
      `room ${model.present.map((person) => `${person.kind}@${person.seat}${person.away ? "!" : ""}${person.out ? "^" : ""}(${person.bond})`).join(" ")}`,
      model.air
        ? `air ${model.air.t.toFixed(2)}/${model.air.duration.toFixed(2)} done ${model.air.performed.join(",") || "-"}`
        : "",
    ].join("\n")
  }
}
