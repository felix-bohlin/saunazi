import { CHAPTERS } from "../chapters.ts"
import { ENDINGS, type Ending } from "../paths.ts"
import type { Question, Report, Step, Visit } from "../report-format.ts"
import { button, el, quiet, some } from "./elements.ts"
import { ask, reason } from "./server.ts"
import { inOrder, LEVELS, many, nameOf, share, spent, when } from "./words.ts"

export type Tab = "notes" | "overview" | "puzzles" | "visits"

const HOUR = 3_600_000

const section = (title: string, ...children: (Node | string)[]) =>
  el("section", {}, el("h2", {}, title), ...children)

const tile = (name: string, value: string, more: string) =>
  el(
    "dl",
    { class: "ui-stat" },
    el("dt", { class: "ui-label" }, name),
    el("dd", { class: "ui-value" }, value),
    el("dd", { class: "ui-description" }, more),
  )

/** A bar with what it stands for above it, so that it fits a phone. */
const bar = (
  name: string,
  value: string,
  parts: [look: string, part: number][],
) =>
  el(
    "div",
    { class: "bar" },
    el("span", {}, name),
    el("span", { class: "value" }, value),
    el(
      "div",
      { "aria-hidden": "true", class: "track" },
      ...parts
        .filter(([, part]) => part > 0)
        .map(([look, part]) =>
          el("i", { class: look, style: `width: ${100 * part}%` }),
        ),
    ),
  )

const tiles = ({ days, previous, totals }: Report) => {
  const { played } = totals
  const before =
    previous && previous.visits > 0
      ? `, ${previous.visits} the ${days === 1 ? "day" : `${days} days`} before`
      : ""
  return el(
    "div",
    { class: "tiles" },
    tile("Visits", `${totals.visits}`, `${played} began to play${before}`),
    tile(
      "Reached an ending",
      share(totals.finished, played),
      many(totals.finished, "visit"),
    ),
    tile("Typical visit", spent(totals.seconds), "half play longer"),
    tile(
      "Came back",
      share(totals.returned, played),
      `${totals.returned} with a saved night`,
    ),
  )
}

/** What is worth a closer look, with a way to get there. */
const standouts = (report: Report, go: (tab: Tab) => void) => {
  const { chapters, errors, notes, questions, totals } = report
  const [worst] = chapters
    .filter(({ left }) => left > 0)
    .toSorted((a, b) => b.left - a.left)
  const hardest = questions.find(({ struggled }) => struggled > 0)
  const broken = errors.filter(({ build }) => build === BUILD_ID)
  const found: [text: string, tab: Tab][] = []
  if (notes[0])
    found.push([
      `${many(notes.length, "note")} from players. The latest: “${notes[0].text}”`,
      "notes",
    ])
  if (errors.length > 0)
    found.push([
      `${many(errors.length, "error")}, ${broken.length || "none"} seen in this version of the game`,
      "notes",
    ])
  if (worst)
    found.push([
      `${nameOf(worst.chapter)} is where most stop: ${worst.left} of the ${many(worst.visits, "visit")} that played it`,
      "puzzles",
    ])
  if (hardest)
    found.push([
      `The hardest question gave ${hardest.struggled} of ${many(hardest.visits, "visit")} trouble: ${hardest.prompt}`,
      "puzzles",
    ])
  if (found.length === 0) return []
  return [
    section(
      "Worth a look",
      ...(totals.visits < 10
        ? [quiet("Few have played yet, so read these as examples.")]
        : []),
      el(
        "ul",
        { class: "standouts" },
        ...found.map(([text, tab]) =>
          el(
            "li",
            {},
            button(text, () => go(tab), "ui-tonal"),
          ),
        ),
      ),
    ),
  ]
}

const day = (at: number, days: number) =>
  new Date(at).toLocaleString(
    "en-GB",
    days === 1
      ? { hour: "2-digit", minute: "2-digit" }
      : { day: "numeric", month: "short" },
  )

/** Every hour or day of the period, also those when nobody played. */
const filled = ({ days, times }: Report) => {
  const now = new Date()
  const count = days === 1 ? 24 : days
  return Array.from({ length: count }, (_, index) => {
    const back = count - 1 - index
    const from =
      days === 1
        ? now.getTime() - (now.getTime() % HOUR) - back * HOUR
        : new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() - back,
          ).getTime()
    // Half of it is let pass, for the days when the clocks change.
    const length = days === 1 ? HOUR : 24 * HOUR
    const found = times.find(({ at }) => Math.abs(at - from) < length / 2)
    return {
      at: from,
      finished: found?.finished ?? 0,
      visits: found?.visits ?? 0,
    }
  })
}

