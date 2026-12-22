import { describe, expect, it } from "vitest"
import { formatLog, parseLog } from "../../src/game/log.ts"
import { Session } from "../../src/game/session.ts"
import { nightById } from "../../shared/nights.ts"
import { runReplay } from "../../src/sim/night.ts"

const saved = (session: Session) => parseLog(formatLog(session, "", ""))

const run = (session: Session, seconds: number) => {
  for (let tick = 0; tick < seconds * 10; tick++) {
    if (tick % 70 === 0) session.queue({ type: "stove" })
    if (tick % 110 === 0) session.queue({ type: "bucket" })
    session.advance(0.1)
  }
}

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

  it("continues a saved night exactly, more than once", () => {
    const straight = new Session(4, 3)
    let resumed = new Session(4, 3)
    for (const seconds of [30, 25.5, 20]) {
      run(straight, seconds)
      run(resumed, seconds)
      const restored = Session.restore(saved(resumed))
      if (!restored) throw new Error("not restored")
      resumed = restored
    }
    run(straight, 10)
    run(resumed, 10)
    expect(resumed.state).toEqual(straight.state)
    expect(resumed.commands).toEqual(straight.commands)
    expect(resumed.checks).toEqual(straight.checks)
  })

  it("does not continue a finished, drifted or autopilot night", () => {
    const session = new Session(1, 1)
    run(session, 20)
    const log = saved(session)
    expect(Session.restore(log)).not.toBeNull()
    expect(Session.restore({ ...log, auto: true })).toBeNull()
    expect(Session.restore({ ...log, seed: 2 })).toBeNull()
    run(session, 600)
    expect(session.state.ended).not.toBeNull()
    expect(Session.restore(saved(session))).toBeNull()
  })
})
