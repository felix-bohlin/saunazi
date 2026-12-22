/** Falls back to a selection because plain-http pages have no clipboard API. */
export const copyText = async (text: string, near: HTMLElement) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement("textarea")
    area.value = text
    area.readOnly = true
    area.style.cssText =
      "position:fixed;opacity:0;user-select:text;-webkit-user-select:text"
    // Everything outside an open modal dialog is inert, so stay beside the button.
    near.after(area)
    area.select()
    area.setSelectionRange(0, text.length)
    const copied = document.execCommand("copy")
    area.remove()
    near.focus()
    return copied
  }
}
