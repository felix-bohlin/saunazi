import type { SimEvent } from "../sim/types.ts"
import { speech } from "../i18n/index.ts"
import type { NightScene } from "../game/night-scene.ts"
import { html, toStage } from "./dom.ts"

type Speech = Extract<SimEvent, { type: "speech" }>

type Bubble = {
  actor: Speech["actor"]
  element: HTMLElement
  id: number
  until: number
}

const MAX = 4
const DURATION = { guest: 2.4, host: 2, nazi: 3.2, visitor: 3 }

export class Bubbles {
  readonly root: HTMLOListElement
  readonly popups: HTMLElement
  private bubbles: Bubble[] = []
  private clock = 0

  constructor() {
    this.root = html(
      '<ol class="bubbles ui-message-list layer" role="log" aria-live="polite"></ol>',
    ) as HTMLOListElement
    this.popups = html('<div class="popups layer" aria-hidden="true"></div>')
  }

  clear() {
    this.bubbles = []
    this.root.replaceChildren()
    this.popups.replaceChildren()
  }

  say(event: Speech) {
    const existing = this.bubbles.find(
      (bubble) => bubble.actor === event.actor && bubble.id === event.id,
    )
    if (existing) this.remove(existing)
    while (this.bubbles.length >= MAX) {
      const oldest =
        this.bubbles.find((bubble) => bubble.actor !== "nazi") ??
        this.bubbles[0]
      if (!oldest) break
      this.remove(oldest)
    }
    const text = speech(event.key, Math.random())
    const element = html(
      `<li class="ui-message is-${event.actor}"><div class="ui-content"><p></p></div></li>`,
    )
    const paragraph = element.querySelector("p")
    if (paragraph) paragraph.textContent = text
    if (event.actor === "nazi") element.lang = "de-x-germlish"
    element.style.opacity = "0"
    this.root.append(element)
    this.bubbles.push({
      actor: event.actor,
      element,
      id: event.id,
      until: this.clock + DURATION[event.actor],
    })
  }

  popup(amount: number, x: number, y: number) {
    const element = html(
      `<span class="${amount < 0 ? "is-bad" : ""}">${amount > 0 ? "+" : ""}${amount}</span>`,
    )
    Object.assign(element.style, toStage(x, y))
    element.addEventListener("animationend", () => element.remove())
    this.popups.append(element)
  }

  private remove(bubble: Bubble) {
    bubble.element.remove()
    this.bubbles = this.bubbles.filter((candidate) => candidate !== bubble)
  }

  frame(scene: NightScene, seconds: number) {
    this.clock += seconds
    for (const bubble of this.bubbles) {
      const anchor = scene.anchor(bubble.actor, bubble.id)
      if (!anchor || this.clock > bubble.until) {
        this.remove(bubble)
        continue
      }
      const x = Math.min(352, Math.max(32, anchor.x))
      Object.assign(
        bubble.element.style,
        toStage(x, Math.max(20, anchor.y - 2)),
      )
      bubble.element.style.opacity =
        this.clock > bubble.until - 0.25 ? "0" : "1"
    }
  }
}
