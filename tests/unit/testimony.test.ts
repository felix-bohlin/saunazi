import { describe, expect, it } from "vitest"
import type { Level } from "../../src/level.ts"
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
const BOOK: EntryId[] = ["agdaRule", "bun", "gate", "printsTwo", "raceBicycle"]
const SOFT = 1
const HARD = 2

/** Plays a testimony as the story does, a turn at a time. */
const hear = (level: Level, need?: number) => {
  const testimony = new Testimony(3, [DENT, LIE, LAST], need)
  const turn = () => testimony.turn(level)
  return {
    ask: () => {
      turn()
      return testimony.ask(level, BOOK)
    },
    pass: (times = 1) =>
      Array.from({ length: times }, () => {
        turn()
        return testimony.next()
      }).flat(),
    show: (id: EntryId, about = false) => {
      turn()
      testimony.ask(level, BOOK)
      return testimony.show(id, level, about)
    },
    testimony,
    think: () => {
      turn()
      return testimony.think()
    },
    throwWater: (force: number) => {
      turn()
      return testimony.water(force)
    },
    turn,
  }
}

const AGAIN = { heat: 1, kind: "again" }

describe("Testimony", () => {
  it("is won when every lie is proved", () => {
    const { pass, show, testimony, turn } = hear(3)
    pass()
    expect(turn().lie).toBe(LIE)
    expect(show("printsTwo")).toEqual({ after: [], hit: LIE, kind: "proof" })
    expect(turn()).toMatchObject({ at: 2, misses: 0 })
    expect(testimony.won).toBe(false)
    show("gate")
    expect(testimony.won).toBe(true)
    expect(testimony.standing).toEqual([])
  })

  it("can need fewer lies than there are", () => {
    const { pass, show, testimony } = hear(3, 1)
    pass()
    show("glasses")
    expect(testimony.won).toBe(true)
    expect(testimony.standing).toEqual([LAST])
  })

  it("moves on after a dent, which proves nothing", () => {
    const { show, testimony, turn } = hear(3)
    expect(turn().lie).toBeUndefined()
    expect(show("agdaRule")).toMatchObject({ hit: DENT, kind: "dent" })
    expect(turn()).toMatchObject({ at: 1, misses: 0 })
    expect(testimony.won).toBe(false)
  })

  it("does not count what has been said already as a miss", () => {
    const { pass, show, turn } = hear(3)
    show("agdaRule")
    pass(2)
    expect(turn()).toMatchObject({ at: 0, spent: true })
    expect(show("agdaRule").kind).toBe("said")
    expect(turn()).toMatchObject({ at: 1, misses: 0, spent: false })
  })

  it("is lost at the third miss, and stays at the statement until then", () => {
    const { show, testimony, turn } = hear(3)
    const kinds = Array.from({ length: PATIENCE }, () => show(WRONG).kind)
    expect(kinds).toEqual(["miss", "miss", "lost"])
    expect(turn()).toMatchObject({ at: 0, misses: 3, tension: 3 })
    expect(testimony.won).toBe(false)
  })

  it("does not take proof of one statement against another, nor count it", () => {
    const { show, turn } = hear(3)
    expect(show("glasses").kind).toBe("elsewhere")
    expect(turn()).toMatchObject({ at: 0, misses: 0 })
    expect(show(WRONG).kind).toBe("miss")
  })

  it("tells a little more each time the statements start over in vain", () => {
    const { pass, show } = hear(3)
    expect(pass(3)).toEqual([AGAIN])
    expect(pass(3)).toEqual([AGAIN, { kind: "hint" }])
    expect(pass(3)).toEqual([AGAIN, { at: 1, evidence: [], kind: "lie" }])
    const tell = { at: 1, evidence: LIE.evidence, kind: "lie" }
    expect(pass(3)).toEqual([AGAIN, tell])
    expect(show(WRONG)).toEqual({ after: [tell], kind: "miss", misses: 1 })
  })

  it("starts over with that once a lie is proved", () => {
    const { pass, show, turn } = hear(3)
    show(WRONG)
    expect(turn().lit).toBe(false)
    expect(show(WRONG)).toMatchObject({ after: [{ kind: "hint" }] })
    expect(turn().lit).toBe(true)
    pass()
    show("glasses")
    expect(turn().lit).toBe(false)
    expect(pass()).toEqual([AGAIN])
  })
})

