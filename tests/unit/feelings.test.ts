import { readdirSync, readFileSync } from "node:fs"
import ts from "typescript"
import { describe, expect, it } from "vitest"
import { drawFace } from "../../scripts/art/faces.ts"
import { ENGLISH } from "../../src/english/index.ts"
import {
  FACED,
  type Feeling,
  FEELINGS,
  moodsOf,
  mouthAfter,
  type Shape,
  partsOf,
} from "../../src/feelings.ts"

const textsOf = (node: ts.Expression): string[] =>
  ts.isStringLiteralLike(node)
    ? [node.text]
    : ts.isConditionalExpression(node)
      ? [...textsOf(node.whenTrue), ...textsOf(node.whenFalse)]
      : []

const seen = (who: string, feeling: Feeling, shape: "open" | "rest") =>
  Buffer.from(drawFace(who, feeling, shape).data).toString("base64")

/** Every line that is said with more than one face, and how many it has. */
const turning = () => {
  const found: { faces: number; text: string }[] = []
  const add = (text?: ts.Expression, faces?: ts.Expression) => {
    if (!text || !faces || !ts.isArrayLiteralExpression(faces)) return
    for (const each of textsOf(text))
      found.push({ faces: faces.elements.length, text: each })
  }
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === "say"
    )
      add(node.arguments[1], node.arguments[2])
    if (ts.isObjectLiteralExpression(node)) {
      const value = (name: string) =>
        node.properties
          .filter(ts.isPropertyAssignment)
          .find((property) => property.name.getText() === name)?.initializer
      add(value("text"), value("feeling"))
    }
    ts.forEachChild(node, visit)
  }
  for (const file of readdirSync("src").filter((name) => name.endsWith(".ts")))
    visit(
      ts.createSourceFile(
        file,
        readFileSync(`src/${file}`, "utf8"),
        ts.ScriptTarget.Latest,
        true,
      ),
    )
  return found
}

describe("a face beside a line", () => {
  it("changes with every sentence", () => {
    const mood = moodsOf("Oj! Den kändes. Kasta på.", ["surprised", "warm"])
    expect(mood(0)).toBe("surprised")
    expect(mood(3)).toBe("surprised")
    expect(mood(4)).toBe("warm")
    // The last one stays.
    expect(mood(20)).toBe("warm")
  })

  it("changes at the silences instead, if there are any", () => {
    const line = "Tre skopor. Inte fler,‖ lilla vän."
    expect(partsOf(line)).toEqual([0, 22])
    const mood = moodsOf(line, ["calm", "surprised"])
    expect(mood(21)).toBe("calm")
    expect(mood(22)).toBe("surprised")
  })

  it("has no more faces than there are places for, in either language", () => {
    const lines = turning()
    expect(lines.length).toBeGreaterThan(100)
    const crowded = lines.flatMap(({ faces, text }) =>
      [text, ENGLISH[text] ?? text].filter(
        (each) => partsOf(each).length < faces,
      ),
    )
    expect(crowded).toEqual([])
  })

  it("opens its mouth for a vowel, and closes it before the next", () => {
    const parts = ["Tre sk", "opor, ", "inte f", "ler. Å", "t mig"]
    let shape: Shape = "rest"
    const shapes = parts.map((part) => (shape = mouthAfter(shape, part)))
    expect(shapes).toEqual(["half", "open", "half", "open", "half"])
  })

  it("keeps its head still while it talks", () => {
    for (const who of FACED)
      for (const feeling of FEELINGS) {
        const [rest, half, open] = (["rest", "half", "open"] as const).map(
          (shape) => drawFace(who, feeling, shape),
        )
        // Only what is below the nose moves.
        const { height, width } = rest!
        const above = (face: typeof rest) =>
          Buffer.from(face!.data.subarray(0, width * (height - 7) * 4))
        expect(above(half).equals(above(rest)), `${who} ${feeling}`).toBe(true)
        expect(above(open).equals(above(rest)), `${who} ${feeling}`).toBe(true)
      }
  })

  it("looks different for everything someone can feel", () => {
    for (const who of FACED) {
      const faces = FEELINGS.map((feeling) => seen(who, feeling, "rest"))
      expect(new Set(faces).size, who).toBe(FEELINGS.length)
      for (const [index, feeling] of FEELINGS.entries())
        expect(seen(who, feeling, "open"), `${who} ${feeling}`).not.toBe(
          faces[index],
        )
    }
  })
})
