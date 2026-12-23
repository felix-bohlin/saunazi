/** Steam is this many pixels across. Coarse, like everything else here. */
const ACROSS = 44
/** How much has to be wiped before the rest goes by itself. */
const ENOUGH = 0.55

/** Steam over a picture, to be wiped away with a finger or the mouse. */
export class Steam {
  readonly canvas = document.createElement("canvas")
  private readonly context = this.canvas.getContext("2d")
  private readonly left: Set<number>
  private readonly total: number
  private last: { x: number; y: number } | null = null
  /** Whether there is still steam in the way. */
  covers = true
  private wiped = false

  constructor(ratio: number, wiped: () => void) {
    const { canvas, context } = this
    canvas.className = "steam"
    canvas.width = ACROSS
    canvas.height = Math.round(ACROSS * ratio)
    this.total = canvas.width * canvas.height
    this.left = new Set(Array.from({ length: this.total }, (_, i) => i))
    if (context)
      for (const at of this.left) {
        const x = at % ACROSS
        const y = Math.floor(at / ACROSS)
        const thick =
          Math.sin(x * 0.31 + y * 0.17) + Math.sin(y * 0.4 - x * 0.1)
        const light = thick + ((x + y) % 2 ? 0.35 : -0.35)
        context.fillStyle =
          light > 0.6 ? "#e4ebf2" : light > -0.7 ? "#d0dae6" : "#bccad9"
        context.fillRect(x, y, 1, 1)
      }
    const wipe = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && !event.buttons) {
        this.last = null
        return
      }
      const box = canvas.getBoundingClientRect()
      const to = {
        x: ((event.clientX - box.left) / box.width) * canvas.width,
        y: ((event.clientY - box.top) / box.height) * canvas.height,
      }
      const from = this.last ?? to
      const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y)) || 1
      for (let step = 0; step <= steps; step++)
        this.rub(
          from.x + ((to.x - from.x) * step) / steps,
          from.y + ((to.y - from.y) * step) / steps,
        )
      this.last = to
      if (this.left.size > this.total * (1 - ENOUGH) || this.wiped) return
      this.clear()
      wiped()
    }
    canvas.addEventListener("pointerdown", (event) => {
      this.last = null
      canvas.setPointerCapture(event.pointerId)
      wipe(event)
    })
    canvas.addEventListener("pointermove", wipe)
    canvas.addEventListener("click", (event) => event.stopPropagation())
  }

  private rub(cx: number, cy: number) {
    const reach = 5
    for (let y = -reach; y <= reach; y++)
      for (let x = -reach; x <= reach; x++) {
        if (x * x + y * y > reach * reach) continue
        const px = Math.round(cx + x)
        const py = Math.round(cy + y)
        if (px < 0 || py < 0 || px >= ACROSS || py >= this.canvas.height)
          continue
        if (this.left.delete(py * ACROSS + px))
          this.context?.clearRect(px, py, 1, 1)
      }
  }

  /** Whoever is still rubbing gets a moment before a tap means "go on". */
  clear(after = 600) {
    this.canvas.classList.add("is-wiped")
    this.wiped = true
    if (after) setTimeout(() => (this.covers = false), after)
    else this.covers = false
  }
}
