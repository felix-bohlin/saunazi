type Lock = { release: () => Promise<void> }
type WithWakeLock = Navigator & {
  wakeLock?: { request: (type: "screen") => Promise<Lock> }
}

let lock: Lock | null = null
let asking = false

/**
 * A phone dims and locks when nobody touches it, and here there is a lot to
 * read, listen to and watch between taps. The lock is lost whenever the page
 * goes out of sight, so it is asked for again when it comes back.
 */
const stayAwake = async () => {
  const { wakeLock } = navigator as WithWakeLock
  if (!wakeLock || lock || asking || document.hidden) return
  asking = true
  try {
    const held = await wakeLock.request("screen")
    lock = held
    ;(held as unknown as EventTarget).addEventListener?.("release", () => {
      if (lock === held) lock = null
    })
  } catch {
    // Low battery, or a browser that wants a tap first. The next tap asks.
  }
  asking = false
}

export const keepAwake = () => {
  void stayAwake()
  document.addEventListener("visibilitychange", () => void stayAwake())
  document.addEventListener("pointerdown", () => void stayAwake(), {
    passive: true,
  })
}
