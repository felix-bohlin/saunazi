import { describe, expect, it } from "vitest"
import { beatsOf, delivery, plain } from "../../src/delivery.ts"
import { ENGLISH } from "../../src/english/index.ts"

const timed = (text: string) => plain(text) !== text

describe("a line that is timed by hand", () => {
  it("is shown without its marks", () => {
    const line = delivery("~Ja,‖ det var‖‖ jag.")
    expect(line.text).toBe("Ja, det var jag.")
    expect(line.slow).toBe(true)
    expect([...line.beats]).toEqual([
      [3, 1],
      [11, 2],
    ])
    expect(plain("~Ja,‖ det var‖‖ jag.")).toBe(line.text)
  })

  it("keeps its silences where they are when it turns pages", () => {
    const line = delivery("Det var inga hot.‖ Det var ju…‖ det här.")
    const [first, second] = beatsOf(line, [
      "Det var inga hot.",
      "Det var ju… det här.",
    ])
    // Turning the page is silence enough.
    expect(first?.size).toBe(0)
    expect([...second!]).toEqual([[11, 1]])
  })

  it("is timed in English too, if it is in Swedish", () => {
    const forgotten = Object.entries(ENGLISH).filter(
      ([swedish, english]) => timed(swedish) !== timed(english),
    )
    expect(forgotten).toEqual([])
  })
})
