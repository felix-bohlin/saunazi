import { describe, expect, it } from "vitest"
import type { EntryId } from "../../src/notebook.ts"
import { moments } from "../../src/timeline.ts"

const HEARD: EntryId[] = ["bun", "d2131", "d2132", "d2142"]

describe("moments", () => {
  it("only tells of what was heard, in order", () => {
    expect(moments(HEARD, 1).map(({ id }) => id)).toEqual([
      "d2131",
      "d2132",
      "d2142",
    ])
  })

  it("ends with the keeper once all of it is known", () => {
    expect(moments(HEARD, 3).at(-1)?.who).toBe("keeper")
  })
})
