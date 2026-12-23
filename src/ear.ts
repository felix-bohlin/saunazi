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

/** How far a finger hides things to each side of it, and above it. */
const FINGER = 52
/** How far below the finger the hand goes on. */
const HAND = 150
const MARGIN = 8

type Box = { h: number; w: number; x: number; y: number }

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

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
  /** Everything that sounds now, including what has been caught. */
  private sounding: Spot[] = []
  /** True for a finger, which hides what is under it. A mouse does not. */
  private hides = false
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
    this.hides = event.pointerType !== "mouse"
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
    const spot = { at, element, faint, rested: 0 }
    this.spots.push(spot)
    this.sounding.push(spot)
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
    this.sounding = []
  }

  /** Moves what can be read out from under the finger. */
  private uncover() {
    const { point } = this
    if (!point || !this.hides) return
    const { clientHeight, clientWidth } = this.layer
    const hand = {
      h: FINGER + HAND,
      w: FINGER * 2,
      x: point.x - FINGER,
      y: point.y - FINGER,
    }
    const taken: Box[] = []
    for (const { at, element } of this.sounding) {
      if (!element.classList.contains("is-clear")) continue
      const text = element.lastElementChild as HTMLElement
      const [w, h] = [text.offsetWidth, text.offsetHeight]
      const home = {
        h,
        w,
        x: element.offsetLeft - at[0] * element.offsetWidth + text.offsetLeft,
        y: element.offsetTop + text.offsetTop,
      }
      const box = { ...home }
      if (overlap(box, hand)) {
        box.y = hand.y - h
        for (const other of taken)
          if (overlap(box, other)) box.y = other.y - h - MARGIN
        // There is no room above it, so it goes to the side with more room.
        if (box.y < MARGIN) {
          box.y = Math.max(MARGIN, Math.min(home.y, clientHeight - h - MARGIN))
          box.x =
            point.x > clientWidth / 2 ? hand.x - w - MARGIN : hand.x + hand.w
          box.x = Math.max(MARGIN, Math.min(box.x, clientWidth - w - MARGIN))
        }
      }
      taken.push(box)
      text.style.translate = `${box.x - home.x}px ${box.y - home.y}px`
    }
  }

  private fade(element: HTMLElement) {
    element.classList.add("is-gone")
    setTimeout(() => element.remove(), 600)
  }

  /** Called every frame, with the time since the last. */
  listen(seconds: number) {
    this.attend(seconds)
    this.uncover()
  }

  private attend(seconds: number) {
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
