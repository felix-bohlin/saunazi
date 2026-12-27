import { BEAT_MS, beatsOf, delivery, startsOf } from "./delivery.ts"
import { moodsOf, type Faced, type Feeling, type Feelings } from "./feelings.ts"
import { textSpeed, typingAt } from "./pace.ts"
import { paginate } from "./pages.ts"
import { SILENCE, type Portrait } from "./portrait.ts"
import { sfx } from "./sound.ts"

/** How high each of them speaks, where 1 is the keeper. */
const VOICES: Record<Faced, number> = {
  agda: 1.18,
  tommy: 0.92,
  elseMarie: 1.42,
  kallfors: 0.68,
  keeper: 1,
  kling: 0.8,
  kullberg: 1.08,
  pertti: 0.74,
  vivi: 1.6,
}

/** What feelings do to a voice. */
const TREMBLE: Record<Feeling, number> = {
  angry: 0.9,
  calm: 1,
  cold: 0.86,
  doubtful: 1.02,
  happy: 1.06,
  sad: 0.92,
  scared: 1.18,
  shy: 1.05,
  sly: 0.98,
  smug: 0.96,
  stern: 0.95,
  surprised: 1.14,
  thoughtful: 0.98,
  tired: 0.92,
  uneasy: 1.08,
  warm: 1.03,
}

/** How many letters a mouth looks ahead to, which is about a syllable. */
const LETTERS = 5

/** The least milliseconds a face is up before the same line changes it. */
const LEAST_WORN = 450

/** What a line is written on. */
export type Paper = {
  /** Tells what fits on it now, or nothing if there is no room to measure. */
  measure(): ((text: string) => boolean) | null
  /** Its size now, or nothing if it is out of sight. */
  size(): string
  feel(feeling: Feeling): void
  /** All of a page is there from the start, so that no word changes rows. */
  write(typed: string, untyped: string): void
  /** Which page is up, once it has been turned to. */
  turned(page: number, pages: number): void
  typing(on: boolean): void
}

type Host = {
  /** Whether there is no time to type. */
  hurried(): boolean
  /** Whether the player has already gone on from the line. */
  isRead(): boolean
  /** Something new to read came up. */
  onNew(): void
  talks(on: boolean): void
}

/**
 * A line as it is told: split into pages that fit, and typed out in time with
 * the face and the voice of whoever says it.
 */
export class LineBox {
  private typing: ReturnType<typeof setInterval> | null = null
  /** How high whoever is talking speaks, if someone is. */
  private voice = 0
  private spoken = delivery("")
  /** The silences of each page. */
  private beats: Map<number, number>[] = []
  /** What whoever speaks feels at each letter. */
  private moods: (letter: number) => Feeling = () => "calm"
  private pages = [""]
  /** Where each page starts in the line. */
  private starts = [0]
  private at = 0
  /** The furthest page of the line that has been shown. */
  private reached = 0
  private size = ""

  constructor(
    private readonly paper: Paper,
    private readonly face: Pick<
      Portrait,
      "breathe" | "quiet" | "say" | "show" | "turn"
    >,
    private readonly host: Host,
  ) {}

  /** The whole line, without its marks. */
  get text() {
    return this.spoken.text
  }

  /** The page that is up. */
  get page() {
    return this.pages[this.at] ?? ""
  }

  get isFirst() {
    return this.at === 0
  }

  get isTyping() {
    return this.typing !== null
  }

  /** Begins a line. It is only heard if it is said `aloud`. */
  tell(who: Faced | null, text: string, feelings: Feelings, aloud: boolean) {
    this.spoken = delivery(text)
    this.moods = moodsOf(text, feelings)
    this.face.show(who, this.moods(0))
    this.voice = who && aloud ? VOICES[who] : 0
    this.split()
    this.reached = 0
    this.turnTo(0)
  }

  /** Turns to the next page. False if this is the last one. */
  turn() {
    if (this.at >= this.pages.length - 1) return false
    this.turnTo(this.at + 1)
    return true
  }

  /** Leafs through a line that has been read. False if it is all in view. */
  leaf() {
    if (this.pages.length < 2) return false
    this.show((this.at + 1) % this.pages.length)
    return true
  }

  /** Goes to the end of the line at once. */
  finish() {
    this.show(this.pages.length - 1)
  }

  /** Shows the rest of the page at once. */
  stop() {
    if (this.typing) {
      clearInterval(this.typing)
      this.host.onNew()
    }
    this.typing = null
    this.host.talks(false)
    this.paper.write(this.page, "")
    this.paper.typing(false)
    this.feel(this.at, this.page.length - 1)
    this.face.quiet()
  }

