import { describe, expect, it } from "vitest"
import { Deduction } from "../../src/deduction.ts"
import type { EntryId } from "../../src/notebook.ts"
import { PATIENCE, Testimony, type Contradiction } from "../../src/testimony.ts"

const DENT: Contradiction = { at: 0, evidence: ["agdaRule"] }
const LIE: Contradiction = {
  at: 1,
  evidence: ["glasses", "printsTwo"],
  final: true,
}
const LAST: Contradiction = { at: 2, evidence: ["gate"], final: true }
const WRONG: EntryId = "bun"

const hear = (need?: number) => new Testimony(3, [DENT, LIE, LAST], need)

describe("Testimony", () => {
  it("is won when every lie is proved", () => {
    const testimony = hear()
    testimony.next()
    expect(testimony.lie).toBe(LIE)
    expect(testimony.show("printsTwo")).toEqual({
      hit: LIE,
      kind: "proof",
      after: [],
    })
    expect(testimony).toMatchObject({ at: 2, won: false })
    testimony.show("gate")
    expect(testimony).toMatchObject({ lost: false, misses: 0, won: true })
  })

  it("can need fewer lies than there are", () => {
    const testimony = hear(1)
    testimony.next()
    testimony.show("glasses")
    expect(testimony.won).toBe(true)
  })

  it("moves on after a dent, which proves nothing", () => {
    const testimony = hear()
    expect(testimony.lie).toBeUndefined()
    expect(testimony.show("agdaRule")).toMatchObject({
      hit: DENT,
      kind: "dent",
    })
    expect(testimony).toMatchObject({ at: 1, misses: 0, won: false })
  })

  it("does not count what has been said already as a miss", () => {
    const testimony = hear()
    testimony.show("agdaRule")
    testimony.next()
    testimony.next()
    expect(testimony).toMatchObject({ at: 0, spent: true })
    expect(testimony.show("agdaRule").kind).toBe("said")
    expect(testimony).toMatchObject({ at: 1, misses: 0 })
  })

  it("counts a room that got too hot as a miss", () => {
    const testimony = hear()
    expect(testimony.overheat().kind).toBe("miss")
    testimony.show(WRONG)
    expect(testimony.overheat().kind).toBe("lost")
  })

  it("is lost at the third miss, and stays at the statement until then", () => {
    const testimony = hear()
    const kinds = Array.from(
      { length: PATIENCE },
      () => testimony.show(WRONG).kind,
    )
    expect(kinds).toEqual(["miss", "miss", "lost"])
    expect(testimony).toMatchObject({ at: 0, lost: true, won: false })
  })

  it("does not take proof of one statement against another, nor count it", () => {
    const testimony = hear()
    expect(testimony.show("glasses").kind).toBe("elsewhere")
    expect(testimony).toMatchObject({ at: 0, misses: 0, won: false })
    expect(testimony.show(WRONG).kind).toBe("miss")
  })

  it("helps a little more each time the keeper is stuck", () => {
    const testimony = hear()
    const round = () => [
      ...testimony.next(),
      ...testimony.next(),
      ...testimony.next(),
    ]
    expect(round()).toEqual(["again"])
    expect(round()).toEqual(["again", { kind: "hint" }])
    expect(round()).toEqual(["again", { at: 1, evidence: [], kind: "lie" }])
    const tell = { at: 1, evidence: LIE.evidence, kind: "lie" }
    expect(round()).toEqual(["again", tell])
    expect(testimony.show(WRONG)).toEqual({ kind: "miss", after: [tell] })
  })

  it("thinks a lie over one step at a time, without a miss", () => {
    const testimony = hear()
    expect(testimony.think()).toEqual({ hit: LIE, step: "hint" })
    expect(testimony.at).toBe(0)
    expect(testimony.think()).toEqual({ hit: LIE, step: "few" })
    expect(testimony.at).toBe(1)
    testimony.next()
    expect(testimony.think()).toEqual({ hit: LIE, step: "answer" })
    expect(testimony.think()).toEqual({ hit: LIE, step: "answer" })
    expect(testimony).toMatchObject({ at: 1, misses: 0 })
  })

  it("thinks over the lie being told, and forgets it once proved", () => {
    const testimony = hear()
    testimony.next()
    testimony.next()
    expect(testimony.think()).toEqual({ hit: LAST, step: "hint" })
    testimony.show("gate")
    expect(testimony.help).toBeUndefined()
    expect(testimony.think()).toEqual({ hit: LIE, step: "hint" })
  })

  it("is stuck after two misses, until a lie is proved", () => {
    const testimony = hear()
    testimony.next()
    testimony.show(WRONG)
    expect(testimony.stuck).toBe(false)
    testimony.show(WRONG)
    expect(testimony.stuck).toBe(true)
    testimony.show("glasses")
    expect(testimony.stuck).toBe(false)
  })

  it("starts over with the help once a lie is proved", () => {
    const testimony = hear()
    testimony.show(WRONG)
    expect(testimony.show(WRONG).after).toEqual([{ kind: "hint" }])
    testimony.next()
    testimony.show("glasses")
    expect(testimony.next()).toEqual(["again"])
  })
})

