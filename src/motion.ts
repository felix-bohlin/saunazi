const KEY = "ladles-less-motion"

/** What the device asks for, for those who have not chosen in the game. */
const asked =
  typeof matchMedia === "undefined"
    ? null
    : matchMedia("(prefers-reduced-motion: reduce)")

const read = () => {
  try {
    const kept = localStorage.getItem(KEY)
    return kept === null ? null : kept === "1"
  } catch {
    return null
  }
}

let chosen = read()

/** Whether nothing should flash, shake or bounce. */
export const lessMotion = () => chosen ?? asked?.matches ?? false

/** The style sheets go by a class, since they cannot see what was chosen. */
const show = () => {
  if (typeof document === "undefined") return
  document.documentElement.classList.toggle("is-still", lessMotion())
}

show()
asked?.addEventListener("change", show)

export const setLessMotion = (on: boolean) => {
  chosen = on
  show()
  try {
    localStorage.setItem(KEY, on ? "1" : "0")
  } catch {
    // storage may be full or unavailable
  }
}
