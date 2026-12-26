/** Something in the scene that can be done without pointing at it. */
export type Way = { act: () => void; label: string }

/** Where the player can go on, in the order that it covers what is below. */
const NEXT = [
  "[data-screen]:not(.is-leaving) :is([data-on], .start .ui-primary, h1)",
  "[data-closeup] .is-steamy .steam-wipe button",
  "[data-closeup] [data-on]",
  "[data-choices]:not(:empty)",
  "[data-dialog] [data-on]",
  "[data-ways] button",
]

/** What is laid over the night, and has the focus until it is put down. */
const OVER = "[data-sheet], [data-note], [data-drawer]"

const isSeen = (element: Element) =>
  element.isConnected && element.checkVisibility()

/**
 * Lets the night be played without seeing or pointing at it. What is tapped in
 * the scene is there as buttons too, and the focus goes along with the story.
 */
export class Reach {
  private readonly root: HTMLElement
  private readonly box: HTMLElement
  private shown = ""
  /**
   * Whether the player goes from button to button. Those who tap the scene, or
   * press a key wherever they are, are left without a focus.
   */
  private holds = false

  constructor(root: HTMLElement) {
    this.root = root
    this.box = root.querySelector("[data-ways]")!
    document.addEventListener("focusin", ({ target }) => {
      if ((target as Element).matches("button, input, summary"))
        this.holds = true
    })
    root.addEventListener("pointerdown", ({ target }) => {
      if (!(target as Element).closest("button")) this.letGo()
    })
    for (const over of root.querySelectorAll<HTMLElement>(
      "[data-sheet], [data-note]",
    ))
      new MutationObserver(() => this.enter(over)).observe(over, {
        attributeFilter: ["hidden"],
        attributes: true,
      })
  }

  letGo() {
    this.holds = false
  }

  /** What was opened is named after its heading, and is where the focus is. */
  private enter(over: HTMLElement) {
    if (over.hidden) return
    const name = over.querySelector("h2, p")?.textContent
    // A field in it says what it is for by itself, and has the focus.
    if (name && !over.querySelector("textarea"))
      over.setAttribute("aria-label", name)
    else over.removeAttribute("aria-label")
    if (!over.contains(document.activeElement))
      over.focus({ preventScroll: true })
  }

  /** Puts up what can be done in the scene, unless it is up already. */
  offer(ways: Way[]) {
    const labels = ways.map(({ label }) => label).join("\n")
    if (labels === this.shown) return
    this.shown = labels
    this.box.replaceChildren(
      ...ways.map(({ act, label }) => {
        const button = document.createElement("button")
        button.className = "ui-button ui-tonal"
        button.type = "button"
        button.textContent = label
        button.addEventListener("click", act)
        return button
      }),
    )
  }

  /** Finds the focus a new place when what had it is gone. */
  follow() {
    if (!this.holds) return
    const { activeElement: active, body } = document
    if (active && active !== body && isSeen(active)) return
    if ([...this.root.querySelectorAll(OVER)].some(isSeen)) return
    for (const place of NEXT) {
      const next = [...this.root.querySelectorAll<HTMLElement>(place)].find(
        isSeen,
      )
      if (!next) continue
      next.focus({ preventScroll: true })
      return
    }
  }
}
