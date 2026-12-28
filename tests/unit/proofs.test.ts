import { describe, expect, it } from "vitest"
import { accusing, type Flags } from "../../src/paths.ts"
import {
  canWinDawn,
  guessedCards,
  guessing,
  isGuess,
  isGuessed,
  provable,
  risksProof,
} from "../../src/proofs.ts"

const guessed = (...prompts: string[]) => prompts.reduce<Flags>(guessing, {})

describe("what can be proved at dawn", () => {
  it("is everything for a keeper who never guessed", () => {
    expect(provable({})).toBe(5)
    expect(canWinDawn({})).toBe(true)
  })

  it("loses what was guessed at, once for each proof", () => {
    const flags = guessed(
      "Hur fick han ärret?",
      "Vad vet du om mannen vid stegen?",
    )
    expect(isGuess(flags, "fencing")).toBe(true)
    expect(isGuess(flags, "poems")).toBe(false)
    expect(isGuessed(flags, "fencingScar")).toBe(true)
    expect(provable(flags)).toBe(4)
  })

  it("does not take what Agda is up to as proof against Kallfors", () => {
    const flags = guessed("Vad är det Agda stickar?")
    expect(isGuessed(flags, "scarfSigns")).toBe(false)
    expect(provable(flags)).toBe(5)
  })

  it("is only at risk until it has been lost", () => {
    const barefoot = "Vem var det som gick barfota?"
    const clogs = "Vart tog den med träskorna vägen?"
    expect(risksProof({}, clogs)).toBe(true)
    expect(risksProof(guessed(barefoot), clogs)).toBe(false)
    expect(risksProof({}, "Vad är det Agda stickar?")).toBe(false)
    expect(guessedCards(guessed(barefoot, clogs))).toEqual(["Träskorna"])
  })

  it("can no longer be won with three proofs gone, or the wrong name", () => {
    const three = guessed(
      "Hur fick han ärret?",
      "När skrev han den raden?",
      "Vem har skrivit dikten?",
    )
    expect(canWinDawn(three)).toBe(false)
    expect(canWinDawn(accusing({}, "vivi"))).toBe(false)
  })
})
