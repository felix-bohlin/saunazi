import { describe, expect, test } from "vitest"
import { paginate } from "../../src/pages.ts"

const within = (length: number) => (text: string) => text.length <= length

describe("splitting a line into pages", () => {
  test("a line that fits stays whole", () => {
    expect(paginate("Tre skopor, inte fler.", within(40))).toEqual([
      "Tre skopor, inte fler.",
    ])
    expect(paginate("", within(40))).toEqual([""])
  })

  test("the page turns after a sentence when it can", () => {
    expect(
      paginate("Jag sa ”nej!” Sedan gick jag hem och sov.", within(24)),
    ).toEqual(["Jag sa ”nej!”", "Sedan gick", "jag hem och sov."])
  })

  test("a short sentence does not get a nearly empty page", () => {
    const [first] = paginate(
      "Ja. Det var kallt och mörkt och ingen sa något alls på hela kvällen",
      within(40),
    )
    expect(first).toBe("Ja. Det var kallt och mörkt och ingen sa")
  })

  test("the page turns at a pause when no sentence ends in time", () => {
    expect(
      paginate(
        "När lampan slocknade satt han på bänken, och sedan hörde jag en dörr.",
        within(50),
      ),
    ).toEqual([
      "När lampan slocknade satt han på bänken,",
      "och sedan hörde jag en dörr.",
    ])
  })

  test("the last page gets more than a word or two", () => {
    const text = "ett två tre fyra fem sex sju åtta nio tio elva tolv"
    expect(paginate(text, within(text.length - 1))).toEqual([
      "ett två tre fyra fem sex sju åtta",
      "nio tio elva tolv",
    ])
  })

  test("nothing is lost, even when a word is too long to fit", () => {
    const text = "Huvudströmbrytaren sitter i vedboden, och där är ni ju ändå."
    expect(paginate(text, within(10)).join(" ")).toBe(text)
  })
})
