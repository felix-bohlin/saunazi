import { readdirSync, readFileSync } from "node:fs"
import { expect, it } from "vitest"

const COMPONENTS = "node_modules/opui-css/css/components"

it("fetches the styles of every part of opui that the game uses", () => {
  const ui = readFileSync("src/ui.css", "utf8")
  const parts = readdirSync(COMPONENTS).map((file) => file.slice(0, -4))
  const game = readdirSync("src")
    .filter((file) => file.endsWith(".ts"))
    .map((file) => readFileSync(`src/${file}`, "utf8"))
    .join("\n")
  const used = parts.filter((part) =>
    new RegExp(`\\bui-${part}(?![-\\w])`).test(game),
  )
  expect(used).toContain("button")
  expect(used.filter((part) => !ui.includes(`/${part}.css"`))).toEqual([])
})