describe("Testimony for those who find it hard", () => {
  it("narrows down the lie at hand, but never gives it away", () => {
    const testimony = hear()
    testimony.narrow()
    expect(testimony.help).toBeUndefined()
    testimony.next()
    const steps = Array.from({ length: 3 }, () => {
      testimony.narrow()
      return testimony.help?.step
    })
    expect(steps).toEqual(["hint", "few", "few"])
  })

  it("does not mind what is at least about the right person", () => {
    const testimony = hear()
    testimony.next()
    expect(testimony.show(WRONG, { near: true }).kind).toBe("near")
    expect([...testimony.ruledOut]).toEqual([WRONG])
    expect(testimony.misses).toBe(0)
  })

  it("is never lost when guesses do not count", () => {
    const testimony = hear()
    for (let times = 0; times < 9; times++)
      expect(testimony.show(WRONG, { counts: false }).kind).toBe("miss")
    expect(testimony.overheat(false).kind).toBe("miss")
    expect(testimony.lost).toBe(false)
  })

  it("knows when everyone has been heard", () => {
    const testimony = hear()
    testimony.next()
    testimony.next()
    expect(testimony.heard).toBe(false)
    testimony.next()
    expect(testimony.heard).toBe(true)
  })
})

const deduce = () => new Deduction("printsBare", ["nineToes", "attilaToes"])

describe("Deduction", () => {
  it("takes the two halves in either order", () => {
    expect(deduce().join(["printsBare", "attilaToes"])).toBe("right")
    expect(deduce().join(["nineToes", "printsBare"])).toBe("right")
  })

  it("does not take two of the same half", () => {
    expect(deduce().join(["nineToes", "attilaToes"])).toBe("same")
  })

  it("tells when one of the two is right", () => {
    expect(deduce().join(["bun", "printsBare"])).toBe("half")
    expect(deduce().join(["bun", "krona"])).toBe("wrong")
  })

  it("gives the hint after two wrong pairs, not after backing out", () => {
    const deduction = deduce()
    for (let times = 0; times < 3; times++)
      expect(deduction.join([])).toBe("none")
    deduction.join(["printsBare", "bun"])
    expect(deduction.stuck).toBe(false)
    deduction.join(["printsBare", "krona"])
    expect(deduction.stuck).toBe(true)
  })

  it("thinks it over one step at a time, without a miss", () => {
    const deduction = deduce()
    const steps = Array.from({ length: 4 }, () => {
      deduction.think()
      return deduction.step
    })
    expect(steps).toEqual(["hint", "few", "answer", "answer"])
    expect(deduction.stuck).toBe(false)
  })

  it("keeps what was right, and narrows down the rest", () => {
    const deduction = deduce()
    deduction.join(["bun", "printsBare"])
    expect(deduction.kept).toBe("printsBare")
    expect([...deduction.ruledOut]).toEqual(["bun"])
    const steps = Array.from({ length: 3 }, () => {
      deduction.narrow()
      return deduction.step
    })
    expect(steps).toEqual(["hint", "few", "few"])
  })
})
