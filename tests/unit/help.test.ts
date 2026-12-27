import { expect, it } from "vitest"
import { nextStep } from "../../src/help.ts"

it("comes one step closer each time, and stops at the answer", () => {
  expect(nextStep()).toBe("hint")
  expect(nextStep("hint")).toBe("few")
  expect(nextStep("few")).toBe("answer")
  expect(nextStep("answer")).toBe("answer")
})
