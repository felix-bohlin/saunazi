import { ENTRIES, type EntryId } from "./notebook.ts"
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

/** What is pressed now where water used to be thrown in code by hand. */
const CODES: [code: string, instead?: string][] = [
  ["..-", "Ställ samma fråga med vatten."],
  [".----", "Kasta på efter mönstret i halsduken."],
  // The keeper answers without being asked twice.
  ["-.--"],
]

/** How a night that was skipped past the code was saved. */
const SKIPPED = "!"

/** A throw that went wrong was talked about, which took a tap. */
const unthrown = (made: Move[]) => {
  const kept: Move[] = []
  let missed = false
  for (const move of made) {
    const code =
      move.kind === "evidence"
        ? CODES.find(([each]) => fingerprint(`morse ${each}`) === move.mark)
        : undefined
    if (code) {
      const [right, instead] = code
      missed = move.value !== right && move.value !== SKIPPED
      if (!missed && instead)
        kept.push({ ...step("choice", instead, "0"), after: move.after })
    } else if (!missed || move.kind !== "tap") kept.push(move)
  }
  return kept
}

const uncoded = (made: string) => {
  try {
    return unthrown(decode(made)).map(encode).join(" ")
  } catch {
    return made
  }
}

/** A run as it would have been saved now. */
export const updated = (run: Run): Run => ({
  ...run,
  // What is no longer in the story has nothing to say.
  book: run.book
    .map((id) => renamed(id) as EntryId)
    .filter((id) => Object.hasOwn(ENTRIES, id)),
  flags: keys(run.flags),
  ...(run.looked && { looked: keys(run.looked) }),
  ...(run.moves && { moves: uncoded(opening(run, moves(run.moves))) }),
})

/** What has been reworded where the answer matters, with the latest first. */
const REWORDED: [now: string, before: string][] = [
  // Before Tommy, whose name is another one further down.
  ["”Tommy?”", "Säg hans namn."],
  ["Säg att han skrev det före övningen.", "Fråga om klockan 21:28."],
  // Only what is read. His id is still "kullberg", which saves have.
  ["Bullberg", "Kullberg"],
  ["Svara med vatten.", "Långt, kort, långt, långt."],
  [
    "Vilken plats visar att det inte stämmer?",
    "Vilken plats stämmer inte med det direktören säger?",
  ],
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
