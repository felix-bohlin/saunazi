import "opui-css/css/imports.css"
import "../theme.css"
import "./dev.css"
import { CHAPTERS } from "../chapters.ts"
import { copyText } from "../clipboard.ts"
import { ENDINGS, type Ending } from "../paths.ts"
import { KEPT_DAYS } from "../play-log.ts"
import type { Report, Step, Visit } from "../report-format.ts"
import { saved } from "../saves.ts"
import { isCounted, setCounted } from "../stats.ts"

const KEY = "ladles-dev-key"
const DAYS = [1, 7, 30, KEPT_DAYS]

type Child = Node | string

/** Puts text in as text, since much of it comes from players. */
const el = <K extends keyof HTMLElementTagNameMap>(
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

const button = (label: string, act: () => unknown, primary = false) => {
  const made = el(
    "button",
    {
      class: `ui-button ${primary ? "ui-filled ui-primary" : "ui-tonal"}`,
      type: "button",
    },
    label,
  )
  made.addEventListener("click", () => void act())
  return made
}

const field = (label: string, control: HTMLElement) => {
  const id = `field-${label.toLowerCase().replace(/\W+/g, "-")}`
  control.id = id
  return el(
    "div",
    { class: "ui-field" },
    el("label", { class: "ui-label", for: id }, label),
    el("span", { class: "ui-field-container" }, control),
  )
}

const select = (options: [value: string, label: string][], chosen = "") => {
  const made = el("select")
  for (const [value, label] of options) made.append(new Option(label, value))
  made.value = chosen || (options[0]?.[0] ?? "")
  return made
}

const NAMES: Record<string, string> = {
  dawn: "Dawn",
  epilogue: "Epilogue",
  prologue: "Prologue",
}
const chapterOf = (id: string) =>
  NAMES[id] ?? id.replace(/^ch(\d)$/, "Chapter $1")

const LEVELS = ["", "Easy", "Medium", "Hard"]

const spent = (seconds: number) => {
  const minutes = Math.round(seconds / 60)
  if (seconds < 90) return `${Math.round(seconds)} s`
  return minutes < 90 ? `${minutes} min` : `${(minutes / 60).toFixed(1)} h`
}

const share = (part: number, whole: number) =>
  whole ? `${Math.round((100 * part) / whole)}%` : "–"

type Column<T> = {
  is?: "long" | "number" | "short"
  name: string
  show: (row: T) => Child
}

const table = <T>(rows: T[], columns: Column<T>[], none: string) => {
  if (rows.length === 0) return el("p", { class: "quiet" }, none)
  const cell = (tag: "td" | "th", { is }: Column<T>, child: Child) =>
    el(tag, is ? { class: is } : {}, child)
  return el(
    "div",
    { class: "scroll", tabindex: "0" },
    el(
      "table",
      { class: "ui-table" },
      el(
        "thead",
        {},
        el("tr", {}, ...columns.map((each) => cell("th", each, each.name))),
      ),
      el(
        "tbody",
        {},
        ...rows.map((row) =>
          el(
            "tr",
            {},
            ...columns.map((each) => cell("td", each, each.show(row))),
          ),
        ),
      ),
    ),
  )
}

class Refused extends Error {
  readonly status: number
  constructor(status: number) {
    super(
      status === 401
        ? "That is not the key."
        : status === 503
          ? "This page has no key yet. Add the secret DEV_KEY, at least 16 characters, and deploy again."
          : status === 429
            ? "Too many tries. Wait a minute."
            : `The server answered ${status}.`,
    )
    this.status = status
  }
}

const ask = async (path: string) => {
  const answer = await fetch(`/api/dev/${path}`, {
    headers: {
      authorization: `Bearer ${encodeURIComponent(localStorage.getItem(KEY) ?? "")}`,
    },
  })
  if (!answer.ok) throw new Refused(answer.status)
  return answer
}

const when = (at: number) =>
  new Date(at).toLocaleString("sv-SE", {
    dateStyle: "short",
    timeStyle: "short",
  })

const steps = async (box: HTMLElement, { id }: Visit) => {
  box.replaceChildren(el("p", { class: "quiet" }, "Loading …"))
  try {
    const all = (await (await ask(`visits/${id}`)).json()) as Step[]
    box.replaceChildren(
      el(
        "ol",
        { class: "steps" },
        ...all.map(({ at, chapter, kind, prompt, seconds, value }) =>
          el(
            "li",
            { "data-kind": kind },
            `${spent(at)} · ${chapterOf(chapter)} · ${kind} after ${spent(seconds)}${prompt ? ` · ${prompt}` : ""}${value ? ` → ${value}` : ""}`,
          ),
        ),
      ),
    )
  } catch (error) {
    box.replaceChildren(el("p", {}, String(error)))
  }
}

const tile = (name: string, value: string) =>
  el(
    "dl",
    { class: "ui-stat" },
    el("dt", { class: "ui-label" }, name),
    el("dd", { class: "ui-value" }, value),
  )

const show = (report: Report) => {
  const { chapters, totals } = report
  const wrong = report.questions.reduce((sum, each) => sum + each.wrong, 0)
  const most = Math.max(1, ...chapters.map(({ started }) => started))
  const bars = CHAPTERS.map((id) => {
    const found = chapters.find(({ chapter }) => chapter === id)
    const { seconds = 0, started = 0 } = found ?? {}
    return el(
      "div",
      { title: `${chapterOf(id)}: ${started} began, ${spent(seconds)} played` },
      el("span", {}, chapterOf(id)),
      el("i", { style: `width: ${(100 * started) / most}%` }),
      el("small", {}, `${started} began · ${spent(seconds)} in all`),
    )
  })
  const endings = el(
    "details",
    {},
    el("summary", {}, "Endings (spoilers)"),
    table(
      report.endings,
      [
        {
          name: "Ending",
          show: ({ ending }) => ENDINGS[ending as Ending] ?? ending,
        },
        { is: "number", name: "Times", show: ({ times }) => `${times}` },
      ],
      "Nobody has reached an ending yet.",
    ),
  )
  return [
    el(
      "div",
      { class: "tiles" },
      tile("Visits", `${totals.visits}`),
      tile("Reached an ending", share(totals.finished, totals.visits)),
      tile(
        "Time per visit",
        totals.visits ? spent(totals.seconds / totals.visits) : "–",
      ),
      tile("Wrong answers", `${wrong}`),
    ),
    el(
      "p",
      { class: "quiet" },
      "A visit is one opening of the page. Someone who comes back later is a new visit.",
    ),
    el("h3", {}, "How far they get"),
    el("div", { class: "bars" }, ...bars),
    el("h3", {}, "Questions, hardest first"),
    table(
      report.questions,
      [
        {
          is: "short",
          name: "Chapter",
          show: ({ chapter }) => chapterOf(chapter),
        },
        { is: "long", name: "Question", show: ({ prompt }) => prompt },
        { name: "Level", show: ({ level }) => LEVELS[level ?? 0] || "–" },
        { is: "number", name: "Visits", show: ({ visits }) => `${visits}` },
        { is: "number", name: "Wrong", show: (row) => `${row.wrong}` },
        { is: "number", name: "Almost", show: ({ near }) => `${near}` },
        { is: "number", name: "Help", show: ({ help }) => `${help}` },
        { is: "number", name: "Lost", show: ({ lost }) => `${lost}` },
        {
          is: "number",
          name: "Time each",
          show: ({ seconds, visits }) => spent(seconds / visits),
        },
      ],
      "No questions have been answered yet.",
    ),
    el("h3", {}, "Where they stopped"),
    table(
      report.stops,
      [
        {
          is: "short",
          name: "Chapter",
          show: ({ chapter }) => chapterOf(chapter),
        },
        { is: "long", name: "Waiting for", show: ({ prompt }) => prompt },
        { is: "number", name: "Visits", show: ({ visits }) => `${visits}` },
      ],
      "Nobody yet. A visit is over when nothing has happened for half an hour.",
    ),
    el("h3", {}, "Notes from players"),
    table(
      report.notes,
      [
        { name: "When", show: ({ at }) => when(at) },
        {
          is: "short",
          name: "Chapter",
          show: ({ chapter }) => chapterOf(chapter),
        },
        { is: "long", name: "Note", show: ({ text }) => text },
        { is: "long", name: "At", show: ({ prompt }) => prompt },
      ],
      "No notes.",
    ),
    el("h3", {}, "Errors"),
    table(
      report.errors,
      [
        { is: "long", name: "Error", show: ({ text }) => text },
        { name: "Build", show: ({ build }) => build },
        { is: "number", name: "Visits", show: ({ visits }) => `${visits}` },
        { is: "number", name: "Times", show: ({ times }) => `${times}` },
      ],
      "No errors.",
    ),
    el("h3", {}, "Latest visits"),
    ...(report.visits.length
      ? report.visits.map((visit) => {
          const box = el("div")
          const row = el(
            "details",
            {},
            el(
              "summary",
              {},
              `${when(visit.started_at)} · ${visit.device} · ${visit.language} · ${visit.ended ? "reached an ending" : `got to ${chapterOf(visit.reached)}`} · ${visit.wrong} wrong`,
            ),
            box,
          )
          row.addEventListener("toggle", () => {
            if (row.open && !box.childElementCount) void steps(box, visit)
          })
          return row
        })
      : [el("p", { class: "quiet" }, "No visits yet.")]),
    endings,
  ]
}

const statistics = () => {
  const section = el("section")
  const body = el("section")
  const status = el("p", { role: "status" })
  let forModel = ""
  let asked = 0

  const gate = (why: string, tried = "") => {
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
      el(
        "button",
        { class: "ui-button ui-filled ui-primary", type: "submit" },
        "Open",
      ),
      look,
    )
    form.addEventListener("submit", (event) => {
      event.preventDefault()
      localStorage.setItem(KEY, input.value.trim())
      open()
    })
    section.replaceChildren(
      el("h2", {}, "How players are doing"),
      el("p", { role: "status" }, why || "The statistics need the key."),
      el(
        "p",
        { class: "quiet" },
        "Every address and browser asks for it once. Where this page is already open, “Copy the key” gives it to you.",
      ),
      form,
    )
  }

  const load = async (days: string) => {
    const turn = ++asked
    forModel = ""
    copy.disabled = true
    save.disabled = true
    status.textContent = "Loading …"
    try {
      const [report, text] = await Promise.all([
        ask(`report?days=${days}`).then(
          (answer) => answer.json() as Promise<Report>,
        ),
        ask(`report.md?days=${days}`).then((answer) => answer.text()),
      ])
      if (turn !== asked) return
      // It has to be here already, since an iPhone only copies during a tap.
      forModel = text
      copy.disabled = false
      save.disabled = false
      status.textContent = ""
      body.replaceChildren(...show(report))
    } catch (error) {
      if (turn !== asked) return
      if (error instanceof Refused && error.status !== 429) {
        const tried = localStorage.getItem(KEY) ?? ""
        if (error.status === 401) localStorage.removeItem(KEY)
        gate(error.message, tried)
      } else
        status.textContent =
          error instanceof Refused ? error.message : "There is no connection."
    }
  }

  const range = select(
    DAYS.map((days) => [
      `${days}`,
      days === 1 ? "Last 24 hours" : `Last ${days} days`,
    ]),
    "30",
  )
  range.addEventListener("change", () => void load(range.value))
  const copy = button(
    "Copy for an LLM",
    async () => {
      status.textContent = (await copyText(forModel, copy))
        ? "Copied. Paste it into Claude, and add a question of your own if you like."
        : "It could not be copied. Use Download instead."
    },
    true,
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
  const copyKey = button("Copy the key", async () => {
    const key = localStorage.getItem(KEY) ?? ""
    status.textContent = (await copyText(key, copyKey))
      ? "Copied. Paste it where the page asks for the key."
      : "The key could not be copied."
  })
  const open = () => {
    section.replaceChildren(
      el("h2", {}, "How players are doing"),
      el(
        "div",
        { class: "row" },
        field("Period", range),
        copy,
        save,
        button("Reload", () => load(range.value)),
        copyKey,
      ),
      status,
      body,
    )
    void load(range.value)
  }
  if (localStorage.getItem(KEY)) open()
  else gate("")
  return section
}

/** Opens the game at a chapter, which takes the place of the saved night. */
const jump = () => {
  const chapter = select(
    CHAPTERS.filter((id) => id !== "prologue").map((id) => [id, chapterOf(id)]),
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
  const go = button("Open the game", () => {
    if (!sure) {
      sure = true
      go.textContent = "Replace my night?"
      return
    }
    location.href = `/?from=${chapter.value}&lang=${language.value}${pace.value}`
  })
  return el(
    "section",
    {},
    el("h2", {}, "Jump to a chapter"),
    el(
      "p",
      { class: "quiet" },
      night
        ? `This browser has a saved night in ${chapterOf(night.chapter)}. Jumping replaces it. Nights opened from here are not counted.`
        : "Nights opened from here are not counted.",
    ),
    el(
      "div",
      { class: "row" },
      field("Chapter", chapter),
      field("Language", language),
      field("Who plays", pace),
      go,
    ),
  )
}

const here = () => {
  const told = el("p", { class: "quiet", role: "status" })
  const count = button("", () => {
    setCounted(!isCounted())
    name()
  })
  const name = () => {
    count.textContent = isCounted()
      ? "Stop counting this browser"
      : "Count this browser again"
    told.textContent = isCounted()
      ? "What you play here is counted like everyone else."
      : "What you play here is not counted."
  }
  name()
  const copy = button("Copy the game's log", async () => {
    let lines: string[] = []
    try {
      lines = JSON.parse(localStorage.getItem("ladles-log") ?? "[]")
    } catch {
      lines = []
    }
    told.textContent = !lines.length
      ? "The log is empty."
      : (await copyText(lines.join("\n"), copy))
        ? "Copied."
        : "It could not be copied."
  })
  return el(
    "section",
    {},
    el("h2", {}, "This browser"),
    told,
    el("div", { class: "row" }, count, copy),
    el("p", { class: "quiet" }, `Build ${BUILD_ID}`),
  )
}

document
  .getElementById("dev")
  ?.append(el("h1", {}, "Behind the sauna"), statistics(), jump(), here())
