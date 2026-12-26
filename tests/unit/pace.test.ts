import { describe, expect, it } from "vitest"
import { restFor, typingAt } from "../../src/pace.ts"
import { Seen } from "../../src/seen.ts"

describe("typingAt", () => {
  it("writes as it always has when nothing was chosen", () => {
    expect(typingAt("normal", false)).toEqual({
      atOnce: false,
      tick: 28,
      voiced: 3,
    })
    expect(typingAt("normal", true).tick).toBe(70)
  })

  it("keeps a slow line slower than the others at every speed", () => {
    for (const speed of ["calm", "normal", "fast"] as const)
      expect(typingAt(speed, true).tick).toBeGreaterThan(
        typingAt(speed, false).tick,
      )
  })

  it("moves the mouth about as often, however fast the letters come", () => {
    for (const speed of ["calm", "normal", "fast"] as const) {
      const { tick, voiced } = typingAt(speed, false)
      expect(tick * voiced).toBeGreaterThan(70)
      expect(tick * voiced).toBeLessThan(100)
    }
  })
})

describe("restFor", () => {
  it("gives a long line and a calm reader more time", () => {
    expect(restFor("normal", "Tre skopor, inte fler.")).toBeGreaterThan(
      restFor("normal", "Tre."),
    )
    expect(restFor("calm", "Tre.")).toBeGreaterThan(restFor("normal", "Tre."))
    expect(restFor("fast", "Tre.")).toBeLessThan(restFor("normal", "Tre."))
  })
})

describe("Seen", () => {
  it("knows what it has met, and nothing else", () => {
    const seen = new Seen()
    expect(seen.meet("agda: Tre skopor.")).toBe(false)
    expect(seen.meet("agda: Tre skopor.")).toBe(true)
    expect(seen.meet("tommy: Tre skopor.")).toBe(false)
  })
})