const rhythm = (report: Report) => {
  const { days } = report
  const all = filled(report)
  const most = Math.max(1, ...all.map(({ visits }) => visits))
  const told = ({ at, finished, visits }: (typeof all)[number]) =>
    `${day(at, days)}: ${many(visits, "visit")}, ${many(finished, "ending")}`
  const usual = `The most in one ${days === 1 ? "hour" : "day"} is ${most}.`
  const readout = quiet(usual)
  const columns = all.map(({ visits }) =>
    el("i", { style: `--part: ${visits / most}` }),
  )
  const chart = el(
    "div",
    {
      "aria-label": `Visits by ${days === 1 ? "hour" : "day"}. The numbers are in the table below.`,
      class: "columns",
      role: "img",
    },
    ...columns,
  )
  const point = (at: number | null) => {
    for (const [index, column] of columns.entries())
      column.classList.toggle("is-shown", index === at)
    const chosen = at === null ? undefined : all[at]
    readout.textContent = chosen ? told(chosen) : usual
  }
  const follow = ({ clientX }: PointerEvent) => {
    const { left, width } = chart.getBoundingClientRect()
    const at = Math.floor(((clientX - left) / width) * all.length)
    point(Math.max(0, Math.min(all.length - 1, at)))
  }
  chart.addEventListener("pointerdown", follow)
  chart.addEventListener("pointermove", follow)
  // A finger is lifted at once, and what it pointed at should stay to be read.
  chart.addEventListener("pointerleave", ({ pointerType }) => {
    if (pointerType === "mouse") point(null)
  })
  const played = all.filter(({ visits }) => visits > 0)
  return section(
    "When they play",
    readout,
    el(
      "div",
      {},
      chart,
      el(
        "div",
        { class: "ends" },
        el("span", {}, day(all[0]?.at ?? 0, days)),
        el("span", {}, days === 1 ? "Now" : "Today"),
      ),
    ),
    el(
      "details",
      {},
      el("summary", {}, "As a list"),
      el(
        "ul",
        { class: "plain" },
        ...played.toReversed().map((each) => el("li", {}, told(each))),
      ),
    ),
  )
}

const funnel = ({ chapters }: Report) => {
  const most = Math.max(1, ...chapters.map(({ visits }) => visits))
  return section(
    "How far they get",
    el(
      "p",
      { class: "legend" },
      el("span", { class: "went" }, "Played on"),
      el("span", { class: "left" }, "Stopped here"),
    ),
    el(
      "div",
      { class: "bars" },
      ...CHAPTERS.map((id) => {
        const {
          left = 0,
          seconds = 0,
          visits = 0,
        } = chapters.find(({ chapter }) => chapter === id) ?? {}
        const told = visits
          ? [
              many(visits, "visit"),
              ...(left ? [`${left} stopped`] : []),
              spent(seconds),
            ].join(" · ")
          : "nobody yet"
        return bar(nameOf(id), told, [
          ["went", (visits - left) / most],
          ["left", left / most],
        ])
      }),
    ),
    quiet(
      "The time is what is typical for the chapter. Someone who stopped has a saved night and may come back, which is then a new visit.",
    ),
  )
}

const crowd = ({ crowd: rows, totals }: Report) =>
  section(
    "Who plays",
    ...(["device", "language", "level"] as const).map((kind) =>
      el(
        "div",
        { class: "bars" },
        el(
          "h3",
          {},
          { device: "Device", language: "Language", level: "Level" }[kind],
        ),
        ...rows
          .filter((row) => row.kind === kind)
          .map(({ finished, name, visits }) =>
            bar(
              kind === "level" ? (LEVELS[Number(name)] ?? name) : nameOf(name),
              `${many(visits, "visit")} · ${share(finished, visits)} to an ending`,
              [["went", visits / Math.max(1, totals.visits)]],
            ),
          ),
      ),
    ),
  )

