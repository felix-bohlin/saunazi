import { copyText } from "./clipboard.ts"
import { t } from "./language.ts"
import { updatedLine } from "./renamed.ts"
import { soundState } from "./sound.ts"

const KEY = "ladles-log"
const LIMIT = 800
const SAVE_DELAY = 1000

const stamp = () => {
  const seconds = performance.now() / 1000
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, "0")}`
}

/** What happened, newest last, kept across reloads so a crash can be pasted. */
export class Journal {
  private lines: string[] = []
  private saving: number | null = null
  /** Set while old moves are played again, which are in the log already. */
  quiet = false
  /** Called with everything that goes wrong. */
  onError: ((text: string) => void) | null = null

  constructor() {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
      if (Array.isArray(saved))
        this.lines = saved.map((line) => updatedLine(String(line)))
    } catch {
      this.lines = []
    }
    this.add(`-- page loaded ${location.pathname}${location.search}`)
    document.addEventListener("visibilitychange", () => {
      this.add(document.hidden ? "-- page hidden" : "-- page shown")
      if (document.hidden) this.save()
    })
    // A reload does not hide the page first, and the last second is in it.
    window.addEventListener("pagehide", () => this.save())
    window.addEventListener("error", (event) => {
      // Only says that a size is reported a frame late, which does no harm.
      if (event.message.startsWith("ResizeObserver loop")) return
      this.error(event.error ?? event.message)
    })
    window.addEventListener("unhandledrejection", (event) =>
      this.error(event.reason),
    )
  }

  add(text: string) {
    if (this.quiet) return
    this.lines.push(`${stamp()} ${text}`)
    if (this.lines.length > LIMIT) this.lines.splice(0, 1)
    this.saving ??= window.setTimeout(() => this.save(), SAVE_DELAY)
  }

  clear() {
    this.lines = []
    this.save()
  }

  text(state: object, replay: string) {
    return [
      "Saunazi log",
      `build ${BUILD_ID}, ${innerWidth}x${innerHeight}@${devicePixelRatio}`,
      navigator.userAgent,
      `audio ${soundState()}`,
      `now ${JSON.stringify(state)}`,
      replay,
      "",
      ...this.lines,
    ].join("\n")
  }

  /** Says on the button that it was copied, and gives back whether it was. */
  async copy(text: string, button: HTMLElement) {
    const label = button.textContent
    const refused = await copyText(text, button)
    if (refused) {
      this.add(`-- could not copy: ${refused}`)
      return false
    }
    button.textContent = t("Kopierad!")
    window.setTimeout(() => {
      button.textContent = label
    }, 2000)
    return true
  }

  private error(error: unknown) {
    const text =
      error instanceof Error
        ? `${error.message}\n${error.stack ?? ""}`
        : String(error)
    // A broken frame can throw the same error sixty times a second.
    if (this.lines.at(-1)?.endsWith(`!! ${text}`)) return
    this.quiet = false
    this.add(`!! ${text}`)
    this.onError?.(text)
    this.save()
  }

  private save() {
    if (this.saving !== null) clearTimeout(this.saving)
    this.saving = null
    try {
      localStorage.setItem(KEY, JSON.stringify(this.lines))
    } catch {
      // storage may be full or unavailable
    }
  }
}
