const LARGE = "ladles-large-text"
const NAME = "is-large"

const { classList } = document.documentElement

try {
  classList.toggle(NAME, localStorage.getItem(LARGE) !== null)
} catch {
  // storage may be unavailable
}

export const isLarge = () => classList.contains(NAME)

/** Everything is measured by the text, so the buttons grow with it. */
export const toggleLarge = () => {
  const large = classList.toggle(NAME)
  try {
    if (large) localStorage.setItem(LARGE, "1")
    else localStorage.removeItem(LARGE)
  } catch {
    // storage may be full or unavailable
  }
  return large
}
