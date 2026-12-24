import type { EntryId } from "./notebook.ts"
import { decode, encode, type Run } from "./tape.ts"

/** Ids from before people were renamed, which saves and old logs still have. */
const RENAMED: Record<string, string> = {
  andreas: "attila",
  andreasCounts: "attilaCounts",
  andreasGlasses: "attilaGlasses",
  andreasToes: "attilaToes",
  bareAndreas: "bareAttila",
  gustav: "gunde",
  gustavClogs: "gundeClogs",
  kari: "elseMarie",
  kariFree: "elseMarieFree",
  kariIn: "elseMarieIn",
  kariRuhig: "elseMarieRuhig",
  olsson: "kling",
  perfectSchwalbe: "perfectEisvogel",
  poemsAndreas: "poemsAttila",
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

/** A run with the names that everyone has now. */
export const updated = (run: Run): Run => ({
  ...run,
  book: run.book.map((id) => renamed(id) as EntryId),
  flags: keys(run.flags),
  ...(run.looked && { looked: keys(run.looked) }),
  ...(run.moves && { moves: moves(run.moves) }),
})

/** What has been reworded where the answer matters, with the latest first. */
const REWORDED: [now: string, before: string][] = [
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

const SPEAKER = /^(\S+ (?:look at )?)(andreas|gustav|kari|olsson)(?=:)/
const CLUE = new RegExp(
  `\\b(${Object.keys(RENAMED)
    .filter((id) => /[A-Z]/.test(id))
    .join("|")})\\b`,
  "g",
)

/** A line of the log, which can be from before the names were changed. */
export const updatedLine = (line: string) =>
  line
    .replace(SPEAKER, (_, before: string, id: string) => before + renamed(id))
    .replace(CLUE, renamed)