const endings = ({ endings: rows }: Report) => {
  const all = rows.reduce((sum, { times }) => sum + times, 0)
  return el(
    "details",
    {},
    el("summary", {}, "Endings (spoilers)"),
    rows.length
      ? el(
          "div",
          { class: "bars" },
          ...rows.map(({ ending, times }) =>
            bar(ENDINGS[ending as Ending] ?? ending, many(times, "time"), [
              ["went", times / all],
            ]),
          ),
        )
      : quiet("Nobody has reached an ending yet."),
  )
}

export const overview = (
  report: Report,
  go: (tab: Tab) => void,
  forModel: HTMLElement,
) => [
  tiles(report),
  ...standouts(report, go),
  rhythm(report),
  funnel(report),
  crowd(report),
  endings(report),
  forModel,
]

const puzzle = (question: Question, stopped: number) => {
  const { answers, chapter, helped, levels, lost, prompt } = question
  const { seconds, struggled, visits } = question
  const [first] = answers
  const facts = [
    `${spent(seconds)} typically`,
    ...(helped ? [`${helped} used Tänk efter`] : []),
    ...(lost ? [`testimony lost ${many(lost, "time")}`] : []),
    ...(stopped ? [`${stopped} stopped here`] : []),
  ]
  return el(
    "article",
    {},
    el("small", {}, nameOf(chapter)),
    el("h3", {}, prompt),
    bar("Had trouble", `${struggled} of ${many(visits, "visit")}`, [
      ["left", struggled / visits],
    ]),
    quiet(facts.join(" · ")),
    ...(first
      ? [
          el(
            "p",
            {},
            "Most often answered instead: ",
            el("strong", {}, first.value),
            ` (${many(first.times, "time")}${first.near ? ", almost right" : ""})`,
          ),
        ]
      : []),
    el(
      "details",
      {},
      el("summary", {}, "Levels and other answers"),
      el(
        "ul",
        { class: "plain" },
        ...levels.map(({ level, struggled: had, visits: of }) =>
          el(
            "li",
            {},
            `${LEVELS[level ?? 0] || "No level"}: ${had} of ${of} had trouble`,
          ),
        ),
        ...answers
          .slice(1)
          .map(({ near, times, value }) =>
            el(
              "li",
              {},
              `${value}: ${many(times, "time")}${near ? ", almost right" : ""}`,
            ),
          ),
      ),
    ),
  )
}

type Choices = { chapter: string; prompt: string; rows: Report["choices"] }

const choices = (report: Report) => {
  const all: Choices[] = []
  for (const row of report.choices) {
    const { chapter, prompt } = row
    const found = all.find(
      (each) => each.chapter === chapter && each.prompt === prompt,
    )
    if (found) found.rows.push(row)
    else all.push({ chapter, prompt, rows: [row] })
  }
  return all.toSorted((a, b) => inOrder(a.chapter, b.chapter))
}

export const puzzles = (report: Report) => [
  section(
    "Questions, hardest first",
    quiet(
      "Trouble is a wrong or almost right answer, or a use of Tänk efter. Questions that few have seen come lower.",
    ),
    some(
      report.questions,
      (question) =>
        puzzle(
          question,
          report.stops.find(
            ({ chapter, prompt }) =>
              chapter === question.chapter && prompt === question.prompt,
          )?.visits ?? 0,
        ),
      "No questions have been answered yet.",
    ),
  ),
  section(
    "Where they stopped",
    quiet(
      "What the game waited for when it was put away without an ending, half an hour ago or more.",
    ),
    some(
      report.stops,
      ({ chapter, prompt, visits }) =>
        el(
          "article",
          {},
          el("small", {}, `${nameOf(chapter)} · ${many(visits, "visit")}`),
          el("p", {}, prompt || "Between two questions"),
        ),
      "Nobody has stopped.",
      5,
    ),
  ),
  section(
    "What they choose",
    quiet("Choices that have no right answer."),
    some(
      choices(report),
      ({ chapter, prompt, rows }) => {
        const all = rows.reduce((sum, { times }) => sum + times, 0)
        const isList = rows.some(({ value }) =>
          prompt.split(" | ").includes(value),
        )
        return el(
          "article",
          {},
          el("small", {}, nameOf(chapter)),
          // Without words of its own, the question is only its answers.
          ...(isList ? [] : [el("h3", {}, prompt)]),
          el(
            "div",
            { class: "bars" },
            ...rows.map(({ times, value }) =>
              bar(value, `${times}`, [["went", times / all]]),
            ),
          ),
        )
      },
      "No choices yet.",
      5,
    ),
  ),
]

