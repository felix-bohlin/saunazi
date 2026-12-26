export const TEXT_SIZES = ["small", "large", "largest"] as const

export type TextSize = (typeof TEXT_SIZES)[number]

/** Kept from when small was the only other size, and "1" stood for it. */
const KEY = "ladles-small-text"
const LARGEST = "largest"

const { classList } = document.documentElement

const show = (size: TextSize) => {
  classList.toggle("is-small", size === "small")
  classList.toggle("is-largest", size === "largest")
}

try {
  const kept = localStorage.getItem(KEY)
  if (kept) show(kept === LARGEST ? "largest" : "small")
} catch {
  // storage may be unavailable
}

export const textSize = (): TextSize =>
  TEXT_SIZES.find((size) => classList.contains(`is-${size}`)) ?? "large"

/**
 * The night is measured by its text, so the buttons in it change with it. The
 * start screens and the menu are measured in pixels, and stay as they are.
 */
export const setTextSize = (size: TextSize) => {
  show(size)
  try {
    if (size === "large") localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, size === "small" ? "1" : LARGEST)
  } catch {
    // storage may be full or unavailable
  }
}
