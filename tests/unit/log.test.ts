import { describe, expect, it } from "vitest"
import { formatLog, parseLog, replayLog } from "../../src/game/log.ts"
import { Session } from "../../src/game/session.ts"
import { GOOD_BOT } from "../../src/sim/bot.ts"

const play = (seconds: number) => {
  const session = new Session(7, 42)
  session.autopilot = GOOD_BOT
  for (let frame = 0; frame < seconds * 60; frame++) session.advance(1 / 60)
  return session
}

const text = (session: Session) => formatLog(session, "abc123", "test device")

describe("log", () => {
  it("rebuilds the exact state of an unfinished night", () => {
    const session = play(75)
    session.note("pause")
    const log = parseLog(text(session))
    const result = replayLog(log)
    expect(log.commands.length).toBeGreaterThan(5)
    expect(log.notes).toEqual([[session.state.tick, "pause"]])
    expect(result.driftedAt).toBeNull()
    expect(result.state).toEqual(session.state)
  })

  it("rebuilds a finished night", () => {
    const session = play(400)
    expect(session.state.ended).not.toBeNull()
    const result = replayLog(parseLog(text(session)))
    expect(result.driftedAt).toBeNull()
    expect(result.state).toEqual(session.state)
  })

  it("reads a log pasted with fences, chatter and wrapped lines", () => {
    const session = play(20)
    const wrapped = text(session).replace(/(.{80})/g, "$1\r\n")
    const log = parseLog(`It broke!\n\`\`\`\n${wrapped}\`\`\`\nHelp`)
    expect(replayLog(log).state).toEqual(session.state)
  })

  it("reports when the replay no longer matches", () => {
    const log = parseLog(text(play(30)))
    log.checks[1]![2] += 1
    expect(replayLog(log).driftedAt).toBe(200)
  })

  it("reports a crash caused by the last command", () => {
    const log = parseLog(text(play(5)))
    log.commands.push([log.tick, null as never])
    const result = replayLog(log)
    expect(result.error).toBeInstanceOf(Error)
    expect(result.state.tick).toBe(log.tick)
  })

  it("rejects text without a log", () => {
    expect(() => parseLog("hello")).toThrow("No log found")
  })
})
