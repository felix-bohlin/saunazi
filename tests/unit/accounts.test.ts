import { describe, expect, it } from "vitest"
import {
  normalizeUsername,
  pinProblem,
  usernameProblem,
} from "../../shared/accounts.ts"

describe("usernames", () => {
  it("accepts plain names", () => {
    for (const name of ["birgitta84", "pertti", "lo_fi_hipster", "Abc"])
      expect(usernameProblem(name)).toBeNull()
  })

  it("normalizes case and spaces", () => {
    expect(normalizeUsername("  Birgitta84 ")).toBe("birgitta84")
  })

  it("checks the length and characters", () => {
    expect(usernameProblem("ab")).toBe("short")
    expect(usernameProblem("a".repeat(17))).toBe("long")
    expect(usernameProblem("björn")).toBe("chars")
    expect(usernameProblem("two words")).toBe("chars")
  })

  it("blocks hate terms, codes and disguises", () => {
    for (const name of [
      "_88_",
      "hitler",
      "xX_Hitler_Xx",
      "h1tl3r",
      "n_a_z_i",
      "sieg_heil",
      "1488bastu",
      "admin",
      "saunazi",
    ])
      expect(usernameProblem(name), name).toBe("blocked")
  })
})

describe("PINs", () => {
  it("accepts 4 to 8 digits", () => {
    expect(pinProblem("0000")).toBeNull()
    expect(pinProblem("12345678")).toBeNull()
  })

  it("rejects everything else", () => {
    expect(pinProblem("123")).toBe("short")
    expect(pinProblem("123456789")).toBe("long")
    expect(pinProblem("12a4")).toBe("digits")
  })
})
