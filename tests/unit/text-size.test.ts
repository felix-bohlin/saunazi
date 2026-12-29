import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

const css = readFileSync("src/ladles.css", "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
)

/** The menu and what is opened from it look the same at every size. */
const OUTSIDE =
  /^(:root|\.ladles-drawer|\.ladles-report|\.menu-|\.levels|\.ladles \.(menu-card|levels))/

/** Shouts that fill the screen, so they are as large as it has room for. */
const FILLS = /^\.(caption\[data-kind="name"\]|ladles-cutin)/

test("the text of the night follows the size that is picked", () => {
  const fixed = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , rules = ""]) =>
      /(^|[\s;])font(-size)?:[^;]*\d(px|v\w+)/.test(rules),
    )
    .map(([, selector = ""]) => selector.trim())
    .filter((selector) => !OUTSIDE.test(selector) && !FILLS.test(selector))
  expect(fixed).toEqual([])
})
