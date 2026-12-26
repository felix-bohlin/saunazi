import "opui-css/css/imports.css"
import "../theme.css"
import "./dev.css"
import { copyText } from "../clipboard.ts"
import { KEPT_DAYS } from "../play-log.ts"
import type { Report } from "../report-format.ts"
import { isCounted, leaveOutMaker } from "../stats.ts"
import { button, choice, el, field, quiet, select } from "./elements.ts"
import { listening } from "./listen.ts"
import { ask, forgetKey, reason, Refused, savedKey, saveKey } from "./server.ts"
import { tools } from "./tools.ts"
import { notes, overview, puzzles, visits, type Tab } from "./views.ts"
import { when } from "./words.ts"

/** The sounds are reached from the tools, since a phone has room for five. */
type Section = Tab | "sound" | "tools"

const TABS: [Section, string][] = [
  ["overview", "Overview"],
  ["puzzles", "Puzzles"],
  ["notes", "Notes"],
  ["visits", "Visits"],
  ["tools", "Tools"],
]
const PERIODS: [string, string][] = [
  ["1", "24 h"],
  ["7", "7 days"],
  ["30", "30 days"],
  [`${KEPT_DAYS}`, `${KEPT_DAYS} days`],
]

leaveOutMaker()

const root = document.getElementById("dev")!
const counted = quiet()
const tellCounted = () => {
  counted.textContent = isCounted()
    ? "This device is counted."
    : "This device is not counted."
}
tellCounted()
const top = el("header", {}, el("h1", {}, "Behind the sauna"), counted)

/** What is looked at is kept in the address, so that a reload shows it again. */
const params = new URLSearchParams(location.search)
const remember = (name: string, value: string) => {
  if (value) params.set(name, value)
  else params.delete(name)
  const asked = params.size ? `?${params}` : ""
  history.replaceState(null, "", `${location.pathname}${asked}`)
}

const gate = (why = "The statistics need the key.", tried = "") => {
  const input = el("input", {
    autocomplete: "current-password",
    required: "",
    type: "password",
    value: tried,
  })
  const look = button("Show", () => {
    const hidden = input.type === "password"
    input.type = hidden ? "text" : "password"
    look.textContent = hidden ? "Hide" : "Show"
  })
  const form = el(
    "form",
    { class: "row" },
    field("Key", input),
    look,
    el(
      "button",
      { class: "ui-button ui-filled ui-primary", type: "submit" },
      "Open",
    ),
  )
  form.addEventListener("submit", (event) => {
    event.preventDefault()
    saveKey(input.value)
    open()
  })
  root.replaceChildren(
    top,
    el(
      "section",
      {},
      el("h2", {}, "How players are doing"),
      el("p", { role: "status" }, why),
      quiet(
        "Every address and browser asks for it once. Where this page is already open, “Copy the key” under Tools gives it to you.",
      ),
      form,
    ),
    ...tools(tellCounted, () => root.replaceChildren(top, ...listening())),
  )
}

