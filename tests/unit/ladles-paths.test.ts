import { describe, expect, it } from "vitest"
import { ending, standing, voices } from "../../src/prototype/ladles/paths.ts"

describe("paths through the night", () => {
  it("has everyone standing when every secret is kept", () => {
    expect(voices({})).toBe(4)
    expect(ending({})).toBe("all")
  })

  it("loses Agda while Kari is locked in", () => {
    expect(standing({ kariIn: 1 }).agda).toBe(false)
    expect(ending({ kariIn: 1 })).toBe("three")
  })

  it("wins Agda back when Kari is let out", () => {
    expect(ending({ kariFree: 1, kariIn: 1 })).toBe("all")
  })

  it("survives a doubted keeper only with Agda", () => {
    expect(ending({ doubt: 2 })).toBe("all")
    expect(ending({ doubt: 2, kariIn: 1 })).toBe("accident")
  })

  it("lets Kallfors walk when Agda is exposed", () => {
    expect(ending({ exposed: 1 })).toBe("swallow")
    expect(ending({ exposed: 1, kariFree: 1, kariIn: 1 })).toBe("swallow")
  })
})
