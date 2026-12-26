import { describe, expect, it } from "vitest"
import { Deduction } from "../../src/deduction.ts"
import { tellNight } from "../../src/night.ts"
import type { EntryId } from "../../src/notebook.ts"
import type { Hit, Statement } from "../../src/story.ts"
import { Testimony } from "../../src/testimony.ts"
import { dice, StandIn } from "./stand-in.ts"

type Told = { hits: Hit[]; length: number; need: number | undefined }

type Halves = EntryId | EntryId[]

/** Keeps the testimonies and the deductions as the story tells them. */
class Clerk extends StandIn {
  readonly testimonies = new Map<string, Told>()
  /** By what they give. */
  readonly deductions = new Map<EntryId, () => Deduction>()

  override deduce(
    prompt: string,
    first: Halves,
    second: Halves,
    gives: EntryId,
    _hint?: string,
    hunches: Partial<Record<EntryId, string>> = {},
  ) {
    const ideas = Object.keys(hunches) as EntryId[]
    this.deductions.set(gives, () => new Deduction(first, second, ideas))
    return super.deduce(prompt, first, second, gives)
  }

  override testimony(
    ...args: [string, Statement[], Hit[], Parameters<StandIn["testimony"]>[3]]
  ) {
    const [title, statements, hits, { need }] = args
    this.testimonies.set(title, { hits, length: statements.length, need })
    return super.testimony(...args)
  }
}

const clerk = new Clerk(dice(1))
await Promise.race([
  tellNight({ scene: clerk.scene, story: clerk }, "prologue"),
  clerk.over,
])

/** What comes of showing something against a statement, counted from one. */
const show = (title: string, statement: number, id: EntryId) => {
  const { hits, length, need } = clerk.testimonies.get(title)!
  const testimony = new Testimony(length, hits, need)
  for (let at = 1; at < statement; at++) testimony.next()
  testimony.turn(3)
  const { kind } = testimony.show(id, 3, false)
  return { kind, won: testimony.won }
}

describe("a guess that makes sense", () => {
  it.each<[string, number, EntryId]>([
    ["Pappret", 1, "kronor"],
    ["Pappret", 2, "kronor"],
    ["Pappret", 3, "kronor"],
    ["Under däcket", 4, "faintWhisper"],
  ])("settles %s at statement %i with %s", (...guess) => {
    expect(show(...guess)).toEqual({ kind: "proof", won: true })
  })

  it.each<[string, number, EntryId]>([
    ["Direktörens version", 3, "bareTommy"],
    ["Direktörens version", 3, "viviHeard"],
  ])("proves a lie in %s at statement %i with %s", (...guess) => {
    expect(show(...guess).kind).toBe("proof")
  })

  it.each<[string, number, EntryId]>([
    ["Olyckan", 5, "faintWhisper"],
    ["Olyckan", 5, "d2131"],
    ["Mörkläggningen", 4, "agdaRope"],
    ["Mörkläggningen", 5, "coolsInside"],
    ["Under däcket", 1, "faintSneeze"],
    ["Under däcket", 1, "sawFolding"],
    ["Under däcket", 4, "faintOars"],
    ["Direktörens version", 4, "faintBookkeeper"],
  ])("is answered in %s at statement %i with %s", (...guess) => {
    expect(show(...guess).kind).toBe("dent")
  })

  it.each<[string, number, EntryId]>([
    ["Under däcket", 1, "d2133"],
    ["Under däcket", 1, "faintWhisper"],
  ])("costs nothing in %s at statement %i with %s", (...guess) => {
    expect(show(...guess).kind).toBe("elsewhere")
  })

  it.each<[string, number, EntryId]>([
    ["Olyckan", 1, "d2131"],
    ["Olyckan", 1, "d2136"],
    ["Direktörens version", 1, "ledgerEarly"],
    ["Direktörens version", 1, "ledgerTime"],
    ["Direktörens version", 2, "notInRoom"],
    ["Direktörens version", 2, "roomEmpty"],
  ])("is told why not in %s at statement %i with %s", (...guess) => {
    expect(show(...guess)).toEqual({ kind: "beside", won: false })
  })

  it("is still wrong when it has nothing to do with it", () => {
    expect(show("Pappret", 1, "ledgerTime").kind).toBe("miss")
    expect(show("Under däcket", 4, "bun").kind).toBe("miss")
  })
})

/** What comes of putting two things together. */
const join = (gives: EntryId, ...pair: EntryId[]) =>
  clerk.deductions.get(gives)!().join(pair).kind

describe("putting two things together", () => {
  it.each<EntryId>([
    "kallforsWords",
    "kallforsAsks",
    "gundeClogs",
    "d2135",
    "heardDoor",
    "kullbergTowel",
  ])("takes %s for a good idea about the man at the ladder", (id) => {
    expect(join("germanKiller", "elseMarieRuhig", id)).toBe("hunch")
  })

  it.each<EntryId>(["printsClogs", "glasses", "viviHeard"])(
    "takes %s as a sign that Tommy was not alone there",
    (id) => {
      expect(join("germanKiller", "elseMarieRuhig", id)).toBe("right")
    },
  )

  it("does not mind a guess at who followed Vivi", () => {
    expect(join("poemsTommy", "poem", "stopFollowing")).toBe("hunch")
    expect(join("poemsTommy", "poem", "poemsVivi")).toBe("half")
  })
})
