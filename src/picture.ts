import { mapAddress } from "./art.ts"
import { t } from "./language.ts"
import {
  MAP,
  PLACES,
  ROWS,
  type PlaceId,
  type Standing,
  type Whereabouts,
} from "./places.ts"

/** How the story shows someone, which the picture leaves to it. */
type Showing = {
  calls(who: Standing["who"]): string
  face(who: Standing["who"]): HTMLElement
  fill(text: string): string
}

type Picking = {
  /** The place that help has pointed out. */
  lit?: PlaceId | undefined
  tapped(place: PlaceId): void
}

/** How many pixels there are to each of the picture's own. */
const SCALE = 2

const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  text = "",
) => {
  const made = document.createElement(tag)
  made.className = className
  made.textContent = text
  return made
}

/** Who was at a place for certain, as one sentence. */
const were = (people: Standing[], calls: Showing["calls"]) => {
  const names = people
    .filter(({ sure, who }) => sure && who !== "keeper")
    .map(({ who }) => calls(who))
  const mine = people.some(({ who }) => who === "keeper")
  const [name = "", other = ""] = names
  if (mine)
    return name ? t("{name} och jag var här.", { name }) : t("Jag var här.")
  if (other) return t("{name} och {other} var här.", { name, other })
  return name && t("{name} var här.", { name })
}

/** What people say of a place, and under it what the keeper knows. */
const told = (
  places: Whereabouts,
  id: PlaceId,
  { calls, face, fill }: Showing,
) => {
  const people = places.at(id)
  const claims = people.flatMap(({ says, who }) => {
    if (!says) return []
    const line = element("p", "place-says")
    const words = element("span")
    words.append(element("b", "", `${calls(who)}: `), fill(says))
    line.append(face(who), words)
    return [line]
  })
  const known = [
    were(people, calls),
    ...people
      .filter(({ lies }) => lies)
      .map(({ who }) => t("{name} var inte här.", { name: calls(who) })),
    ...(id === places.stranger
      ? [t("Någon mer var här, men jag vet inte vem.")]
      : []),
    ...(places.notes.get(id) ?? []).map(fill),
  ].filter(Boolean)
  return [
    ...claims,
    ...(claims.length > 0 && known.length > 0
      ? [element("h4", "", t("Det här vet jag"))]
      : []),
    ...known.map((text) => element("p", "", text)),
  ]
}

/** A long word that may be divided, where it does not fit on one line. */
const divided = (name: string) => name.replace("ningsrum", "nings\u00ADrum")

const tile = (id: PlaceId) => {
  const button = element("button", "place")
  button.type = "button"
  button.dataset.place = id
  button.setAttribute("aria-pressed", "false")
  const view = element("img", "place-view")
  view.alt = ""
  view.src = mapAddress()
  view.width = MAP.width * SCALE
  view.height = MAP.height * SCALE
  const { x, y } = PLACES[id].at
  view.style.translate = `${-x * SCALE}px ${-y * SCALE}px`
  button.append(
    view,
    element("b", "", divided(t(PLACES[id].name))),
    element("span", "place-people"),
  )
  return button
}

/** What the frames around the faces mean, for those that are there. */
const legend = (places: Whereabouts) => {
  const all = [...places.people.values()].flat()
  const kinds = [
    all.some(({ sure }) => sure) && ["true", t("var där")],
    all.some(({ lies, sure }) => !sure && !lies) && [
      "false",
      t("säger det själv"),
    ],
    all.some(({ lies }) => lies) && ["lies", t("ljuger")],
  ].filter((kind) => !!kind)
  const line = element("p", "place-legend")
  // With one kind of frame there is nothing to tell apart.
  if (kinds.length > 1)
    line.append(
      ...kinds.map(([kind = "", means = ""]) => {
        const each = element("span", "", means)
        const mark = element("i", kind === "lies" ? "is-lying" : "")
        mark.dataset.sure = `${kind === "true"}`
        each.prepend(mark)
        return each
      }),
    )
  else line.hidden = true
  return line
}

/**
 * Draws who was where, each place as a piece of the pontoon with the people
 * in it. A tap opens what is known of it. Gives a way to open one.
 */
export const drawPicture = (
  box: HTMLElement,
  places: Whereabouts,
  showing: Showing,
  picking?: Picking,
) => {
  const { calls, face } = showing
  const about = element("div", "place-told")
  about.setAttribute("aria-live", "polite")
  about.append(
    element("p", "", t("Tryck på en plats för att se vad du hörde där.")),
  )
  const tiles = ROWS.flat().map(tile)
  const show = (id: PlaceId) => {
    for (const each of tiles)
      each.setAttribute("aria-pressed", `${each.dataset.place === id}`)
    about.replaceChildren(...told(places, id, showing))
    about.scrollTop = 0
    about.scrollIntoView({ block: "nearest" })
  }
  for (const button of tiles) {
    const id = button.dataset.place as PlaceId
    const people = places.at(id)
    const lit = picking?.lit === id
    button.classList.toggle("is-lit", lit)
    button.classList.toggle("is-asked", !!picking && places.asked.has(id))
    button.querySelector(".place-people")!.append(
      ...people.map(({ lies, sure, who }) => {
        const frame = element("i", lies ? "is-lying" : "")
        frame.dataset.sure = `${sure}`
        frame.title = calls(who)
        frame.append(face(who))
        return frame
      }),
      ...(id === places.stranger ? [element("i", "place-nobody", "?")] : []),
    )
    button.setAttribute(
      "aria-label",
      [
        t(PLACES[id].name),
        ...people.map(({ lies, sure, who }) => {
          const name = calls(who)
          if (lies) return t("{name} ljuger om att ha varit här", { name })
          return sure ? name : t("{name} säger sig ha varit här", { name })
        }),
        ...(id === places.stranger ? [t("någon till")] : []),
        ...(lit ? [t("det är här")] : []),
      ].join(", "),
    )
    button.addEventListener("click", () => {
      show(id)
      picking?.tapped(id)
    })
  }
  box.className = "places"
  const all = element("div", "places-all")
  for (const row of ROWS) {
    const line = element("div", "places-row")
    line.append(
      ...tiles.filter(({ dataset }) => row.includes(dataset.place as PlaceId)),
    )
    all.append(line)
  }
  all.append(legend(places))
  box.replaceChildren(all, about)
  return show
}
