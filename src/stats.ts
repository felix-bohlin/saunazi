import { language } from "./language.ts"
import {
  LIMITS,
  type Logged,
  type PlayBatch,
  type PlayEvent,
} from "./play-log.ts"

const OFF = "ladles-stats-off"
const EVERY = 15_000

const wish = () => {
  try {
    return localStorage.getItem(OFF)
  } catch {
    return null
  }
}

export const isCounted = () => wish() !== "1"

/** Only the wish to be counted or not is kept in the browser. */
export const setCounted = (on: boolean) => {
  try {
    localStorage.setItem(OFF, on ? "0" : "1")
  } catch {
    return
  }
}

/** Whoever opens /dev makes the game, so they only count if they ask to. */
export const leaveOutMaker = () => {
  if (wish() === null) setCounted(false)
}

/** Nights that nobody plays, or that are only a test, say nothing. */
const isTest = () => {
  const params = new URLSearchParams(location.search)
  return (
    !params.has("stats") &&
    (params.has("auto") || params.has("from") || "ladlesStep" in window)
  )
}

/** Whether the browser asks for the visit not to be counted, whatever is wished here. */
export const asksNotTo = () =>
  (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ===
  true

const device = (): PlayBatch["device"] => {
  if (!matchMedia("(pointer: coarse)").matches) return "computer"
  return Math.min(screen.width, screen.height) < 600 ? "phone" : "tablet"
}

const madeUp = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")

type Now = { chapter: string; level: number | null; waitingFor: string }

/**
 * Tells how the night is going, so that it can be made better. It never holds
 * the keeper's name, and nothing ties one visit to another.
 */
export class Stats {
  /** Set while old moves are played again, which have been counted already. */
  quiet = false
  private readonly now: () => Now
  private readonly visit = madeUp()
  private readonly able = !isTest() && !asksNotTo()
  private waiting: PlayEvent[] = []
  private seq = 0
  private sending = false
  private last = performance.now()
  private hiddenAt: number | null = null
  private ended = false
  private asked = { prompt: "", value: "" }

  constructor(now: () => Now) {
    this.now = now
    if (!this.able) return
    window.setInterval(() => void this.send(), EVERY)
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (this.seq > 0) this.add("away", this.now().waitingFor)
        this.hiddenAt = performance.now()
        void this.send()
      } else if (this.hiddenAt !== null) {
        // Time away is not time spent on the question.
        this.last += performance.now() - this.hiddenAt
        this.hiddenAt = null
      }
    })
  }

  add(kind: Logged, prompt = "", value = "") {
    if (this.quiet || !this.able || !isCounted()) return
    if (this.seq >= LIMITS.visit) return
    const at = performance.now()
    const { chapter, level } = this.now()
    this.waiting.push({
      at: Math.round(at / 1000),
      chapter,
      kind,
      level,
      prompt: prompt.slice(0, LIMITS.text),
      seconds: Math.max(0, Math.round((at - this.last) / 100) / 10),
      seq: this.seq++,
      value: value.slice(0, LIMITS.text),
    })
    this.last = at
  }

  /** A chapter begins, from its top or where the player left it. */
  chapter(resumed: boolean) {
    this.add(resumed ? "resume" : this.ended ? "again" : "start")
  }

  /** The player answered something. What came of it may follow. */
  answered(kind: Logged, prompt: string, value: string) {
    if (this.quiet) return
    this.asked = { prompt, value }
    this.add(kind, prompt, value)
  }

  /** What was answered last was not right, or only almost. */
  missed(kind: "lost" | "near" | "wrong" = "wrong") {
    this.add(kind, this.asked.prompt, this.asked.value)
  }

  end(ending: string) {
    this.add("end", "", ending)
    this.ended = true
  }

  /** Forgets what has not been sent, for someone who does not want to share. */
  drop() {
    this.waiting = []
  }

  private async send() {
    if (this.sending || this.waiting.length === 0) return
    const events = this.waiting.slice(0, LIMITS.batch)
    const batch: PlayBatch = {
      build: BUILD_ID,
      device: device(),
      events,
      language,
      visit: this.visit,
    }
    this.sending = true
    try {
      const answer = await fetch("/api/play", {
        body: JSON.stringify(batch),
        headers: { "content-type": "application/json" },
        // Lets it arrive even if the page is closed meanwhile.
        keepalive: true,
        method: "POST",
      })
      // What could not be kept is tried again. What was refused is not.
      if (answer.ok || (answer.status < 500 && answer.status !== 429)) {
        const sent = new Set(events)
        this.waiting = this.waiting.filter((event) => !sent.has(event))
      }
    } catch {
      // There may be no net. The night goes on without it.
    } finally {
      this.sending = false
      if (this.waiting.length > LIMITS.batch * 5)
        this.waiting.splice(0, this.waiting.length - LIMITS.batch * 5)
    }
  }
}
