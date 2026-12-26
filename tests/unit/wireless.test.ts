import { expect, test } from "vitest"
import { PIPS, SIGNAL } from "../../src/audio/wireless.ts"

test("the station's signal is in the key of the night", () => {
  // D minor: D, E, F, G, A, B flat and C.
  const key = [2, 4, 5, 7, 9, 10, 0]
  const notes = SIGNAL.filter((midi) => midi > 0)
  expect(notes.length).toBeGreaterThan(2)
  for (const midi of notes) expect(key).toContain(midi % 12)
})

test("the hour is given in short pips and a long one, which is the hour", () => {
  const lengths = PIPS.map(([, seconds]) => seconds)
  const long = lengths.at(-1) ?? 0
  for (const short of lengths.slice(0, -1))
    expect(long).toBeGreaterThan(short * 3)
  // Each is over before the next begins.
  for (const [index, [at, seconds]] of PIPS.entries())
    expect(at + seconds).toBeLessThan(PIPS[index + 1]?.[0] ?? Infinity)
})
