import type { EntryId } from "./notebook.ts"
import type { Flags } from "./paths.ts"

/**
 * What the keeper holds up at dawn against each of the lies, by what it is
 * called on the cards.
 */
export const CARDS = {
  clogs: "Träskorna",
  fencing: "Fäktningen",
  ledger: "Kolmörkret",
  lockers: "Bullberg vid skåpen",
  poems: "Tommys dikter",
} as const

export type Proof = keyof typeof CARDS

/** How many times Kallfors lies at dawn, one for each. */
export const LIES = Object.keys(CARDS).length

/** How many of the five lies have to be proved for anyone to listen. */
export const NEEDED = 3

/**
 * Every question that can be guessed at, and what it proves. The keeper who has
 * guessed at any of them knows the answer, but not how to show that it is so.
 * What Agda is up to proves nothing about Kallfors. Saves remember which ones
 * were guessed at by their number here, so new ones go last.
 */
export const QUESTIONS: [prompt: string, proof?: Proof, gives?: EntryId][] = [
  ["Vilken plats visar att det inte stämmer?", "clogs"],
  ["Vem var det som gick barfota?", "clogs", "bareTommy"],
  ["Vart tog den med träskorna vägen?", "clogs", "cameBack"],
  ["Vilken plats stämmer inte med det du hörde?", "lockers"],
  ["Var var Bullberg egentligen när det var mörkt?", "lockers"],
  ["Vem har skrivit dikten?", "poems", "poemsTommy"],
  ["Var pratade någon, så nära att hon måste ha hört det?", "clogs"],
  ["Vilken plats stämmer inte längre?", "lockers"],
  ["Vad vet du om mannen vid stegen?", "fencing", "germanKiller"],
  ["Var stod Agda med sin blå lampa?", "clogs"],
  ["Varför trodde mannen att Tommy var Eisvogel?", "poems", "countersign"],
  ["Vem hittade på koden?", undefined, "agdaCode"],
  ["Vad är det Agda stickar?", undefined, "scarfSigns"],
  ["Vad tror du om Agda?", undefined, "eisvogel"],
  ["När skrev han den raden?", "ledger", "ledgerEarly"],
  ["Hur fick han ärret?", "fencing", "fencingScar"],
]

const guesses = (flags: Flags) =>
  QUESTIONS.filter((_, at) => (flags.guessed ?? 0) & (1 << at))

/** The keeper has guessed until there was nothing left to guess. */
export const guessing = (flags: Flags, prompt: string): Flags => {
  const at = QUESTIONS.findIndex(([each]) => each === prompt)
  if (at < 0) return flags
  return { ...flags, guessed: (flags.guessed ?? 0) | (1 << at) }
}

/** Whether something is only a guess, and will not hold at dawn. */
export const isGuess = (flags: Flags, proof: Proof) =>
  guesses(flags).some(([, each]) => each === proof)

/**
 * Whether something in the apron is only a guess. What proves nothing is as good
 * guessed as worked out.
 */
export const isGuessed = (flags: Flags, id: EntryId) =>
  guesses(flags).some(([, proof, each]) => proof && each === id)

/** Whether guessing at a question can still cost the keeper a proof. */
export const risksProof = (flags: Flags, prompt: string) => {
  const proof = QUESTIONS.find(([each]) => each === prompt)?.[1]
  return !!proof && !isGuess(flags, proof)
}

/** What the keeper would have held up at dawn, had it not been a guess. */
export const guessedCards = (flags: Flags) =>
  (Object.keys(CARDS) as Proof[])
    .filter((each) => isGuess(flags, each))
    .map((each) => CARDS[each])

/** How many of the five the keeper can show. */
export const provable = (flags: Flags) =>
  (Object.keys(CARDS) as Proof[]).filter((each) => !isGuess(flags, each)).length

/** Whether there is anything left to win by going back to dawn. */
export const canWinDawn = (flags: Flags) =>
  !flags.accused && provable(flags) >= NEEDED
