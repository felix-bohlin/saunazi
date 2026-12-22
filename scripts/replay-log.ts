import { readFileSync } from "node:fs"
import { parseArgs } from "node:util"
import { parseLog, replayLog } from "../src/game/log.ts"
import type { NightState } from "../src/sim/types.ts"

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { at: { type: "string" } },
})
const log = parseLog(readFileSync(positionals[0] ?? 0, "utf8"))
const at = values.at === undefined ? null : Math.round(Number(values.at) * 10)
if (Number.isNaN(at)) throw new Error("--at takes a time in seconds")

const print = (tick: number, text: string) =>
  console.log(`${(tick / 10).toFixed(1).padStart(6)}s  ${text}`)

const describe = ({ type, ...details }: { type: string }) =>
  [
    type,
    ...Object.entries(details).map(([key, value]) => `${key}=${value}`),
  ].join(" ")

const summary = (s: NightState) =>
  [
    `score=${s.score.toFixed(1)}`,
    `vibe=${s.vibe.toFixed(1)}`,
    `air=${s.sauna.air.toFixed(0)}`,
    `host=${s.host.state}@${s.host.x.toFixed(0)}`,
    `guests=${s.guests.length}`,
    `nazis=${s.nazis.length}`,
  ].join(" ")

console.log(
  `night ${log.night}, seed ${log.seed}, build ${log.build}, speed ${log.speed}${log.auto ? ", autopilot" : ""}\n${log.device}\n`,
)

const notes = [...log.notes]
const printNotes = (tick: number) => {
  while (notes[0] && notes[0][0] <= tick) {
    const [when, text] = notes.shift()!
    print(when, `# ${text}`)
  }
}

const result = replayLog(log, {
  after: (s) => {
    for (const event of s.events)
      if (event.type !== "score") print(s.tick, `  ${describe(event)}`)
    if (s.tick % 100 === 0) print(s.tick, `= ${summary(s)}`)
  },
  before: (s, commands) => {
    printNotes(s.tick)
    if (s.tick === at) console.log(JSON.stringify(s, null, 2))
    for (const command of commands)
      print(
        s.tick,
        `> ${describe(command)} (host ${s.host.state}, task ${s.host.task?.type ?? "none"})`,
      )
  },
})
printNotes(Infinity)

const { driftedAt, error, state } = result
if (at !== null && at >= state.tick) console.log(JSON.stringify(state, null, 2))
print(state.tick, `= ${summary(state)} ended=${state.ended}`)
if (error) console.log("\nThe simulation crashed here:", error)
if (driftedAt !== null)
  console.log(
    `\nThe replay stopped matching the log by ${driftedAt / 10}s. The rules have probably changed since build ${log.build}; check that commit out to replay it.`,
  )
else if (!error) console.log("\nThe replay matches the log.")
if (error || driftedAt !== null) process.exitCode = 1
