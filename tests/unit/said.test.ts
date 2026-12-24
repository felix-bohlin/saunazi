import { describe, expect, it } from "vitest"
import { CHAPTERS } from "../../src/chapters.ts"
import { recap } from "../../src/recap.ts"
import { Said } from "../../src/said.ts"

describe("Said", () => {
  it("keeps the latest lines, and a repeated line only once", () => {
    const said = new Said()
    for (let index = 0; index < 80; index++)
      for (let twice = 0; twice < 2; twice++)
        said.add({ kind: "line", text: `${index}`, who: "agda" })
    expect(said.lines).toHaveLength(60)
    expect(said.lines.at(-1)?.text).toBe("79")
    expect(said.lines[0]?.text).toBe("20")
  })
})

describe("recap", () => {
  it("has at most three lines for every chapter", () => {
    for (const chapter of CHAPTERS) {
      const lines = recap(chapter, {})
      // Nothing has happened yet in the prologue.
      if (chapter !== "prologue") expect(lines.length).toBeGreaterThan(0)
      expect(lines.length).toBeLessThanOrEqual(3)
    }
  })

  it("never names the killer before the keeper has worked it out", () => {
    for (const chapter of CHAPTERS.slice(0, CHAPTERS.indexOf("dawn")))
      for (const flags of [{}, { exposed: 1, hold: 1, elseMarieIn: 1 }])
        for (const line of recap(chapter, flags))
          expect(line).not.toMatch(/Kallfors (som )?(gick|dödade)/)
  })

  it("follows what the player chose", () => {
    expect(recap("ch3", { hold: 1 })).not.toEqual(recap("ch3", {}))
    expect(recap("ch6", { exposed: 1 })).not.toEqual(recap("ch6", {}))
  })
})
