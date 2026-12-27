import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Feeling } from "../../src/feelings.ts"
import { LineBox, type Paper } from "../../src/line-box.ts"
import { setTextSpeed } from "../../src/pace.ts"

vi.mock("../../src/sound.ts", () => ({ sfx: () => {} }))

const quiet = () => {}

/** A box as wide as a number of letters, that notes down what is on it. */
const open = (letters = 40) => {
  const on = { feeling: "", page: "", typed: "", typing: false, untyped: "" }
  const state = { hurried: false, letters, read: false, talks: false }
  const faces: Feeling[] = []
  const paper: Paper = {
    feel: (feeling) => {
      on.feeling = feeling
      if (faces.at(-1) !== feeling) faces.push(feeling)
    },
    measure: () => (text) => text.length <= state.letters,
    size: () => (state.letters ? `${state.letters}` : ""),
    turned: (page, pages) => {
      on.page = `${page + 1}/${pages}`
    },
    typing: (typing) => {
      on.typing = typing
    },
    write: (typed, untyped) => {
      on.typed = typed
      on.untyped = untyped
    },
  }
  const face = {
    breathe: quiet,
    quiet,
    say: quiet,
    show: quiet,
    turn: quiet,
  }
  const box = new LineBox(paper, face, {
    hurried: () => state.hurried,
    isRead: () => state.read,
    onNew: quiet,
    talks: (talks) => {
      state.talks = talks
    },
  })
  return { box, faces, on, state }
}

const LINE =
  "Tre skopor, inte fler, lilla vän. Isen är tunn i natt. Gå inte ut på däcket. Gunde är vaken."

describe("a line in its box", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    setTextSpeed("normal")
  })

  it("types all of a page, which is there from the start", () => {
    const { box, on, state } = open()
    box.tell("agda", LINE, "warm", true)
    expect(on.typed + on.untyped).toBe("Tre skopor, inte fler, lilla vän.")
    expect(state.talks).toBe(true)
    vi.advanceTimersByTime(300)
    expect(on.typed).not.toBe("")
    expect(on.typed + on.untyped).toBe("Tre skopor, inte fler, lilla vän.")
    vi.advanceTimersByTime(5000)
    expect(on).toMatchObject({ page: "1/3", typing: false, untyped: "" })
    expect(state.talks).toBe(false)
  })

  it("turns to every page, and says when there are no more", () => {
    const { box } = open()
    box.tell("agda", LINE, "warm", true)
    const pages = [box.page]
    while (box.turn()) pages.push(box.page)
    expect(pages.join(" ")).toBe(LINE)
    expect(box.leaf()).toBe(true)
    expect(box.isFirst).toBe(true)
  })

  it("stays at the same words when the phone is turned", () => {
    const { box, on, state } = open()
    box.tell("agda", LINE, "warm", true)
    box.turn()
    expect(box.page).toMatch(/^Isen är tunn/)
    state.letters = 24
    box.refit()
    expect(box.page).toContain("Isen är tunn")
    state.letters = 200
    box.refit()
    expect(box.page).toBe(LINE)
    expect(on).toMatchObject({ page: "1/1", typing: false })
  })

  it("stays at the end of a line that has been read", () => {
    const { box, state } = open()
    box.tell("agda", LINE, "warm", true)
    box.finish()
    state.read = true
    state.letters = 24
    box.refit()
    expect(LINE.endsWith(box.page)).toBe(true)
    expect(box.turn()).toBe(false)
  })

  it("goes on typing if the box changes but the pages do not", () => {
    const { box, on, state } = open()
    box.tell("agda", "Isen är tunn i natt.", "warm", true)
    vi.advanceTimersByTime(100)
    state.letters = 60
    box.refit()
    expect(box.isTyping).toBe(true)
    vi.advanceTimersByTime(3000)
    expect(on.typed).toBe("Isen är tunn i natt.")
  })

  it("has the face of each part, and at once if the text is instant", () => {
    const slow = open()
    slow.box.tell("vivi", "Jaså.‖ Nej!", ["happy", "angry"], true)
    expect(slow.on.feeling).toBe("happy")
    vi.advanceTimersByTime(5000)
    expect(slow.faces).toEqual(["happy", "angry"])
    setTextSpeed("instant")
    const { box, on } = open()
    box.tell("vivi", "Jaså. Nej!", ["happy", "angry"], true)
    expect(on.feeling).toBe("angry")
  })

  it("waits out a silence between two parts", () => {
    const { box, on } = open()
    box.tell("elseMarie", "Ja.‖ Nej.", "calm", true)
    vi.advanceTimersByTime(400)
    expect(on.typed).toBe("Ja.")
    vi.advanceTimersByTime(1000)
    expect(on.typed).toBe("Ja. Nej.")
  })

  it("does not type for whoever skips ahead", () => {
    const { box, on, state } = open()
    state.hurried = true
    box.tell("agda", LINE, "warm", true)
    expect(on).toMatchObject({ typing: false, untyped: "" })
    expect(state.talks).toBe(false)
  })
})
