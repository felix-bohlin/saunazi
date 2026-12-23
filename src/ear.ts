import type { EntryId } from "./notebook.ts"

/** Where a sound comes from, as fractions of the dark that can be seen. */
export type Place = readonly [x: number, y: number]

/** Something so faint that it is only heard by listening right there. */
export type Faint = { at: Place; id: EntryId; text: string }

/** Where everything is in the dark, seen from the woodshed. */
export const FROM = {
  behindLockers: [0.8, 0.08],
  belowFloor: [0.2, 0.82],
  corner: [0.72, 0.4],
  deck: [0.64, 0.44],
  farOut: [0.86, 0.18],
  ladder: [0.52, 0.78],
  lockers: [0.68, 0.3],
  sauna: [0.26, 0.5],
  swan: [0.62, 0.62],
} satisfies Record<string, Place>

/** How long the ear has to rest on a faint sound to make it out. */
const REST = 0.45

type Spot = {
  at: Place
  element: HTMLElement
  faint: Faint | null
  rested: number
}

/**
 * Listening in the dark. The ear follows the finger or the mouse. A sound is a
 * blur until the ear is near it.
 */
export class Ear {
  private readonly layer: HTMLElement
  private readonly ring: HTMLElement
  private readonly caught: (faint: Faint) => void
  private readonly touch: HTMLElement
  private spots: Spot[] = []
  private point: { x: number; y: number } | null = null

  constructor(
    layer: HTMLElement,
    touch: HTMLElement,
    caught: (faint: Faint) => void,
  ) {
    this.layer = layer
    this.touch = touch
    this.caught = caught
    layer.innerHTML = `<i class="ear"></i>`
    this.ring = layer.firstElementChild as HTMLElement
    this.ring.hidden = true
    layer.hidden = false
    for (const type of ["pointerdown", "pointermove"] as const)
      touch.addEventListener(type, this.follow)
  }

  private readonly follow = (event: PointerEvent) => {
    const box = this.layer.getBoundingClientRect()
    this.point = { x: event.clientX - box.left, y: event.clientY - box.top }
    this.ring.hidden = false
    this.ring.style.translate = `${this.point.x}px ${this.point.y}px`
    this.listen(0)
  }

  private spot(at: Place, text: string, kind: string, faint: Faint | null) {
    const element = document.createElement("div")
    element.className = "heard"
    element.dataset.kind = kind
    element.innerHTML = `<i></i><span></span>`
    element.style.left = `${at[0] * 100}%`
    element.style.top = `${at[1] * 100}%`
    element.style.setProperty("--side", `${-at[0] * 100}%`)
    ;(element.lastElementChild as HTMLElement).textContent = text
    this.layer.append(element)
    this.spots.push({ at, element, faint, rested: 0 })
    return element
  }

  /** Lets something sound, and the faint things that sound at the same time. */
  begin(at: Place, text: string, kind: string, faint: readonly Faint[]) {
    this.hushed()
    this.spot(at, text, kind, null)
    for (const each of faint) this.spot(each.at, each.text, "faint", each)
    this.listen(0)
  }

  /** What is loud enough is heard in the end, wherever the ear is. */
  clear() {
    for (const { element, faint } of this.spots)
      if (!faint) element.classList.add("is-clear")
  }

  /** The keeper made this out. The other faint sounds are lost. */
  catch(id: EntryId) {
    for (const { element, faint } of this.spots) {
      if (!faint) continue
      element.classList.add(faint.id === id ? "is-clear" : "is-gone")
    }
    this.spots = this.spots.filter(({ faint }) => !faint)
  }

  /** Lets what sounds now die away. */
  hushed() {
    for (const { element } of this.spots) this.fade(element)
    for (const old of this.layer.querySelectorAll<HTMLElement>(".heard"))
      this.fade(old)
    this.spots = []
  }

  private fade(element: HTMLElement) {
    element.classList.add("is-gone")
    setTimeout(() => element.remove(), 600)
  }

  /** Called every frame, with the time since the last. */
  listen(seconds: number) {
    const { point } = this
    if (!point) return
    const { clientHeight, clientWidth } = this.layer
    const reach = Math.max(70, Math.min(clientWidth, clientHeight * 1.4) * 0.22)
    for (const spot of this.spots) {
      const away = Math.hypot(
        spot.at[0] * clientWidth - point.x,
        spot.at[1] * clientHeight - point.y,
      )
      const near = away < reach
      if (!spot.faint) {
        if (near) spot.element.classList.add("is-clear")
        continue
      }
      spot.element.classList.toggle("is-near", near)
      spot.rested = near ? spot.rested + seconds : 0
      if (spot.rested < REST) continue
      this.caught(spot.faint)
      return
    }
  }

  close() {
    for (const type of ["pointerdown", "pointermove"] as const)
      this.touch.removeEventListener(type, this.follow)
    this.layer.hidden = true
    this.layer.innerHTML = ""
  }
}
