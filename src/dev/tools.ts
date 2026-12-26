import { CHAPTERS } from "../chapters.ts"
import { copyText } from "../clipboard.ts"
import { saved } from "../saves.ts"
import { isCounted, setCounted } from "../stats.ts"
import { button, el, field, quiet, select } from "./elements.ts"
import { savedKey } from "./server.ts"
import { nameOf } from "./words.ts"

/** Opens the game at a chapter, which takes the place of the saved night. */
const jump = () => {
  const chapter = select(
    CHAPTERS.filter((id) => id !== "prologue").map((id) => [id, nameOf(id)]),
  )
  const language = select([
    ["sv", "Svenska"],
    ["en", "English"],
  ])
  const pace = select([
    ["", "I play"],
    ["&auto", "Plays by itself"],
    ["&auto&speed=12", "By itself, fast"],
  ])
  const night = saved()
  let sure = !night
  const go = button(
    "Open the game",
    () => {
      if (!sure) {
        sure = true
        go.textContent = "Replace my night?"
        return
      }
      location.href = `/?from=${chapter.value}&lang=${language.value}${pace.value}`
    },
    "ui-filled ui-primary",
  )
  return el(
    "section",
    {},
    el("h2", {}, "Jump to a chapter"),
    quiet(
      night
        ? `This browser has a saved night in ${nameOf(night.chapter)}. Jumping replaces it. Nights opened from here are not counted.`
        : "Nights opened from here are not counted.",
    ),
    el(
      "div",
      { class: "fields" },
      field("Chapter", chapter),
      field("Play in", language),
      field("Who plays", pace),
      go,
    ),
  )
}

const log = () => {
  try {
    return (
      JSON.parse(localStorage.getItem("ladles-log") ?? "[]") as string[]
    ).join("\n")
  } catch {
    return ""
  }
}

const here = (changed: () => void) => {
  const input = el("input", { role: "switch", type: "checkbox" })
  input.checked = isCounted()
  input.addEventListener("change", () => {
    setCounted(input.checked)
    changed()
  })
  const told = el("p", { class: "quiet", role: "status" })
  const copier = (label: string, text: () => string, done: string) => {
    const made = button(label, async () => {
      const copied = text()
      told.textContent = !copied
        ? "There is nothing to copy."
        : (await copyText(copied, made))
          ? done
          : "It could not be copied."
    })
    return made
  }
  return el(
    "section",
    {},
    el("h2", {}, "This device"),
    el(
      "label",
      { class: "ui-switch ui-spread" },
      input,
      el("span", { class: "ui-label" }, "Count what I play here"),
    ),
    quiet(
      "It is off from the first time you open this page, in this browser and at this address. A game on the home screen may keep its own setting, in its menu under Statistik.",
    ),
    el(
      "div",
      { class: "row" },
      copier("Copy the game's log", log, "Copied."),
      ...(savedKey()
        ? [
            copier(
              "Copy the key",
              savedKey,
              "Copied. Paste it where the page asks for the key.",
            ),
          ]
        : []),
    ),
    told,
    quiet(`Build ${BUILD_ID}`),
  )
}

const sound = (listen: () => void) =>
  el(
    "section",
    {},
    el("h2", {}, "Sound"),
    quiet(
      "Every sound and all the music, one at a time, with how loud and how long each one is.",
    ),
    el("div", { class: "row" }, button("Listen", listen)),
  )

export const tools = (changed: () => void, listen: () => void) => [
  jump(),
  sound(listen),
  here(changed),
]
