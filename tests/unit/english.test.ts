import { readdirSync, readFileSync } from "node:fs"
import { PLACES } from "../../src/places.ts"
import ts from "typescript"
import { describe, expect, it } from "vitest"
import { ENGLISH } from "../../src/english/index.ts"
import { firstLanguage, place } from "../../src/language.ts"

/** Where nearly every text is something the player reads. */
const STORY = new Set([
  "apron",
  "chapters",
  "dawn",
  "hours",
  "late",
  "notebook",
  "paths",
  "prologue",
  "recap",
  "shots",
  "thursday",
  "unheard",
])

/** What shows its text to the player, in the other files. */
const SHOWS = new Set([
  "choose",
  "fill",
  "freeLook",
  "guessed",
  "narrate",
  "open",
  "say",
  "setTask",
  "t",
  "thought",
  "tip",
  "title",
  "toast",
  "wonder",
])
const TEXTS = new Set([
  "COUNTED",
  "DECLINED",
  "DISPROVE",
  "EYES",
  "HELP",
  "HELPS",
  "LADLES",
  "LEANS",
  "LIAR",
  "LISTENS",
  "MINE_TOO",
  "MORE",
  "MISSED",
  "MISSES",
  "NEARLY",
  "PEOPLE",
  "REBUFFS",
  "RECALL",
  "REGULARS",
  "REMARKS",
  "ROWS",
  "SIDES",
  "SLIPS",
  "SQUAWKS",
  "TAUGHT",
  "UNFIT",
  "WHOSE",
  "WRONG",
  "YOURS",
])

/** Put together as the game runs. */
const MADE = [
  "[krasch]",
  ...["Agda", "Kallfors", "Kullberg", "Pertti", "Vivi"].map(
    (name) => `Fråga ${name}`,
  ),
  ...Object.values(PLACES).map(({ name }) => name),
]

const isProse = (text: string) =>
  /\p{L}/u.test(text) &&
  !text.startsWith("<") &&
  (/\s|[.!?]$|^\p{Lu}/u.test(text) || /[^\p{ASCII}]/u.test(text))

const textsIn = (file: string) => {
  const found: string[] = []
  const visit = (node: ts.Node, shown: boolean, direct: boolean) => {
    if (ts.isImportDeclaration(node)) return
    if (ts.isStringLiteralLike(node)) {
      if (direct || (shown && isProse(node.text))) found.push(node.text)
      return
    }
    const called = ts.isCallExpression(node) ? node.expression : undefined
    const name = called
      ? ts.isPropertyAccessExpression(called)
        ? called.name.text
        : called.getText()
      : ts.isVariableDeclaration(node)
        ? node.name.getText()
        : ""
    const shows = shown || (called ? SHOWS : TEXTS).has(name)
    ts.forEachChild(node, (child) =>
      visit(child, shows, name === "t" && ts.isStringLiteralLike(child)),
    )
  }
  visit(
    ts.createSourceFile(
      file,
      readFileSync(`src/${file}`, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    ),
    STORY.has(file.replace(".ts", "")),
    false,
  )
  return found
}

const texts = new Set([
  ...MADE,
  ...readdirSync("src")
    .filter((file) => file.endsWith(".ts"))
    .flatMap(textsIn),
])

const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).toSorted()

describe("the English", () => {
  it("has everything the player reads", () => {
    expect([...texts].filter((text) => !(text in ENGLISH))).toEqual([])
  })

  it("has nothing that is no longer in the story", () => {
    expect(Object.keys(ENGLISH).filter((text) => !texts.has(text))).toEqual([])
  })

  it("puts in the same names and numbers", () => {
    for (const [swedish, english] of Object.entries(ENGLISH))
      expect(holes(english), swedish).toEqual(holes(swedish))
  })
})

describe("firstLanguage", () => {
  it("follows the browser", () => {
    expect(firstLanguage(false, ["sv-SE", "en"])).toBe("sv")
    expect(firstLanguage(false, ["en-GB", "sv"])).toBe("en")
    expect(firstLanguage(false, ["fi"])).toBe("en")
  })

  it("keeps a night in Swedish that began before there was a choice", () => {
    expect(firstLanguage(true, ["en-US"])).toBe("sv")
  })
})

describe("place", () => {
  it("fills what it knows and leaves the rest", () => {
    expect(place("{a} av {b}, {name}", { a: 1, b: 2 })).toBe("1 av 2, {name}")
  })
})
