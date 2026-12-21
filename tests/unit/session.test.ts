import { describe, expect, it } from "vitest"
import { Session } from "../../src/game/session.ts"
import { nightById } from "../../shared/nights.ts"
import { runReplay } from "../../src/sim/night.ts"

describe("session", () => {
  it("runs the sim at ten ticks a second whatever the frame rate", () => {
    const fast = new Session(1, 5)
    for (let frame = 0; frame < 120; frame++) fast.advance(1 / 120)
    const slow = new Session(1, 5)
    for (let frame = 0; frame < 30; frame++) slow.advance(1 / 30)
    expect(fast.state.tick).toBe(10)
    expect(slow.state.tick).toBe(10)
  })

  it("records commands so a replay gives the same score", () => {
    const session = new Session(2, 9)
    session.queue({ type: "stove" })
    for (let frame = 0; frame < 600; frame++) {
      if (frame % 90 === 0) session.queue({ type: "bucket" })
      if (frame === 300) session.queue({ type: "woodpile" })
      session.advance(1 / 60)
    }
    const replay = session.replay()
    const def = nightById(replay.night)
    if (!def) throw new Error("missing night")
    const again = runReplay(
      def,
      replay.seed,
      replay.commands,
      session.state.tick,
    )
    expect(again.score).toBe(session.state.score)
    expect(again.tick).toBe(session.state.tick)
  })

  it("does not advance while paused", () => {
    const session = new Session(1, 1)
    session.paused = true
    session.advance(1)
    expect(session.state.tick).toBe(0)
  })
})
