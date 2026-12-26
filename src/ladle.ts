/** How far up the finger has to go, in pixels, to throw. */
const LEAST = 48
const FAR = 150

/**
 * A ladle of water to throw with a swipe. It can also be thrown with the
 * button under the scene, for those who would rather press.
 */
export class Ladle {
  private readonly grip = document.createElement("div")
  private readonly thrown: (force: number) => void
  private from: { id: number; y: number } | null = null
  private lifted = 0
  private done = false

  constructor(
    view: HTMLElement,
    image: string,
    thrown: (force: number) => void,
  ) {
    const { grip } = this
    this.thrown = thrown
    grip.className = "ladles-ladle"
    grip.innerHTML = `<i class="ladle-way" aria-hidden="true">▲</i><img class="ladle" alt="" draggable="false">`
    ;(grip.lastElementChild as HTMLImageElement).src = image
    grip.addEventListener("pointerdown", (event) => {
      if (this.done) return
      this.from = { id: event.pointerId, y: event.clientY }
      grip.setPointerCapture(event.pointerId)
      grip.classList.add("is-held")
    })
    grip.addEventListener("pointermove", (event) => {
      if (event.pointerId !== this.from?.id) return
      this.lifted = Math.max(0, this.from.y - event.clientY)
      this.lift(Math.min(FAR, this.lifted))
      grip.classList.toggle("is-hard", this.lifted >= FAR)
    })
    grip.addEventListener("pointerup", () => this.release())
    // The finger turned out to be one of two that zoom.
    grip.addEventListener("pointercancel", () => {
      this.lifted = 0
      this.release()
    })
    view.append(grip)
  }

  private lift(by: number) {
    this.grip.style.setProperty("--lift", `${-by}px`)
  }

  private release() {
    if (!this.from || this.done) return
    this.from = null
    this.grip.classList.remove("is-held")
    if (this.lifted < LEAST) this.lift(0)
    else this.thrown(this.lifted >= FAR ? 2 : 1)
    this.lifted = 0
  }

  /** Takes the ladle away without throwing it. */
  putDown() {
    this.done = true
    this.grip.remove()
  }

  /** The ladle flies off towards the stones. */
  close() {
    const { grip } = this
    this.done = true
    grip.classList.remove("is-held")
    grip.classList.add("is-thrown")
    setTimeout(() => grip.remove(), 450)
  }
}
