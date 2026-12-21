export const html = (markup: string) => {
  const template = document.createElement("template")
  template.innerHTML = markup.trim()
  const element = template.content.firstElementChild
  if (!(element instanceof HTMLElement)) throw new Error("html: no element")
  return element
}

export const $ = <T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
) => {
  const element = root.querySelector<T>(selector)
  if (!element) throw new Error(`Missing ${selector}`)
  return element
}

export const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")

export const setText = (element: Element, value: string) => {
  if (element.textContent !== value) element.textContent = value
}

export const toStage = (x: number, y: number) => ({
  left: `${(x / 384) * 100}%`,
  top: `${(y / 216) * 100}%`,
})
