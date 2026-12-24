import { ICONS } from "./icons.ts"
import { t } from "./language.ts"
import {
  entry,
  SAYS_IT_ALL,
  THREADS,
  type About,
  type EntryId,
  type Thread,
} from "./notebook.ts"

export type Section = {
  id: "known" | "used" | Thread
  ids: EntryId[]
  title: string
}

const ORDER: About[] = [
  "ladder",
  "dark",
  "attila",
  "agda",
  "kallfors",
  "kullberg",
  "vivi",
  "pertti",
  "elseMarie",
  "gunde",
  "keeper",
]

/** Everything in the apron, once, under the question it may help to answer. */
export const sections = (book: EntryId[]): Section[] => {
  const used = new Set(book.flatMap((id) => SAYS_IT_ALL[id] ?? []))
  const open = book.filter((id) => !used.has(id))
  const threads = Object.entries(THREADS) as [Thread, string][]
  return [
    {
      id: "known" as const,
      ids: open.filter((id) => entry(id).kind === "deduction").toReversed(),
      title: "Det här vet jag säkert",
    },
    ...threads.map(([id, title]) => ({
      id,
      ids: open
        .filter((each) => entry(each).thread === id)
        .toSorted(
          (a, b) =>
            ORDER.indexOf(entry(a).about) - ORDER.indexOf(entry(b).about) ||
            (id === "dark"
              ? entry(a).title.localeCompare(entry(b).title)
              : book.indexOf(a) - book.indexOf(b)),
        ),
      title,
    })),
    {
      id: "used" as const,
      ids: book.filter((id) => used.has(id)),
      title: "Avklarat",
    },
  ].filter(({ ids }) => ids.length > 0)
}

/** Where in the apron something is. */
export const sectionOf = (book: EntryId[], id: EntryId) =>
  sections(book).find(({ ids }) => ids.includes(id))?.id

type Options = {
  fill: (text: string) => string
  /** The few that are left to choose from. They are shown in full. */
  few?: EntryId[] | undefined
  icon: (about: About) => HTMLElement
  /** Called when the player opens a section or a clue. */
  opened: () => void
  /** What the open question is about: a section, or a clue to lay open. */
  sought?: EntryId | Section["id"] | undefined
  /** What the player has picked, when there is something to pick. */
  picked?: EntryId[] | undefined
}

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = "",
) => {
  const element = document.createElement(tag)
  element.className = className
  element.textContent = text
  return element
}

/**
 * What the player holds up, one place for each clue that is asked for. The
 * empty ones say what to do, and a clue is put back by tapping it.
 */
export const hold = (
  box: HTMLElement,
  picked: EntryId[],
  count: number,
  { fill, icon }: Pick<Options, "fill" | "icon">,
) => {
  const places = Array.from({ length: count }, (_, index) => {
    const id = picked[index]
    if (!id)
      return el(
        "span",
        "held",
        t(index === 0 ? "Välj en ledtråd i listan" : "Välj en till"),
      )
    const { about, title } = entry(id)
    const button = el("button", "held")
    button.type = "button"
    button.dataset.held = id
    button.setAttribute(
      "aria-label",
      t("Lägg tillbaka: {clue}", { clue: title }),
    )
    button.append(icon(about), el("b", "", fill(title)), el("i", "", "×"))
    return button
  })
  box.replaceChildren(
    ...places.flatMap((place, index) =>
      index > 0 ? [el("span", "held-plus", "+"), place] : [place],
    ),
  )
}

/** Shows the apron. It stays at the section the player last had open. */
export class Apron {
  private last: Section["id"] | null = null
  /** What was there the last time it was shown, to tell what is new. */
  private seen: Set<EntryId> | null = null

