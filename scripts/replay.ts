import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { parseArgs } from "node:util"
import { chromium } from "@playwright/test"
import { SAVE } from "../src/saves.ts"
import { updated } from "../src/renamed.ts"
import { readRuns } from "../src/tape.ts"

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    all: { type: "boolean" },
    chapter: { type: "string" },
    find: { type: "string" },
    list: { type: "boolean" },
    out: { default: "replays", type: "string" },
    port: { default: "5199", type: "string" },
    step: { type: "string" },
    url: { type: "string" },
  },
})

const file = positionals[0]
if (!file) {
  console.error(
    'Usage: pnpm replay log.txt [--chapter ch2] [--list | --all | --step 14 | --find "text"] [--out replays]',
  )
  process.exit(1)
}

const log = readFileSync(file, "utf8")
const runs = readRuns(log).map(updated)
const run = values.chapter
  ? runs.findLast((each) => each.chapter === values.chapter)
  : runs.at(-1)
if (!run) {
  console.error(
    `No such chapter. The log has ${runs.map((each) => each.chapter).join(", ")}.`,
  )
  process.exit(1)
}

const header =
  /^build (?<build>\S+), (?<w>\d+)x(?<h>\d+)@(?<dpr>[\d.]+)\r?\n(?<agent>.*)/m.exec(
    log,
  )?.groups
const here = execFileSync("git", ["describe", "--always", "--dirty"], {
  encoding: "utf8",
}).trim()
if (header && header["build"] !== here)
  console.log(`The log is from ${header["build"]}, this is ${here}.`)

const start = async () => {
  if (values.url) return { stop: () => {}, url: values.url }
  execFileSync("pnpm", ["build:sprites"], { stdio: "ignore" })
  const server = spawn(
    "node_modules/.bin/vite",
    ["dev", "--port", values.port, "--strictPort"],
    { stdio: "ignore" },
  )
  const url = `http://localhost:${values.port}`
  for (let tries = 0; tries < 100; tries++) {
    if (server.exitCode !== null) break
    const up = await fetch(url).then(
      (response) => response.ok,
      () => false,
    )
    if (up) return { stop: () => server.kill(), url }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  server.kill()
  throw new Error(`The game did not start on port ${values.port}`)
}

type Step = { index: number; kind: string; prompt: string; value: string }

const { stop, url } = await start()
const browser = await chromium.launch()
let failed = false
try {
  const phone = /Mobi/.test(header?.["agent"] ?? "Mobi")
  const page = await browser.newPage({
    deviceScaleFactor: Number(header?.["dpr"] ?? 2),
    hasTouch: phone,
    isMobile: phone,
    viewport: {
      height: Number(header?.["h"] ?? 844),
      width: Number(header?.["w"] ?? 390),
    },
  })
  page.on("pageerror", (error) => {
    failed = true
    console.log(`!! ${error.stack ?? error.message}`)
  })
  mkdirSync(values.out, { recursive: true })
  const wanted = (step: Step) => {
    if (values.list) return false
    if (values.all) return true
    if (values.step) return step.index === Number(values.step)
    if (values.find) return `${step.prompt} ${step.value}`.includes(values.find)
    return step.kind === "now" || step.kind === "note"
  }
  let shots = 0
  const finished = new Promise<void>((resolve, reject) => {
    page.on("crash", () => reject(new Error("The page crashed")))
    void page.exposeFunction("ladlesStep", async (step: Step) => {
      try {
        const lost = step.kind === "now" && step.prompt !== ""
        if (lost) failed = true
        const name = `${run.chapter}-${`${step.index}`.padStart(3, "0")}`
        const shoot = wanted(step) || lost
        if (shoot || values.list)
          console.log(
            [name, step.kind, step.prompt, step.value && `> ${step.value}`]
              .filter(Boolean)
              .join("  "),
          )
        if (shoot) {
          // Two frames, so that the scene is drawn as it stands now.
          await page.evaluate(
            () =>
              new Promise((drawn) =>
                requestAnimationFrame(() => requestAnimationFrame(drawn)),
              ),
          )
          await page.screenshot({ path: join(values.out, `${name}.png`) })
          shots++
        }
        if (step.kind === "now") resolve()
      } catch (error) {
        reject(error)
      }
    })
  })
  await page.addInitScript(
    ([key, saved]) => {
      localStorage.clear()
      localStorage.setItem(key, saved)
    },
    [SAVE, JSON.stringify(run)] as const,
  )
  await page.goto(url)
  await finished
  if (!values.list) console.log(`${shots} screenshots in ${values.out}/`)
} finally {
  await browser.close()
  stop()
}
process.exit(failed ? 1 : 0)
