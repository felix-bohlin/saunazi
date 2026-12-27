/** How long a browser gets to say whether it copied. Some never do. */
const PATIENCE = 1500

const reasonOf = (error: unknown) =>
  error instanceof Error ? error.name : String(error)

/** The old way, which also works where a page has no clipboard of its own. */
const copyByCommand = (text: string, near: HTMLElement) => {
  const area = document.createElement("textarea")
  area.value = text
  area.readOnly = true
  area.style.cssText =
    "position:fixed;top:0;opacity:0;user-select:text;-webkit-user-select:text"
  // Filled in by hand, so that it does not matter what the phone selected.
  let filled = false
  const fill = (event: ClipboardEvent) => {
    if (!event.clipboardData) return
    event.clipboardData.setData("text/plain", text)
    event.preventDefault()
    filled = true
  }
  // Everything outside an open modal dialog is inert, so stay beside the button.
  near.after(area)
  area.focus({ preventScroll: true })
  area.setSelectionRange(0, text.length)
  document.addEventListener("copy", fill, true)
  const said = document.execCommand("copy")
  document.removeEventListener("copy", fill, true)
  area.remove()
  near.focus({ preventScroll: true })
  return said && filled
}

/**
 * Copies in both ways, and says why if neither worked. The old way goes first
 * and at once: a phone only lets a page copy during the tap itself, which is
 * over by the time the new way has been refused.
 */
export const copyText = async (
  text: string,
  near: HTMLElement,
): Promise<string | null> => {
  const copied = copyByCommand(text, near)
  try {
    await Promise.race([
      navigator.clipboard.writeText(text),
      new Promise((_, reject) =>
        setTimeout(() => reject(new DOMException("", "NoAnswer")), PATIENCE),
      ),
    ])
    return null
  } catch (error) {
    return copied ? null : reasonOf(error)
  }
}

/**
 * A field with text to copy by hand. It is not read-only, since an iPhone has
 * "Select all" only where one can write, but nothing can be changed in it and
 * no keyboard comes up.
 */
export const fieldToCopy = (text: string) => {
  const area = document.createElement("textarea")
  area.className = "log-text"
  area.inputMode = "none"
  area.spellcheck = false
  area.value = text
  area.addEventListener("beforeinput", (event) => event.preventDefault())
  const selectAll = () => {
    area.focus({ preventScroll: true })
    // An iPhone does not select what it is asked to without a range.
    area.setSelectionRange(0, text.length)
  }
  return { area, selectAll }
}