  render(list: HTMLElement, book: EntryId[], options: Options) {
    list.classList.add("book")
    list.replaceChildren()
    if (book.length === 0) {
      list.append(
        el(
          "p",
          "book-empty",
          t(
            "Här är det tomt än så länge. Tryck på någon för att titta närmare på dem.",
          ),
        ),
      )
      return
    }
    // Until something has been worked out, it says what all of this is for.
    if (!options.picked && !book.some((id) => entry(id).kind === "deduction"))
      list.append(
        el(
          "p",
          "book-use",
          t(
            "Här samlas allt du vet. Du får välja bland ledtrådarna när någon ljuger, och lägga ihop två när du ska lista ut något.",
          ),
        ),
      )
    if (options.few) {
      list.append(...options.few.map((id) => this.clue(id, options, true)))
      return
    }
    const all = sections(book)
    const newest = all.find(({ ids }) => ids.includes(book.at(-1)!))
    const sought = all.find(
      ({ id, ids }) =>
        id === options.sought || ids.some((each) => each === options.sought),
    )
    const start = sought ?? all.find(({ id }) => id === this.last) ?? newest
    for (const section of all)
      list.append(this.section(section, section === start, options))
    // What has come since the last look has a dot, and so has its section.
    const { seen } = this
    for (const clue of seen ? list.querySelectorAll("[data-entry]") : []) {
      if (seen!.has((clue as HTMLElement).dataset.entry as EntryId)) continue
      clue.classList.add("is-new")
      clue.closest(".book-section")?.classList.add("has-new")
    }
    this.seen = new Set(book)
  }

  /** Shows what is picked, also in sections that are closed. */
  mark(list: HTMLElement, picked: EntryId[]) {
    for (const clue of list.querySelectorAll<HTMLElement>("[data-entry]")) {
      const on = picked.includes(clue.dataset.entry as EntryId)
      clue.setAttribute("aria-pressed", `${on}`)
      if (!clue.closest(".book-section")) continue
      clue.querySelector<HTMLElement>(".book-text")!.hidden = !on
    }
    for (const box of list.querySelectorAll(".book-section")) {
      const count = box.querySelector<HTMLElement>(".book-count")!
      const on = box.querySelectorAll('[aria-pressed="true"]').length
      count.classList.toggle("is-picked", on > 0)
      count.textContent =
        on > 0
          ? t(on === 1 ? "1 vald" : "{count} valda", { count: on })
          : `${box.querySelectorAll("[data-entry]").length}`
    }
  }

  private section(
    { id, ids, title }: Section,
    open: boolean,
    options: Options,
  ) {
    const box = el("details", "book-section")
    box.dataset.section = id
    box.open = open
    const head = el("summary", "")
    head.append(
      el("span", "", t(title)),
      el("b", "book-count", `${ids.length}`),
    )
    box.append(head)
    if (id === "used")
      box.append(
        el(
          "p",
          "book-why",
          t("De här ledtrådarna har redan lett fram till något annat du vet."),
        ),
      )
    box.append(...ids.map((each) => this.clue(each, options)))
    // A click, since opening it from here is not something the player did.
    head.addEventListener("click", () => {
      options.opened()
      this.last = box.open ? null : id
      for (const other of box.parentElement?.children ?? [])
        if (other !== box && other instanceof HTMLDetailsElement)
          other.open = false
      requestAnimationFrame(() => head.scrollIntoView({ block: "nearest" }))
    })
    return box
  }

  private clue(
    id: EntryId,
    { fill, icon, opened, picked, sought }: Options,
    full = id === sought,
  ) {
    const { about, kind, text, title } = entry(id)
    const button = el("button", "book-entry")
    button.type = "button"
    button.dataset.entry = id
    button.dataset.kind = kind
    const words = el("span", "book-words")
    const detail = el("span", "book-text", fill(text))
    detail.hidden = !full
    words.append(el("b", "", fill(title)), detail)
    button.append(icon(about), words)
    if (picked) {
      const box = el("span", "book-tick")
      box.innerHTML = ICONS.tick
      button.append(box)
    } else
      button.addEventListener("click", () => {
        opened()
        detail.hidden = !detail.hidden
        button.setAttribute("aria-expanded", `${!detail.hidden}`)
      })
    button.setAttribute(
      picked ? "aria-pressed" : "aria-expanded",
      `${!picked && full}`,
    )
    return button
  }
}
