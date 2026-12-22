const STEP = 50

type Timer = { due: number; resolve: () => void }

/** Lets everything that is ready to run do so, without waiting for a frame. */
const settle = () =>
  new Promise<void>((resolve) => {
    const channel = new MessageChannel()
    channel.port1.addEventListener("message", () => {
      channel.port1.close()
      resolve()
    })
    channel.port1.start()
    channel.port2.postMessage(null)
  })

/** The story's time: real, except while it is catching up with a saved spot. */
export class Clock {
  virtual = false
  private time = 0
  private timers: Timer[] = []
  private readonly tick: (seconds: number) => boolean

  /** `tick` moves the scene and says whether anything in it is under way. */
  constructor(tick: (seconds: number) => boolean) {
    this.tick = tick
  }

  now() {
    return this.virtual ? this.time : performance.now()
  }

  wait(ms: number) {
    return new Promise<void>((resolve) => {
      if (this.virtual) this.timers.push({ due: this.time + ms, resolve })
      else setTimeout(resolve, ms)
    })
  }

  start() {
    this.virtual = true
    this.time = 0
    return settle()
  }

  /** Runs until `ready`. False if the story stops first without getting there. */
  async until(ready: () => boolean, least: number) {
    let still = 0
    while (this.time < least || !ready()) {
      const before = this.timers.length
      this.time += STEP
      const moving = this.tick(STEP / 1000)
      const due = this.timers
        .filter((timer) => timer.due <= this.time)
        .toSorted((a, b) => a.due - b.due)
      this.timers = this.timers.filter((timer) => timer.due > this.time)
      for (const timer of due) {
        timer.resolve()
        await settle()
      }
      await settle()
      // Something that just came to an end may have set off something else.
      still = moving || before > 0 ? 0 : still + 1
      if (still > 1 && this.time >= least && !ready()) return false
    }
    return true
  }

  settle() {
    return settle()
  }

  /** Back to real time. Waits that were under way run their course. */
  stop() {
    this.virtual = false
    for (const { due, resolve } of this.timers)
      setTimeout(resolve, due - this.time)
    this.timers = []
  }
}