  /** Splits the line again if the box or font changed, at the same words. */
  refit(always = false) {
    const size = this.paper.size()
    if (!size || (!always && this.size === size)) return
    const { at, pages, reached } = this
    this.split()
    if (this.pages.join("\n") === pages.join("\n")) {
      if (!this.typing) this.stop()
      return
    }
    const now = (old: number) => {
      const before = pages.slice(0, old).join(" ").length
      let end = 0
      const found = this.pages.findIndex((part) => {
        end += part.length + 1
        return end > before + 1
      })
      return found < 0 ? this.pages.length - 1 : found
    }
    const done = reached === pages.length - 1 && this.host.isRead()
    this.reached = done ? this.pages.length - 1 : now(reached)
    this.show(at === pages.length - 1 && done ? this.reached : now(at))
  }

  private split() {
    this.size = this.paper.size()
    const fits = this.paper.measure()
    this.pages = fits ? paginate(this.text, fits) : [this.text]
    this.beats = beatsOf(this.spoken, this.pages)
    this.starts = startsOf(this.text, this.pages)
  }

  /** What someone feels once they have come to a letter of a page. */
  private moodAt(page: number, letter: number) {
    return this.moods((this.starts[page] ?? 0) + letter)
  }

  private feel(page: number, letter: number) {
    const feeling = this.moodAt(page, letter)
    this.face.turn(feeling)
    this.paper.feel(feeling)
    return feeling
  }

  private show(page: number) {
    this.turnTo(page)
    this.stop()
  }

  private turnTo(page: number) {
    const text = this.pages[page] ?? ""
    this.at = page
    this.host.onNew()
    this.reached = Math.max(this.reached, page)
    this.paper.turned(page, this.pages.length)
    if (this.typing) clearInterval(this.typing)
    this.paper.typing(true)
    this.paper.write("", text)
    let index = 0
    let pause = 0
    let silent = false
    let ticks = 0
    const beats = [...(this.beats[page] ?? [])]
    const { atOnce, tick, voiced } = typingAt(textSpeed(), this.spoken.slow)
    // What comes at once has the face that it ends with from the start.
    const first = atOnce ? (beats[0]?.[0] ?? text.length) - 1 : 0
    let face = this.feel(page, first)
    /** Steps since the face changed. */
    let worn = 0
    if (this.host.hurried()) {
      this.stop()
      return
    }
    this.host.talks(true)
    this.typing = setInterval(() => {
      worn++
      if (pause-- > 0) {
        this.face.breathe(silent)
        return
      }
      const from = index
      index += atOnce ? text.length : 2
      // A breath after a sentence, and a shorter one after a comma.
      const stop = !atOnce && /[,.!?…](?=\s)/.exec(text.slice(from, index + 1))
      if (stop) {
        index = from + stop.index + 1
        pause = stop[0] === "," ? 3 : 7
        // A face that is gone at once is only a flicker.
        if (this.moodAt(page, index + 1) !== face)
          pause = Math.max(pause, Math.ceil(LEAST_WORN / tick) - worn)
      }
      const beat = beats.find(([at]) => at > from && at <= index)
      if (beat) {
        index = beat[0]
        pause = Math.round((beat[1] * BEAT_MS) / tick)
      }
      silent = pause * tick >= SILENCE
      const feeling = this.feel(page, index - 1)
      if (feeling !== face) {
        face = feeling
        worn = 0
      }
      this.face.say(text.slice(from, from + LETTERS))
      if (
        ticks++ % voiced === 0 &&
        this.voice &&
        /\p{L}/u.test(text[from] ?? "")
      )
        sfx("voice", this.voice * TREMBLE[feeling])
      this.paper.write(text.slice(0, index), text.slice(index))
      if (index >= text.length) this.stop()
    }, tick)
  }
}

/** The box in the page that lines are told in. */
export const paperIn = (dialog: HTMLElement): Paper => {
  const target = dialog.querySelector<HTMLElement>("[data-text]")!
  const number = dialog.querySelector<HTMLElement>("[data-page]")!
  const shown = document.createTextNode("")
  const rest = document.createElement("span")
  rest.className = "is-untyped"
  return {
    feel: (feeling) => {
      if (dialog.dataset.feeling !== feeling) dialog.dataset.feeling = feeling
    },
    measure: () => {
      const room = target.clientHeight
      if (!room) return null
      // Letters may reach a little below the last line without being cut off.
      return (text) => {
        target.textContent = text
        return target.scrollHeight <= room + 4
      }
    },
    size: () => {
      const { clientHeight, clientWidth } = dialog
      return clientHeight ? `${clientWidth}x${clientHeight}` : ""
    },
    turned: (page, pages) => {
      number.hidden = pages < 2
      number.textContent = `${page + 1}/${pages}`
    },
    typing: (on) => dialog.classList.toggle("is-typing", on),
    write: (typed, untyped) => {
      if (!untyped) {
        target.textContent = typed
        return
      }
      shown.data = typed
      rest.textContent = untyped
      if (rest.parentNode !== target) target.replaceChildren(shown, rest)
    },
  }
}
