/** Enough for a reader that lags behind, and no more to come across later. */
const KEPT = 6

/**
 * Tells a screen reader what others see happen. Nothing in it is shown. It is
 * read as it comes in, without taking the player from where they are.
 */
export class Aloud {
  private readonly box: HTMLElement

  constructor(box: HTMLElement) {
    this.box = box
  }

  say(text: string, who = "") {
    // Marks that stand for a count would be read out one by one.
    const words = text.replace(/[●○]+/g, "").trim()
    if (!words) return
    const line = document.createElement("p")
    line.textContent = who ? `${who}: ${words}` : words
    this.box.append(line)
    while (this.box.childElementCount > KEPT) this.box.firstChild?.remove()
  }
}