const open = () => {
  const body = el("div", { class: "view" })
  const status = el("span", { role: "status" })
  let tab = (params.get("tab") ?? "overview") as Section
  if (tab !== "sound" && !TABS.some(([each]) => each === tab)) tab = "overview"
  let report: Report | null = null
  let forModel = ""
  let turn = 0

  const wanted = () => {
    const query = new URLSearchParams({
      days: params.get("days") ?? "30",
      zone: `${-new Date().getTimezoneOffset()}`,
    })
    for (const name of ["device", "language"])
      query.set(name, params.get(name) ?? "")
    return query
  }

  const toModel = () => {
    const told = el("p", { class: "quiet", role: "status" })
    const copy = button(
      "Copy for an LLM",
      async () => {
        told.textContent = (await copyText(forModel, copy))
          ? "Copied. Paste it into Claude, and add a question of your own if you like."
          : "It could not be copied. Use Download instead."
      },
      "ui-filled ui-primary",
    )
    const save = button("Download", () => {
      const link = el("a", {
        download: `saunazi-${new Date().toISOString().slice(0, 10)}.md`,
        href: URL.createObjectURL(
          new Blob([forModel], { type: "text/markdown" }),
        ),
      })
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    })
    return el(
      "section",
      {},
      el("h2", {}, "Ask an LLM"),
      quiet(
        "A report of everything here, with the latest visits step by step and what to look for.",
      ),
      el("div", { class: "row" }, copy, save),
      told,
    )
  }

  const show = () => {
    const isTools = tab === "tools"
    filters.hidden = isTools || tab === "sound"
    if (isTools) body.replaceChildren(...tools(tellCounted, () => go("sound")))
    else if (tab === "sound") body.replaceChildren(...listening())
    else if (!report) body.replaceChildren()
    else if (tab === "overview")
      body.replaceChildren(...overview(report, go, toModel()))
    else if (tab === "puzzles") body.replaceChildren(...puzzles(report))
    else if (tab === "notes") body.replaceChildren(...notes(report))
    else body.replaceChildren(...visits(report, () => void load()))
  }

  const go = (to: Section) => {
    tab = to
    remember("tab", to === "overview" ? "" : to)
    const under = to === "sound" ? "tools" : to
    const input = root.querySelector<HTMLInputElement>(`#section-${under}`)
    if (input) input.checked = true
    show()
    scrollTo({ top: Math.min(scrollY, tabs.offsetTop) })
  }

  const load = async () => {
    const mine = ++turn
    status.textContent = "Loading …"
    // What was there stays in view, so that nothing jumps.
    body.setAttribute("aria-busy", "true")
    const query = wanted()
    try {
      const [found, text] = await Promise.all([
        ask(`report?${query}`).then(
          (answer) => answer.json() as Promise<Report>,
        ),
        // It has to be here already, since an iPhone only copies during a tap.
        ask(`report.md?${query}`).then((answer) => answer.text()),
      ])
      if (mine !== turn) return
      report = found
      forModel = text
      status.textContent = `Updated ${when(Date.now())}`
      if (tab !== "tools" && tab !== "sound") show()
    } catch (error) {
      if (mine !== turn) return
      if (error instanceof Refused && [401, 503].includes(error.status)) {
        const tried = savedKey()
        if (error.status === 401) forgetKey()
        gate(error.message, tried)
        return
      }
      status.textContent = reason(error)
    }
    body.removeAttribute("aria-busy")
  }

  const filter = (label: string, name: string, options: [string, string][]) => {
    const made = select(options, params.get(name) ?? "")
    // The first option says what it is about, which saves a phone a line.
    made.setAttribute("aria-label", label)
    made.addEventListener("change", () => {
      remember(name, made.value)
      void load()
    })
    return el(
      "div",
      { class: "ui-field" },
      el("span", { class: "ui-field-container" }, made),
    )
  }
  const filters = el(
    "div",
    { class: "filters" },
    choice(
      "Period",
      PERIODS,
      PERIODS.find(([days]) => days === params.get("days"))?.[0] ?? "30",
      (days) => {
        remember("days", days)
        void load()
      },
    ),
    filter("Device", "device", [
      ["", "All devices"],
      ["phone", "Phones"],
      ["tablet", "Tablets"],
      ["computer", "Computers"],
    ]),
    filter("Language", "language", [
      ["", "All languages"],
      ["sv", "Swedish"],
      ["en", "English"],
    ]),
    el(
      "p",
      { class: "quiet" },
      status,
      button("Reload", () => load(), "ui-text ui-small"),
    ),
  )
  const tabs = choice(
    "Section",
    TABS,
    tab === "sound" ? "tools" : tab,
    (to) => go(to as Section),
    "ui-line",
  )
  tabs.classList.add("sections")
  root.replaceChildren(top, tabs, filters, body)
  show()
  void load()
}

if (savedKey()) open()
else gate()