describe("Thinking over a testimony", () => {
  it("goes one step at a time, and in the end to the apron", () => {
    const { ask, pass, think, turn } = hear(3)
    expect(think()).toEqual({ hit: LIE, step: "hint" })
    expect(turn()).toMatchObject({ at: 0, picking: false })
    expect(think()).toEqual({ hit: LIE, step: "few" })
    expect(turn()).toMatchObject({ at: 1, picking: false })
    pass()
    expect(think()).toBeUndefined()
    expect(turn()).toMatchObject({ at: 1, misses: 0, picking: true })
    expect(ask()).toMatchObject({ expected: ["printsTwo"], step: "answer" })
  })

  it("is about the lie being told, and is over once that is proved", () => {
    const { ask, pass, show, think } = hear(3)
    pass(2)
    expect(think()).toEqual({ hit: LAST, step: "hint" })
    expect(ask()).toMatchObject({ step: "hint" })
    show("gate")
    expect(ask()).not.toHaveProperty("step")
    expect(think()).toEqual({ hit: LIE, step: "hint" })
  })

  it("stays in the apron when it is about what is asked there", () => {
    const { ask, pass, testimony, turn } = hear(3)
    pass()
    ask()
    expect(testimony.think()).toBeUndefined()
    expect(turn()).toMatchObject({ at: 1, picking: true })
    expect(ask()).toMatchObject({ step: "hint" })
  })

  it("leaves the apron when it is about something else", () => {
    const { ask, testimony, turn } = hear(3)
    ask()
    expect(testimony.think()).toEqual({ hit: LIE, step: "hint" })
    expect(turn().picking).toBe(false)
  })

  it("does not go back to an apron that was put away", () => {
    const { ask, pass, turn } = hear(3)
    pass()
    ask()
    expect(turn().picking).toBe(false)
  })
})

describe("Heat in a testimony", () => {
  it("shows who is lying, and says so the first time only", () => {
    const { pass, throwWater, turn } = hear(3)
    pass()
    expect(throwWater(SOFT)).toEqual({ heat: 2, kind: "warm" })
    expect(turn().sweats).toBe(false)
    expect(throwWater(SOFT)).toEqual({ heat: 3, kind: "tells" })
    expect(turn()).toMatchObject({ sweats: true, tension: 1 })
    expect(pass(2)).toEqual([{ heat: 2, kind: "again" }])
    expect(turn()).toMatchObject({ sweats: false, tension: 0 })
    expect(throwWater(SOFT)).toEqual({ heat: 3, kind: "warm" })
    expect(turn()).toMatchObject({ lie: undefined, sweats: false, tension: 1 })
  })

  it("counts too much of it as a miss", () => {
    const { show, throwWater, turn } = hear(3)
    throwWater(HARD)
    expect(throwWater(HARD)).toEqual({ heat: 1, kind: "out" })
    expect(turn().misses).toBe(1)
    show(WRONG)
    throwWater(HARD)
    expect(throwWater(SOFT).kind).toBe("lost")
  })
})

describe("Testimony for those who are helped", () => {
  it("helps with the lie at hand after each miss, but never tells", () => {
    const { ask, pass, show } = hear(2)
    pass()
    expect(ask()).toEqual({ expected: ["printsTwo"], lit: false })
    const asked = (["bun", "gate"] as const).map((id) => {
      show(id)
      return ask()
    })
    expect(asked).toEqual([
      expect.objectContaining({ ruledOut: new Set(["bun"]), step: "hint" }),
      expect.objectContaining({
        ruledOut: new Set(["bun", "gate"]),
        step: "few",
      }),
    ])
    show("agdaRule")
    expect(ask()).toMatchObject({ step: "few" })
  })

  it("does not mind what is at least about the right person", () => {
    const { pass, show, turn } = hear(2)
    pass()
    expect(show(WRONG, true).kind).toBe("near")
    expect(turn().misses).toBe(0)
  })

  it("says whether there is anything wrong with the statement", () => {
    const statement = [new Testimony(2, [LIE]), new Testimony(2, [LIE])]
    statement[1]!.next()
    expect(
      statement.map((testimony) => {
        testimony.turn(2)
        return testimony.show(WRONG, 2, false)
      }),
    ).toEqual([
      { after: [], heard: "nothing", kind: "miss", misses: 1 },
      { after: [], heard: "lie", kind: "miss", misses: 1 },
    ])
  })

  it("does not keep them at what can be answered but settles nothing", () => {
    const { show } = hear(2)
    expect(show(WRONG)).toMatchObject({ heard: "weak", kind: "miss" })
  })

  it("leaves the others to themselves", () => {
    const { ask, pass, show } = hear(3)
    pass()
    expect(show(WRONG, true)).toEqual({ after: [], kind: "miss", misses: 1 })
    expect(ask()).toEqual({ expected: ["printsTwo"], lit: false })
  })
})

describe("Testimony for those who find it hard", () => {
  it("is never lost", () => {
    const { show, throwWater, turn } = hear(1)
    for (let times = 0; times < 9; times++)
      expect(show(WRONG).kind).toBe("miss")
    throwWater(HARD)
    expect(throwWater(HARD).kind).toBe("out")
    expect(turn()).toMatchObject({ counts: false, misses: 0 })
  })

  it("shows who is lying once everyone has been heard", () => {
    const { pass, turn } = hear(1)
    pass()
    expect(turn()).toMatchObject({ lie: LIE, sweats: false })
    pass(3)
    expect(turn()).toMatchObject({ lie: LIE, sweats: true })
  })

  it("only asks about lies, among a few things from the start", () => {
    const { ask, pass } = hear(1)
    expect(ask()).toBeUndefined()
    pass()
    expect(ask()).toMatchObject({ step: "few" })
  })
})
