export type TextSize = "large" | "small"

const SMALL = "ladles-small-text"
const NAME = "is-small"

const { classList } = document.documentElement

try {
  classList.toggle(NAME, localStorage.getItem(SMALL) !== null)
} catch {
  // storage may be unavailable
}

export const textSize = (): TextSize =>
  classList.contains(NAME) ? "small" : "large"

/**
 * The night is measured by its text, so the buttons in it change with it. The
 * start screens and the menu are measured in pixels, and stay as they are.
 */
export const setTextSize = (size: TextSize) => {
  const small = size === "small"
  classList.toggle(NAME, small)
  try {
    if (small) localStorage.setItem(SMALL, "1")
    else localStorage.removeItem(SMALL)
  } catch {
    // storage may be full or unavailable
  }
}
