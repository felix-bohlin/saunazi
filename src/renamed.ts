import type { EntryId } from "./notebook.ts"
import { decode, encode, fingerprint, type Move, type Run } from "./tape.ts"

/** Ids from before people and things were renamed, which saves and old logs still have. */
const RENAMED: Record<string, string> = {
  andreas: "tommy",
  andreasCounts: "tommyCounts",
  andreasGlasses: "tommyGlasses",
  andreasToes: "tommyToes",
  attila: "tommy",
  attilaCounts: "tommyCounts",
  attilaGlasses: "tommyGlasses",
  attilaToes: "tommyToes",
  bareAndreas: "bareTommy",
  bareAttila: "bareTommy",
  gustav: "gunde",
  gustavClogs: "gundeClogs",
  kari: "elseMarie",
  kariFree: "elseMarieFree",
  kariIn: "elseMarieIn",
  kariRuhig: "elseMarieRuhig",
  olsson: "kling",
  perfectSchwalbe: "perfectEisvogel",
  poemsAndreas: "poemsTommy",
  poemsAttila: "poemsTommy",
  tesla: "raceBicycle",
}

const renamed = (id: string) => RENAMED[id] ?? id

const keys = (record: Record<string, number>) =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [renamed(key), value]),
  )

/** Only these have ids in them. The rest is what the player wrote. */
const WITH_IDS = ["evidence", "hear", "look"]

const moves = (made: string) => {
  try {
    return decode(made)
      .map((move) =>
        encode(
          WITH_IDS.includes(move.kind)
            ? { ...move, value: move.value.split("+").map(renamed).join("+") }
            : move,
        ),
      )
      .join(" ")
  } catch {
    // Whoever restores it says what is wrong with it.
    return made
  }
}

/** The opening asks this before it goes back to the afternoon. */
export const OPENING = "Gå ut och se efter. | Stanna i vedboden."

const step = (kind: Move["kind"], asked = "", value = ""): Move => ({
  after: 0,
  kind,
  mark: fingerprint(asked),
  value,
})

/**
 * The night used to open with the sounds in the dark and a second title, and
 * only then ask for the name. Whoever got past that has seen the new opening
 * as far as the story knows, and goes on from where they were.
 */
const reopened = (made: Move[]) => {
  const name = made.findIndex(({ kind }) => kind === "name")
  const before = made.slice(0, Math.max(0, name))
  const title = before.findLastIndex(({ kind }) => kind === "title")
  if (before.findIndex(({ kind }) => kind === "title") === title) return made
  const rest = made.slice(name + 1)
  // The line about the cold, which is no longer there.
  const cold = rest.findIndex(({ kind }) => kind === "tap")
  return [
    ...before.toSpliced(title, 1),
    made[name]!,
    step("task"),
    step("choice", OPENING, "0"),
    step("tap"),
    step("title"),
    ...(cold < 0 ? rest : rest.toSpliced(cold, 1)),
  ]
}

const opening = (run: Run, made: string) => {
  if (run.chapter !== "prologue" || run.from) return made
  try {
    return reopened(decode(made)).map(encode).join(" ")
  } catch {
    return made
  }
}

/** A run as it would have been saved now. */
export const updated = (run: Run): Run => ({
  ...run,
  book: run.book.map((id) => renamed(id) as EntryId),
  flags: keys(run.flags),
  ...(run.looked && { looked: keys(run.looked) }),
  ...(run.moves && { moves: opening(run, moves(run.moves)) }),
})

/** What has been reworded where the answer matters, with the latest first. */
const REWORDED: [now: string, before: string][] = [
  ["När skrev han den raden?", "När skrev han det egentligen?"],
  [
    "Under övningen satt jag i omklädningsrummet, från början till slut.",
    "Under övningen satt jag i omklädningsrummet och skrev i loggboken.",
  ],
  ["Ta in Else-Marie som vittne.", "Ta med Else-Marie in som vittne."],
  ["Tommy", "Attila"],
  ["Eisvogel", "Schwalbe"],
  ["Vivi Stern", "Vivi Strand"],
  [
    "Varför trodde mannen att Attila var Schwalbe? Välj två ledtrådar.",
    "Vad trodde han att han hade hört? Välj två ledtrådar.",
  ],
]

/** A question as it has been put, back to those who saved the longest ago. */
export const askedBefore = (prompt: string) => {
  const asked = [prompt]
  for (const [now, before] of REWORDED)
    asked.push(asked.at(-1)!.replaceAll(now, before))
  return asked
}

/** Those whose old ids are names that a player can write, so only a speaker is renamed. */
const PEOPLE = ["andreas", "attila", "gustav", "kari", "olsson"]
const SPEAKER = new RegExp(`^(\\S+ (?:look at )?)(${PEOPLE.join("|")})(?=:)`)
const CLUE = new RegExp(
  `\\b(${Object.keys(RENAMED)
    .filter((id) => !PEOPLE.includes(id))
    .join("|")})\\b`,
  "g",
)

/** A line of the log, which can be from before the names were changed. */
export const updatedLine = (line: string) =>
  line
    .replace(SPEAKER, (_, before: string, id: string) => before + renamed(id))
    .replace(CLUE, renamed)
