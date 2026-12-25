import { beforeEach, describe, expect, it, vi } from "vitest"
import { Clock } from "../../src/clock.ts"
import { Moves } from "../../src/moves.ts"
import * as saves from "../../src/saves.ts"
import { readRuns, type Run } from "../../src/tape.ts"

const RUN: Run = { book: [], chapter: "ch1", flags: {}, name: "Saga", words: 0 }

type Wait = Parameters<Moves["ask"]>
type Script = (night: ReturnType<typeof open>) => Promise<void>

const kinds = (run: Run | null) =>
  (run?.moves ?? "").split(" ").map((move) => move[0])

/** A story with nothing to show, that tells what it has been through. */
const open = () => {
  const clock = new Clock(() => false)
  const told: string[] = []
  const log: string[] = []
  const moves: Moves = new Moves(clock, {
    catchingUp: () => {},
    log: (text) => log.push(text),
    replay: (kind, value) => {
      if (kind === "look") void night.look(value)
      else told.push(`${kind} ${value}`)
    },
  })
  const night = {
    ask: async (...wait: Wait) => {
      told.push(`${wait[0]} ${wait[1]} > ${await moves.ask(...wait)}`)
    },
    clock,
    log,
    look: async (who: string) => {
      moves.did("look", who)
      await night.ask("tap", `sees ${who}`)
    },
    moves,
    told,
  }
  return night
}

const begin = (script: Script, run = RUN) => {
  const night = open()
  night.moves.restore(run)
  night.moves.begin(run)
  void script(night)
  return night
}

/** Opens the save again, as a page that has just been loaded would. */
const resume = async (script: Script) => {
  const night = begin(script, saves.saved()!)
  await vi.waitFor(() => expect(night.log.at(-1)).toMatch(/^-- resumed/))
  return night
}

const settled = () => new Promise((resolve) => setTimeout(resolve))

const script =
  (line = "Hej", question = "Ja | Nej"): Script =>
  async ({ ask, clock }) => {
    await ask("title", "Kapitel I")
    await ask("tap", line)
    await clock.wait(20)
    await ask("choice", question)
    await ask("tap", "Slut")
  }

const lookAround: Script = ({ ask }) => ask("done", "Titta")

const playToTheEnd = async () => {
  const night = begin(script())
  night.moves.answer("title")
  await settled()
  night.moves.answer("tap")
  await vi.waitFor(() => expect(night.moves.asks("choice")).toBe(true))
  night.moves.answer("choice", "1")
  await settled()
  return night
}

beforeEach(() => {
  const kept = new Map<string, string>()
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    removeItem: (key: string) => kept.delete(key),
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})

describe("Moves", () => {
  it("comes back to the same spot, with the same answers", async () => {
    const before = await playToTheEnd()
    const kept = saves.saved()
    expect(kinds(kept)).toEqual(["i", "t", "c"])

    const after = await resume(script())
    expect(after.told).toEqual(before.told)
    expect(after.moves.waitingFor).toBe("tap to continue")
    expect(after.log).toEqual(["-- resumed at move 3"])
    expect(saves.saved()).toEqual(kept)
  })

  it("goes on past a line that has been reworded", async () => {
    await playToTheEnd()
    const kept = saves.saved()!
    const reworded = script("God afton")
    const after = await resume(reworded)
    expect(after.log).toEqual(["-- resumed at move 3"])
    expect(after.told).toContain("tap God afton > ")
    // The new wording is the one that is saved.
    expect(saves.saved()!.moves).not.toBe(kept.moves)
    expect((await resume(reworded)).log).toEqual(["-- resumed at move 3"])
  })

  it("stops at a choice that has changed", async () => {
    await playToTheEnd()
    const after = await resume(script("Hej", "Ja | Kanske | Nej"))
    expect(after.log[0]).toContain("resumed at move 2 of 3")
    expect(after.moves.waitingFor).toBe("choice")
    expect(kinds(saves.saved())).toEqual(["i", "t"])
  })

  it("stops where the story no longer asks for the same", async () => {
    await playToTheEnd()
    const after = await resume(async ({ ask }) => {
      await ask("title", "Kapitel I")
      await ask("evidence", "Vad?")
    })
    expect(after.log[0]).toContain("resumed at move 1 of 3")
    expect(after.moves.waitingFor).toBe("evidence")
  })

  it("lets the player look around until they are done", async () => {
    const night = begin(lookAround)
    expect(night.moves.canLook).toBe(true)
    void night.look("vivi")
    expect(night.moves.canLook).toBe(false)
    expect(night.moves.waitingFor).toBe("tap to continue")
    night.moves.answer("tap")
    await settled()
    expect(night.moves.canLook).toBe(true)
    expect(kinds(saves.saved())).toEqual(["l", "t"])

    const after = await resume(lookAround)
    expect(after.told).toEqual(["tap sees vivi > "])
    expect(after.moves.waitingFor).toBe("free look")
  })

  it("goes past a free look that was not there before", async () => {
    await playToTheEnd()
    const after = await resume(async (tools) => {
      const { ask } = tools
      await ask("title", "Kapitel I")
      await ask("tap", "Hej")
      await ask("done", "Titta")
      await ask("choice", "Ja | Nej")
      await ask("tap", "Slut")
    })
    expect(after.told).toContain("choice Ja | Nej > 1")
    expect(after.moves.waitingFor).toBe("tap to continue")
    expect(kinds(saves.saved())).toEqual(["i", "t", "d", "c"])
    expect(after.log).toEqual(["-- resumed at move 3"])
  })

  it("leaves out a look around that is no longer there", async () => {
    const night = begin(async ({ ask }) => {
      await ask("tap", "Hej")
      await ask("done", "Titta")
      await ask("tap", "Slut")
    })
    night.moves.answer("tap")
    await settled()
    void night.look("agda")
    night.moves.answer("tap")
    await settled()
    night.moves.answer("done")
    await settled()
    expect(kinds(saves.saved())).toEqual(["t", "l", "t", "d"])

    // What she had to show is told instead.
    const after = await resume(async ({ ask }) => {
      await ask("tap", "Hej")
      await ask("tap", "Agda har brännsår.")
      await ask("tap", "Slut")
    })
    expect(after.told).toEqual(["tap Hej > ", "tap Agda har brännsår. > "])
    expect(after.log).toEqual(["-- resumed at move 4"])
    expect(kinds(saves.saved())).toEqual(["t", "t"])
  })

  it("ignores an answer to something that was not asked", () => {
    const night = begin(script())
    night.moves.answer("choice", "1")
    expect(saves.saved()!.moves).toBe("")
  })

  it("keeps a note, and plays past it", async () => {
    const night = begin(script())
    night.moves.did("note", "Fel här")
    night.moves.answer("title")
    await settled()
    const after = await resume(script())
    expect(after.told).toEqual(["title Kapitel I > "])
    expect(kinds(saves.saved())).toEqual(["x", "i"])
  })

  it("begins the chapter again when its moves cannot be read", async () => {
    saves.save({ ...RUN, moves: "?" })
    const night = begin(script(), saves.saved()!)
    expect(night.log[0]).toContain("cannot resume")
    expect(night.moves.asks("title")).toBe(true)
  })

  it("holds every chapter of the night in the log", async () => {
    const night = await playToTheEnd()
    night.moves.begin({ ...RUN, chapter: "ch2" })
    const runs = readRuns(night.moves.tape())
    expect(runs.map((run) => run.chapter)).toEqual(["ch1", "ch2"])
    expect(kinds(runs[0]!)).toEqual(["i", "t", "c"])
    expect(saves.saved()!.chapter).toBe("ch2")
  })
})
