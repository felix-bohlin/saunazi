const still = matchMedia("(prefers-reduced-motion: reduce)")

/**
 * A short buzz in the hand, on phones that can. Others do nothing, and so do
 * phones before the first tap, which is when a page is allowed to.
 */
export const buzz = (pattern: number | number[]) => {
  if (still.matches || !("vibrate" in navigator)) return
  try {
    navigator.vibrate(pattern)
  } catch {
    return
  }
}