const KINDS: Record<string, string> = {
  again: "Went back to a crossroads",
  away: "Put the game away",
  choice: "Chose",
  end: "Reached an ending",
  error: "Error",
  evidence: "Answered",
  hear: "Listened",
  help: "Tänk efter",
  look: "Looked at",
  lost: "Lost the testimony",
  near: "Almost right",
  note: "Wrote a note",
  open: "Came to the start screen",
  resume: "Went on with a saved night",
  start: "Began the chapter",
  wrong: "Wrong",
}

const story = (all: Step[]) =>
  el(
    "ol",
    { class: "steps" },
    ...all.map(({ at, chapter, kind, prompt, value }, index) =>
      el(
        "li",
        { "data-kind": kind },
        ...(all[index - 1]?.chapter === chapter
          ? []
          : [el("h4", {}, nameOf(chapter))]),
        el("small", {}, spent(at)),
        el(
          "div",
          {},
          el("strong", {}, KINDS[kind] ?? kind),
          value ? ` ${kind === "end" ? "" : value}` : "",
          // What a miss was about stands in the answer just before it.
          ...(prompt && !["lost", "near", "wrong"].includes(kind)
            ? [el("small", {}, prompt)]
            : []),
        ),
      ),
    ),
  )

/** What happened in a visit, fetched when it is opened. */
const opened = (
  id: string,
  title: (Node | string)[],
  ...more: HTMLElement[]
) => {
  const box = el("div", { role: "status" })
  const row = el("details", {}, el("summary", {}, ...title), ...more, box)
  let has = false
  row.addEventListener("toggle", async () => {
    if (!row.open || has) return
    has = true
    box.replaceChildren(quiet("Loading …"))
    try {
      box.replaceChildren(
        story((await (await ask(`visits/${id}`)).json()) as Step[]),
      )
    } catch (error) {
      has = false
      box.replaceChildren(quiet(`${reason(error)} Close it and try again.`))
    }
  })
  return row
}

export const notes = ({ errors, notes: written }: Report) => [
  section(
    "Notes from players",
    some(
      written,
      ({ at, chapter, device, id, prompt, text }) =>
        el(
          "article",
          {},
          el(
            "small",
            {},
            `${when(at)} · ${nameOf(chapter)} · ${nameOf(device)}`,
          ),
          el("blockquote", {}, text),
          ...(prompt ? [quiet(`The game was at: ${prompt}`)] : []),
          opened(id, ["What they did"]),
        ),
      "No notes. Players write them in the menu, under “Något är fel här”.",
    ),
  ),
  section(
    "Errors",
    some(
      errors,
      ({ at, build, text, times, visits }) =>
        el(
          "article",
          {},
          el(
            "small",
            {},
            build === BUILD_ID
              ? "Seen in this version"
              : `Last seen in version ${build}`,
            ` · ${when(at)}`,
          ),
          el("p", { class: "code" }, text),
          quiet(`${many(times, "time")} in ${many(visits, "visit")}`),
        ),
      "No errors.",
    ),
  ),
]

const visit = (each: Visit, reload: () => void) => {
  const { ended, id, mine, reached, wrong } = each
  const mark = button(
    mine ? "Count it again" : "This was me, leave it out",
    async () => {
      mark.disabled = true
      try {
        await ask(`visits/${id}/mine`, mine ? "DELETE" : "PUT")
        reload()
      } catch (error) {
        mark.disabled = false
        mark.textContent = `${reason(error)} Try again`
      }
    },
    "ui-tonal ui-small",
  )
  const row = opened(
    id,
    [
      el(
        "span",
        {},
        ended ? "Reached an ending" : `Got to ${nameOf(reached)}`,
        ...(mine ? [" (left out)"] : []),
      ),
      el(
        "small",
        {},
        [
          when(each.started_at),
          nameOf(each.device),
          nameOf(each.language),
          spent(each.seconds),
          `${wrong} wrong`,
        ].join(" · "),
      ),
    ],
    mark,
  )
  row.classList.toggle("is-mine", !!mine)
  return row
}

export const visits = (report: Report, reload: () => void) => [
  section(
    "Latest visits",
    quiet(
      "Open one to see what happened. If it was you, you can leave it out of all the numbers.",
    ),
    some(report.visits, (each) => visit(each, reload), "No visits yet.", 20),
  ),
]
