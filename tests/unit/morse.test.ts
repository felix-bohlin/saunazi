import { describe, expect, it } from "vitest"
import type { Level } from "../../src/level.ts"
import { Morse } from "../../src/morse.ts"

/** Throws the whole rhythm, and says what came of it. */
const send = (morse: Morse, code: string, level: Level) => {
  for (const sign of code) morse.add(sign)
  expect(morse.full).toBe(true)
  return morse.heard(morse.made, level)
}

describe("Morse", () => {
  it("is over once the rhythm is right", () => {
    const morse = new Morse("-.-", 3)
    morse.add("-")
    expect(morse.full).toBe(false)
    expect(send(morse, ".-", 3)).toBe(true)
  })

  it("starts over when it is wrong", () => {
    const morse = new Morse("-.-", 3)
    expect(send(morse, "...", 3)).toBe(false)
    expect(morse).toMatchObject({ lit: false, made: "", step: undefined })
    send(morse, "...", 3)
    expect(morse).toMatchObject({ lit: true, step: undefined })
  })

  it("shows what to throw next in the end", () => {
    const morse = new Morse("-.", 3)
    morse.think()
    morse.think()
    expect(morse).toMatchObject({ next: undefined, step: "few" })
    morse.think()
    expect(morse.next).toBe("-")
    morse.add("-")
    expect(morse.next).toBe(".")
    morse.add(".")
    expect(morse.next).toBeUndefined()
  })

  it("helps those who are wrong, but never tells", () => {
    const morse = new Morse("-.", 2)
    expect(morse.step).toBeUndefined()
    const steps = Array.from({ length: 3 }, () => {
      send(morse, "..", 2)
      return morse.step
    })
    expect(steps).toEqual(["hint", "few", "few"])
    expect(new Morse("-.", 1).step).toBe("hint")
  })
})
