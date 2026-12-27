import { afterEach, describe, expect, it, vi } from "vitest"
import { FACE, FEELINGS, SHAPES } from "../../src/feelings.ts"
import { setLessMotion } from "../../src/motion.ts"
import { Portrait } from "../../src/portrait.ts"

const FRAME = 1 / 60

/** A portrait on a screen that notes down what is on it at every frame. */
const sit = (still = false) => {
  setLessMotion(still)
  let drawn = { feeling: "", shape: "", x: 0, y: 0 }
  const canvas = {
    getContext: () => ({
      clearRect: () => {},
      drawImage: (...at: number[]) => {
        const column = at[1]! / FACE
        drawn = {
          feeling: FEELINGS[Math.floor(column / SHAPES.length)]!,
          shape: SHAPES[column % SHAPES.length]!,
          x: at[5]!,
          y: at[6]!,
        }
      },
    }),
  }
  const portrait = new Portrait(canvas as unknown as HTMLCanvasElement)
  portrait.attach({} as CanvasImageSource)
  const run = (seconds: number, each?: (frame: number) => void) =>
    Array.from({ length: Math.round(seconds / FRAME) }, (_, frame) => {
      each?.(frame)
      portrait.update(FRAME)
      return drawn
    })
  return { portrait, run }
}

/** How many frames each thing is seen for, one after the other. */
const runsOf = (seen: string[]) => {
  const runs: { frames: number; what: string }[] = []
  for (const what of seen)
    if (runs.at(-1)?.what === what) runs.at(-1)!.frames++
    else runs.push({ frames: 1, what })
  return runs
}

describe("the face beside a line", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("never moves its mouth so fast that it flickers", () => {
    const { portrait, run } = sit()
    portrait.show("agda", "smug")
    const line = "Tre skopor, inte fler, lilla vän. Ja, så är det ju."
    const seen = [
      ...run(1.5, (frame) => portrait.say(line.slice(frame % 45))),
      ...run(0.2, () => portrait.breathe(true)),
      ...run(1, () => portrait.say("ja ha")),
    ].map(({ shape }) => shape)
    portrait.quiet()
    seen.push(...run(1).map(({ shape }) => shape))
    const runs = runsOf(seen)
    expect(runs.length).toBeGreaterThan(10)
    for (const { frames } of runs) expect(frames * FRAME).toBeGreaterThan(0.12)
    // The grin is back in the silence and at the end, but not between words.
    expect(runs.filter(({ what }) => what === "rest")).toHaveLength(2)
    expect(runs.at(-1)?.what).toBe("rest")
  })

  it("does not blink just as it has stopped talking", () => {
    for (let time = 0; time < 50; time++) {
      const { portrait, run } = sit()
      portrait.show("vivi", "warm")
      run(0.5, () => portrait.say("ja"))
      portrait.quiet()
      expect(run(2).some(({ shape }) => shape === "blink")).toBe(false)
      expect(run(4).some(({ shape }) => shape === "blink")).toBe(true)
    }
  })

  it("moves by whole pixels, and then stays where it is", () => {
    for (const feeling of FEELINGS) {
      const { portrait, run } = sit()
      portrait.show("kullberg", feeling)
      const seen = run(1)
      for (const { x, y } of seen) {
        expect([-1, 0]).toContain(x)
        expect([0, 1]).toContain(y)
      }
      for (const { x, y } of seen.slice(20)) expect([x, y]).toEqual([0, 0])
    }
  })

  it("keeps still for those who want it to", () => {
    const { portrait, run } = sit(true)
    portrait.show("kullberg", "scared")
    portrait.shivers = true
    const seen = run(8, () => portrait.say("aaa"))
    expect(new Set(seen.map((each) => JSON.stringify(each))).size).toBe(1)
    expect(seen[0]).toEqual({ feeling: "scared", shape: "rest", x: 0, y: 0 })
  })
})
