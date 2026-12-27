import { copyText, fieldToCopy } from "../clipboard.ts"

type Child = Node | string

/** Puts text in as text, since much of it comes from players. */
export const el = <K extends keyof HTMLElementTagNameMap>(
  name: K,
  set: Record<string, string> = {},
  ...children: Child[]
) => {
  const element = document.createElement(name)
  for (const [key, value] of Object.entries(set))
    element.setAttribute(key, value)
  element.append(...children)
  return element
}

export const quiet = (...children: Child[]) =>
  el("p", { class: "quiet" }, ...children)

export const button = (
  label: string,
  act: () => unknown,
  look = "ui-tonal",
) => {
  const made = el(
    "button",
    { class: `ui-button ${look}`, type: "button" },
    label,
  )
  made.addEventListener("click", () => void act())
  return made
}

/** Copies a text, or shows it in `told` to be copied by hand. */
export const copier = (
  told: HTMLElement,
  label: string,
  text: () => string,
  done: string,
  look?: string,
) => {
  const made = button(
    label,
    async () => {
      const copied = text()
      if (!copied) {
        told.replaceChildren(quiet("There is nothing to copy."))
        return
      }
      const refused = await copyText(copied, made)
      if (!refused) {
        told.replaceChildren(quiet(done))
        return
      }
      const { area, selectAll } = fieldToCopy(copied)
      area.setAttribute("aria-label", "Text to copy")
      told.replaceChildren(
        quiet(
          `It could not be copied (${refused}). Select it here and choose Copy.`,
        ),
        area,
        button("Select all", selectAll),
      )
    },
    look,
  )
  return made
}

export const field = (label: string, control: HTMLElement) => {
  const id = `field-${label.toLowerCase().replace(/\W+/g, "-")}`
  control.id = id
  return el(
    "div",
    { class: "ui-field" },
    el("label", { class: "ui-label", for: id }, label),
    el("span", { class: "ui-field-container" }, control),
  )
}

export const select = (
  options: [value: string, label: string][],
  chosen = "",
) => {
  const made = el("select")
  for (const [value, label] of options) made.append(new Option(label, value))
  made.value = chosen
  if (made.selectedIndex < 0) made.selectedIndex = 0
  return made
}

/** A few things to pick one of, all in view. */
export const choice = (
  name: string,
  options: [value: string, label: string][],
  chosen: string,
  pick: (value: string) => void,
  look = "",
) => {
  const group = el("div", {
    "aria-label": name,
    class: `ui-tabs ui-stretch ${look}`,
    role: "radiogroup",
  })
  for (const [value, label] of options) {
    const id = `${name}-${value}`.toLowerCase()
    const input = el("input", {
      class: "ui-input",
      id,
      name: name.toLowerCase(),
      type: "radio",
      value,
    })
    input.checked = value === chosen
    input.addEventListener("change", () => pick(value))
    group.append(input, el("label", { class: "ui-label", for: id }, label))
  }
  return group
}

/** The first few of a long list, and a button for the rest. */
export const some = <T>(
  rows: T[],
  show: (row: T) => HTMLElement,
  none: string,
  first = 8,
) => {
  if (rows.length === 0) return quiet(none)
  const list = el("div", { class: "cards" }, ...rows.slice(0, first).map(show))
  if (rows.length > first) {
    const more = button(`Show all ${rows.length}`, () => {
      const rest = rows.slice(first).map(show)
      more.replaceWith(...rest)
      rest[0]?.setAttribute("tabindex", "-1")
      rest[0]?.focus()
    })
    list.append(more)
  }
  return list
}
