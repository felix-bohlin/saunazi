import { writeFileSync } from "node:fs"
import { expect, test, type Page } from "@playwright/test"
import { readRuns, type Run } from "../src/tape.ts"

/** Until the button that helps can be tapped again. */

const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("ladles-save")!) as Run)

/** Taps through lines and titles until the story wants something else. */
const tapOn = async (page: Page, until: string, timeout = 30_000) => {
  const goal = page.locator(until)
  await expect(async () => {
    if (await goal.isVisible()) return
    const title = page.locator(".title-card")
    // Whoever has not played before is asked how they want the text.
    const setup = page.locator(".is-setup .ui-primary")
    if (await setup.isVisible()) await setup.click({ timeout: 1000 })
    // A title can come up in between, and then the panel cannot be clicked.
    const begin = title.locator(".ui-primary")
    if (await begin.isVisible()) await begin.click({ timeout: 1000 })
    else if (await title.isVisible()) await title.click({ timeout: 1000 })
    else await page.locator("[data-panel]").click({ timeout: 1000 })
    await expect(goal).toBeVisible({ timeout: 50 })
  }).toPass({ intervals: [50], timeout })
}

/** Goes on with a night that has begun, past what has happened so far. */
const goOn = async (page: Page, name: RegExp = /Fortsätt/) => {
  await page.getByRole("button", { name }).click()
  const recap = page.locator("[data-sheet]")
  await expect(recap).toContainText("Det här har hänt")
  await recap.getByRole("button", { name: "Fortsätt" }).click()
  await expect(recap).toBeHidden()
}

const recorded = (page: Page) =>
  page.evaluate(
    () =>
      [
        ...JSON.parse(localStorage.getItem("ladles-past") ?? "[]"),
        JSON.parse(localStorage.getItem("ladles-save")!),
      ] as Run[],
  )

/** Plays every chapter again from its moves. Each must end just as it did. */
const playAgain = async (page: Page, runs: Run[]) => {
  for (const [index, run] of runs.entries()) {
    const again = await page.context().newPage()
    const errors: string[] = []
    again.on("pageerror", (error) => errors.push(String(error)))
    const finished = new Promise<string>((resolve) => {
      void again.exposeFunction(
        "ladlesStep",
        (step: { kind: string; prompt: string }) => {
          if (step.kind === "now") resolve(step.prompt)
        },
      )
    })
    await again.addInitScript(
      (save) => {
        localStorage.clear()
        localStorage.setItem("ladles-save", save)
      },
      JSON.stringify({ ...run, idle: 600 }),
    )
    await again.goto("/")
    expect(await finished, run.chapter).toBe("")
    const next = runs[index + 1]
    if (next)
      await expect
        .poll(async () => ({ ...(await saved(again)), moves: "" }))
        .toEqual({ ...next, moves: "" })
    else if (run.chapter === "epilogue" || run.chapter === "dawn")
      await expect(again.locator(".end-card")).toBeVisible()
    expect(errors).toEqual([])
    await again.close()
  }
}

test("the night plays from the first hour to the end card", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(300_000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  await page.goto("/?auto&speed=12&from=ch1")
  await expect(page.locator(".end-card")).toBeVisible({ timeout: 220_000 })
  await expect(page.locator(".end-card h1")).toHaveText("Alla kastar på")

  const runs = await recorded(page)
  expect(runs).toHaveLength(8)
  await playAgain(page, runs)
  expect(errors).toEqual([])
})

test("whoever speaks to the others turns to them", async ({ page }) => {
  await page.goto("/?from=ch1")
  await tapOn(page, "[data-done]")
  const looksLeft = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            ladles: {
              scene: { whereIs(id: string): { flip: boolean } | null }
            }
          }
        ).ladles.scene.whereIs("kallfors")?.flip,
    )
  // He sits by the door, with everyone else to the left of him.
  expect(await looksLeft()).toBe(false)
  await page.locator("[data-done]").click()
  await expect(page.locator("[data-dialog]")).toContainText("Mina damer")
  expect(await looksLeft()).toBe(true)
})

test("continuing puts the player back at the same line", async ({
  context,
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/?from=ch1")
  await tapOn(page, "[data-done]")
  const spot = await page.evaluate(() => {
    const { scene } = (
      window as unknown as {
        ladles: {
          scene: {
            position(id: string): { x: number; y: number }
            project(x: number, y: number): { x: number; y: number }
          }
        }
      }
    ).ladles
    const at = scene.position("pertti")
    const point = scene.project(at.x, at.y - 10)
    const box = document
      .querySelector("#ladles-game canvas")!
      .getBoundingClientRect()
    return {
      x: box.left + point.x * box.width,
      y: box.top + point.y * box.height,
    }
  })
  await page.mouse.click(spot.x, spot.y)
  await expect(page.locator("[data-dialog]")).toBeVisible()
  const line = await page.evaluate(async () => {
    const text = document.querySelector("[data-text]")!
    while (document.querySelector(".is-typing"))
      await new Promise((resolve) => setTimeout(resolve, 50))
    return text.textContent
  })
  const before = await saved(page)
  expect(before.moves).toMatch(/ l\w+:pertti$/)

  await page.goto("/")
  await goOn(page, /Fortsätt: Kapitel I/)
  await expect(page.locator("[data-text]")).toHaveText(line)
  expect(await saved(page)).toEqual(before)
  await page.locator("[data-panel]").click()
  await expect(page.locator("[data-done]")).toBeVisible()

  await page.getByRole("button", { name: "Meny" }).click()
  await page.getByText("Felsökning").click()
  await page.getByRole("button", { name: "Kopiera logg" }).click()
  await expect(page.getByRole("button", { name: "Kopierad!" })).toBeVisible()
  const log = await page.evaluate(() => navigator.clipboard.readText())
  writeFileSync(info.outputPath("log.txt"), log)
  expect(readRuns(log).at(-1)).toMatchObject(await saved(page))
})

test("a tip points at the heat when it comes up", async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto("/?from=ch2")
  const tip = page.locator("[data-tip]")
  const pointsAtHeat = async () => {
    const at = (await page.locator("[data-heat]").boundingBox())!
    const box = (await tip.boundingBox())!
    const panel = (await page.locator("[data-panel]").boundingBox())!
    expect(box.y).toBeGreaterThan(at.y + at.height)
    expect(box.x + box.width).toBeGreaterThan(at.x + at.width / 2)
    expect(box.y + box.height).toBeLessThanOrEqual(panel.y)
  }
  await tapOn(page, "[data-tip]")
  await expect(tip).toContainText("hur varmt det är")
  await pointsAtHeat()
  await tip.click()
  await expect(tip).toBeHidden()
})

test("someone who shares a name with a guest is told apart from them", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=19:00&name=Tommy")
  const text = page.locator("[data-text]")
  const name = page.locator("[data-name]")
  await expect(async () => {
    if (!(await text.textContent())?.includes("Tommy och Tommy"))
      await page.locator("[data-panel]").click({ timeout: 500 })
    await expect(text).toContainText("Tommy och Tommy", { timeout: 50 })
  }).toPass({ intervals: [50], timeout: 30_000 })
  await expect(name).toHaveText("Tommy")

  await page.goto("/?from=22:00&name=Tommy&auto&speed=12")
  await page.waitForFunction(() => "ladles" in window)
  const lines = () =>
    page.evaluate(() =>
      (
        window as unknown as {
          ladles: {
            story: { said: { lines: { text: string; who: string | null }[] } }
          }
        }
      ).ladles.story.said.lines.map((line) => line.text),
    )
  await expect
    .poll(lines, { timeout: 40_000 })
    .toContain(
      "Det är mitt namn också. Nu är det bara jag som lystrar till det.",
    )
})

test("a regular is greeted in their own way by everyone on the deck", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=19:00&name=Zvjezdana")
  const text = page.locator("[data-text]")
  const name = page.locator("[data-name]")
  for (const [who, line] of [
    ["Tommy", "Dobro veče! Baš mi je drago što te vidim!"],
    ["Agda", "Dobro nam došla, zvijezdo naša!"],
    ["Kallfors", "Jedan, dva, tri … Živjeli!"],
  ] as const) {
    await expect(async () => {
      if ((await text.textContent()) !== line)
        await page.locator("[data-panel]").click({ timeout: 500 })
      await expect(text).toHaveText(line, { timeout: 50 })
    }).toPass({ intervals: [50], timeout: 30_000 })
    await expect(name).toContainText(who)
  }
})

test("a changed story stops where the old moves no longer fit", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch1")
  await tapOn(page, "[data-done]")
  const run = await saved(page)
  const moves = run.moves!.split(" ")
  const resume = async (changed: string[]) => {
    await page.evaluate(
      (save) => localStorage.setItem("ladles-save", save),
      JSON.stringify({ ...run, moves: changed.join(" ") }),
    )
    await page.goto("/")
    await goOn(page, /Fortsätt: Kapitel I/)
  }
  // A line that has been reworded since is still one the player has read.
  await resume(moves.with(1, "t0001"))
  await expect(page.locator("[data-done]")).toBeVisible()

  await resume(moves.with(2, "c0001:0"))
  await expect
    .poll(async () => (await saved(page)).moves)
    .toBe(moves.slice(0, 2).join(" "))
  await tapOn(page, "[data-done]")
})

for (const [flags, heading] of [
  ["elseMarieIn", "Tre röster"],
  ["exposed", "Kungsfiskaren flyger"],
  ["exposed,hold", "Tom lave"],
  ["elseMarieIn,doubt=3", "En olycka"],
  ["doubt=3", "Tre röster"],
  ["accused=2", "En olycka"],
] as const)
  test(`dawn ends in "${heading}" with ${flags}`, async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    test.setTimeout(120_000)
    await page.goto(`/?auto&speed=12&from=dawn&flags=${flags}`)
    await expect(page.locator(".end-card h1")).toHaveText(heading, {
      timeout: 100_000,
    })
    await playAgain(page, await recorded(page))
  })

test("the blue light across the bay is seen for as long as it is told of", async ({
  page,
}, info) => {
  // Upright is the narrowest a phone gets, and on its side the lowest.
  if (info.project.name === "phone")
    await page.setViewportSize({ height: 682, width: 402 })
  await page.goto("/?from=ch5&auto&speed=12")
  await expect(page.locator("[data-dark]")).toBeAttached()
  // It stops there by itself, as the line could be gone before anyone asks.
  await page.evaluate(() => {
    const { story } = (
      window as unknown as {
        ladles: { story: { auto: boolean; dark(mode: string): void } }
      }
    ).ladles
    const dark = story.dark.bind(story)
    story.dark = (mode) => {
      if (mode === "city") story.auto = false
      dark(mode)
    }
  })
  const line = page.locator("[data-panel]")
  await expect(line).toContainText("Agda är nära att vinka.", {
    timeout: 50_000,
  })
  const seen = () =>
    page.evaluate(() => {
      const { game, scene } = (
        window as unknown as {
          ladles: {
            game: { canvas: HTMLCanvasElement }
            scene: {
              blueLamp: { visible: boolean; x: number; y: number }
              project(x: number, y: number): { x: number; y: number }
            }
          }
        }
      ).ladles
      const { visible, x, y } = scene.blueLamp
      const at = scene.project(x, y)
      const box = game.canvas.getBoundingClientRect()
      const left = box.left + at.x * box.width
      const top = box.top + at.y * box.height
      const panel = document
        .querySelector("[data-panel]")!
        .getBoundingClientRect()
      return visible && left > 0 && left < innerWidth && top < panel.top
    })
  // It goes on blinking for whoever looks up from the text.
  for (const lit of [true, false, true])
    await expect.poll(seen, { intervals: [50] }).toBe(lit)
})

test("scenes show what happened before the end card tells it", async ({
  page,
}, info) => {
  test.skip(info.project.name === "tablet", "a phone and a mouse are enough")
  // The chores before the scenes take their time.
  test.setTimeout(180_000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  await page.goto("/?from=epilogue&flags=suspect=1,doubt=2")
  const film = page.locator("[data-film]")
  const slug = page.locator("[data-slug]")
  await expect(async () => {
    if (await film.isVisible()) return
    await page.evaluate(() => {
      const { moves } = (
        window as unknown as {
          ladles: {
            story: { moves: { answer(kind: string, value?: string): void } }
          }
        }
      ).ladles.story
      moves.answer("choice", "0")
      for (const kind of ["tap", "task", "title"]) moves.answer(kind)
    })
    await expect(film).toBeVisible({ timeout: 50 })
  }).toPass({ intervals: [50], timeout: 90_000 })
  await expect(page.locator(".end-card")).toHaveCount(0)
  await expect(slug).toHaveText("Samma morgon, vid landgången")
  await expect(film.locator("[data-day='now']")).toHaveText("Dagen efter")
  // A tap goes on to the next scene, and only that one.
  await film.click({ position: { x: 100, y: 100 } })
  await expect(slug).toHaveText("Senare samma dag, hos polisen i Liljeholmen", {
    timeout: 15_000,
  })
  // A reload comes back to the scene, which then plays to its end by itself.
  await page.goto("/")
  await goOn(page)
  // The whole chapter is played again first, which takes a slow machine a while.
  await expect(slug).toHaveText("Senare samma dag, hos polisen i Liljeholmen", {
    timeout: 30_000,
  })
  await expect(slug).toHaveText("På måndagen, på Centralen", {
    timeout: 15_000,
  })
  await page.getByRole("button", { name: /Hoppa över/ }).click()
  // Only the scenes are skipped, not the Thursday that comes after them.
  await expect(page.locator(".title-card [data-day='now']")).toHaveText(
    "En vecka senare",
  )
  await expect(page.locator(".title-card")).toContainText(
    "En vecka efter mordet",
  )
  await expect(film).toBeHidden()
  expect(errors).toEqual([])
})

/** Every ending, and between them every scene that can come before or after the week has passed. */
for (const [heading, flags, picks, scenes] of [
  [
    "Alla kastar på",
    "suspect=2",
    ["till konstapel Kling", "Säg ingenting om Agda", "Berätta om kronan"],
    [
      "Senare samma dag, hos polisen i Liljeholmen",
      "På måndagen, på Centralen",
      "Senare samma kväll, ute på däcket",
      "Senare samma kväll, på laven",
    ],
  ],
  [
    "Tre röster",
    "suspect=1,doubt=2",
    ["till Vivis vänner", "Berätta om Agda", "Säg ingenting"],
    [
      "Samma morgon, vid landgången",
      "Samma kväll, på Östermalm",
      "Senare samma kväll, på laven",
    ],
  ],
  [
    "Tre röster",
    "suspect=4,elseMarieIn",
    ["till Vivis vänner", "Säg ingenting om Agda", "Säg ingenting"],
    [
      "Samma morgon, ute på isen",
      "Samma kväll, på Östermalm",
      "Senare samma kväll, på laven",
    ],
  ],
  [
    "Tom lave",
    "suspect=5,hold",
    ["till Agdas vänner", "Säg ingenting om Agda", "Säg ingenting"],
    ["Samma kväll, ute på fjärden", "Senare samma kväll, vid loggboken"],
  ],
  [
    "Tom lave",
    "hold",
    ["till konstapel Kling", "Berätta om Agda", "Säg ingenting"],
    [
      "På måndagen, på Centralen",
      "Senare samma kväll, vid Agdas låda",
      "Senare samma kväll, vid loggboken",
    ],
  ],
  [
    "En olycka",
    "suspect=3,elseMarieIn,doubt=3",
    ["Berätta allt", "”Nej.”"],
    [
      "Samma morgon, ute på isen",
      "Senare samma dag, hos polisen i Liljeholmen",
      "Senare samma kväll, vid loggboken",
    ],
  ],
  [
    "En olycka",
    "suspect=1,lost,doubt=2",
    ["Berätta allt", "”Nej.”"],
    [
      "Senare samma dag, hos polisen i Liljeholmen",
      "Senare samma kväll, vid Agdas låda",
      "Senare samma kväll, vid loggboken",
    ],
  ],
  [
    "Kungsfiskaren flyger",
    "exposed",
    ["”Det var en olycka.”", "”Tre skopor, inte fler.”"],
    [
      "Senare samma dag, hos polisen i Liljeholmen",
      "Senare samma kväll, vid loggboken",
    ],
  ],
] as const)
  test(`"${heading}" with ${flags} shows its scenes in order`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(String(error)))
    await page.goto(`/?speed=12&from=epilogue&flags=${flags}`)
    const card = page.locator(".end-card")
    const left = [...picks] as string[]
    await expect(async () => {
      if (await card.isVisible()) return
      const options = await page
        .locator("[data-choices] [data-choice]")
        .allTextContents()
      const pick = options.findIndex((option) => option.includes(left[0]!))
      if (pick >= 0) left.shift()
      await page.evaluate(
        ({ choice, filming }) => {
          const { moves } = (
            window as unknown as {
              ladles: {
                story: { moves: { answer(kind: string, value?: string): void } }
              }
            }
          ).ladles.story
          if (choice !== null) moves.answer("choice", choice)
          if (document.querySelector(filming)) return
          for (const kind of ["tap", "task", "title"]) moves.answer(kind)
        },
        {
          choice: options.length > 0 ? `${Math.max(0, pick)}` : null,
          // The scenes are left to play to their end by themselves.
          filming: "[data-film]:not([hidden])",
        },
      )
      await expect(card).toBeVisible({ timeout: 40 })
    }).toPass({ intervals: [40], timeout: 50_000 })
    expect(left).toEqual([])
    await expect(card.locator("h1")).toHaveText(heading)
    // The log is saved a moment after it is written.
    await expect
      .poll(async () => {
        const log = await page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("ladles-log") ?? "[]") as string[],
        )
        return log.flatMap((line) => line.split("film: ")[1] ?? [])
      })
      .toEqual(scenes)
    expect(errors).toEqual([])
  })

test("an ending leads back to a crossroads", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(120_000)
  await page.goto("/")
  await page.evaluate(() =>
    localStorage.setItem(
      "ladles-crossroads",
      JSON.stringify({
        ch5: {
          book: ["bun"],
          chapter: "ch5",
          flags: { guessed: 41, hold: 1 },
          name: "Saga",
          words: 0,
        },
      }),
    ),
  )
  // Bullberg by the lockers, the clogs and the poems were all guessed at.
  await page.goto("/?auto&speed=12&from=epilogue&flags=lost=1,guessed=41")
  const card = page.locator(".end-card")
  await expect(card).toContainText(
    "Det här hade du bara gissat: Träskorna, Bullberg vid skåpen, Tommys dikter.",
    { timeout: 100_000 },
  )
  await expect(card).toContainText("räknas inte felgissningarna")
  await page.locator('[data-back="ch5"]').click({ timeout: 100_000 })
  await expect(page.locator("[data-clock]")).toHaveText("03:00")
  await expect(page.locator(".end-card")).toHaveCount(0)
  const runs = await recorded(page)
  expect(runs.map((run) => run.chapter).slice(0, 2)).toEqual([
    "epilogue",
    "ch5",
  ])
  expect(runs[1]!.book).toContain("bun")
  // Or the night would be lost already, whatever the player did about it.
  expect(runs[1]!.flags).toMatchObject({ guessed: 0, hold: 1 })
})

/** A browser where the night has been played to its end. */
const finished = (page: Page, chapter: string) =>
  page.evaluate((at) => {
    const run = {
      book: ["bun", "krona"],
      chapter: "ch5",
      flags: { doubt: 3, elseMarieIn: 1, guesses: 9 },
      name: "Saga",
      words: 0,
    }
    localStorage.setItem("ladles-endings", '["all"]')
    localStorage.setItem("ladles-crossroads", JSON.stringify({ ch5: run }))
    if (at)
      localStorage.setItem(
        "ladles-save",
        JSON.stringify({ ...run, chapter: at }),
      )
    else localStorage.removeItem("ladles-save")
  }, chapter)

test("the chapters can be picked once the night has been played", async ({
  page,
}) => {
  await page.goto("/")
  const pick = page.getByRole("button", { name: "Välj kapitel" })
  await expect(page.locator('.start[data-kind="cover"]')).toBeVisible()
  await expect(pick).toHaveCount(0)
  await finished(page, "ch3")
  await page.reload()
  await pick.click()
  const sheet = page.locator("[data-sheet]")
  await expect(sheet.locator("[data-spot]")).toHaveCount(10)
  await sheet.getByRole("button", { name: "Tre skopor" }).click()
  await expect(sheet).toContainText("Du tog in Else-Marie som vittne")
  await expect(sheet).toContainText("felgissningarna räknas inte")
  await expect(sheet).toContainText("Natten du spelar nu försvinner")
  // Nothing is lost until it is said to begin.
  await sheet.getByRole("button", { name: "Tillbaka" }).click()
  await expect(sheet.locator("[data-spot]")).toHaveCount(10)
  expect((await saved(page)).chapter).toBe("ch3")
  await sheet.getByRole("button", { name: "Tre skopor" }).click()
  await sheet.getByRole("button", { name: "Börja här" }).click()
  await expect(page.locator(".title-card")).toContainText("Tre skopor")
  const { book, chapter, flags } = await saved(page)
  expect({ book, chapter }).toEqual({ book: ["bun", "krona"], chapter: "ch5" })
  expect(flags).toMatchObject({ elseMarieIn: 1, guessed: 0, guesses: 0 })
  await page.locator(".title-card").click()
  await expect(page.locator("[data-clock]")).toHaveText("03:00")
})

test("every chapter can be begun from the start of a new night", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  await page.goto("/")
  for (const [spot, time] of [
    ["dark", "21:30"],
    ["ch1", "23:00"],
    ["ch3", "01:00"],
    ["ch6", "05:00"],
    ["epilogue", "06:30"],
  ] as const) {
    await finished(page, "")
    await page.goto("/")
    await expect(page.locator('.start[data-kind="cover"]')).toBeVisible()
    await page.locator("[data-chapters]").click()
    await page.locator(`[data-spot="${spot}"]`).click()
    await expect(page.locator("[data-sheet]")).not.toContainText("försvinner")
    await page.locator("[data-begin]").click()
    await expect(page.locator('.start[data-kind="cover"]')).toHaveCount(0)
    await expect(page.locator("[data-clock]")).toHaveText(time)
  }
  await finished(page, "ch3")
  await page.goto("/")
  await page.locator("[data-chapters]").click()
  await page.locator('[data-spot="prologue"]').click()
  await page.locator("[data-begin]").click()
  await expect(page.locator('.start[data-kind="cover"]')).toBeVisible()
  expect(errors).toEqual([])
})

test("the end card leads to the chapters too", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(120_000)
  await page.goto("/?auto&speed=12&from=epilogue&flags=lost")
  const card = page.locator(".end-card")
  await expect(card).toBeVisible({ timeout: 100_000 })
  await card.getByRole("button", { name: "Välj kapitel" }).click()
  await page.locator('[data-spot="ch6"]').click()
  await page.locator("[data-begin]").click()
  await expect(page.locator(".title-card")).toContainText("Ordnung")
})

test("a saved hour can be continued from the start menu", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/")
  await page.evaluate(() =>
    localStorage.setItem(
      "ladles-save",
      JSON.stringify({
        book: ["bun", "krona"],
        chapter: "ch3",
        flags: {},
        name: "Saga",
        words: 0,
      }),
    ),
  )
  await page.reload()
  await goOn(page, /Fortsätt: Kapitel III/)
  await expect(page.locator(".title-card")).toContainText("Dikter")
  await expect(page.getByRole("button", { name: "Förklädet" })).toBeAttached()
})

test("the sound is turned down with a slider, and stays there", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await page.getByRole("button", { name: "Meny" }).click()
  const sound = page.getByRole("slider", { name: "Ljud" })
  const music = page.getByRole("slider", { name: "Musik" })
  const field = page.locator(".menu-volume", { has: sound })
  await expect(sound).toHaveValue("100")
  await expect(field.locator(".icon-sound-on")).toBeVisible()
  await music.press("ArrowLeft")
  await music.press("ArrowLeft")
  await expect(music).toHaveValue("90")
  await expect(music).toHaveAttribute("aria-valuetext", "90 %")
  await sound.press("Home")
  await expect(sound).toHaveValue("0")
  await expect(field.locator(".icon-sound-off")).toBeVisible()
  await expect(field.locator(".icon-sound-on")).toBeHidden()

  await page.reload()
  await page.locator(".title-card").click()
  await page.getByRole("button", { name: "Meny" }).click()
  await expect(sound).toHaveValue("0")
  await expect(music).toHaveValue("90")
})

test("the start screen switches the sound off, and on as it was", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("ladles-volume"))
      localStorage.setItem("ladles-volume", "0.6")
  })
  const volume = () =>
    page.evaluate(() => localStorage.getItem("ladles-volume"))
  const sound = page.getByRole("button", { exact: true, name: "Ljud" })
  await page.goto("/")
  await expect(sound).toHaveAttribute("aria-pressed", "true")
  await expect(sound).toHaveText("Ljud på")
  await sound.click()
  await expect(sound).toHaveText("Ljud av")
  await expect(sound.locator(".icon-sound-off")).toBeVisible()
  await expect(sound.locator(".icon-sound-on")).toBeHidden()
  expect(await volume()).toBe("0")

  await page.reload()
  await expect(sound).toHaveAttribute("aria-pressed", "false")
  await sound.click()
  await expect(sound).toHaveText("Ljud på")
  expect(await volume()).toBe("0.6")
  await expect(page.locator('.title-card[data-kind="cover"]')).toBeVisible()
})

test("switching the sound on brings the music back too", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("ladles-volume")) return
    localStorage.setItem("ladles-volume", "0")
    localStorage.setItem("ladles-music-volume", "0")
  })
  const music = () =>
    page.evaluate(() => localStorage.getItem("ladles-music-volume"))
  const sound = page.getByRole("button", { exact: true, name: "Ljud" })
  await page.goto("/")
  await expect(sound).toHaveText("Ljud av")
  await sound.click()
  await expect(sound).toHaveText("Ljud på")
  expect(await music()).toBe("1")

  // Music that is only turned down is left as it was.
  await page.evaluate(() => localStorage.setItem("ladles-music-volume", "0.3"))
  await page.reload()
  await sound.click()
  await sound.click()
  await expect(sound).toHaveText("Ljud på")
  expect(await music()).toBe("0.3")
})

test("a phone where the sound was off still has it off", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.addInitScript(() => localStorage.setItem("ladles-muted", "1"))
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await page.getByRole("button", { name: "Meny" }).click()
  await expect(page.getByRole("slider", { name: "Ljud" })).toHaveValue("0")
  await expect(page.getByRole("slider", { name: "Musik" })).toHaveValue("100")
})

test("the sound comes back on a phone that stops it", async ({ page }) => {
  // As on an iPhone, where a call can stop the sound, sometimes for good.
  await page.addInitScript(() => {
    const phone = { made: 0, state: "", stuck: false }
    Object.assign(window, { phone })
    Object.defineProperty(navigator, "audioSession", {
      value: { type: "auto" },
    })
    const Real = window.AudioContext
    window.AudioContext = class extends Real {
      readonly number = ++phone.made
      override get state() {
        return (phone.state || super.state) as AudioContextState
      }
      override get currentTime() {
        return phone.stuck && this.number === 1 ? 1 : super.currentTime
      }
      override async resume() {
        phone.state = ""
        await super.resume()
      }
    }
  })
  const phone = () =>
    page.evaluate(() => ({
      ...(window as unknown as { phone: { made: number; state: string } })
        .phone,
      session: (navigator as unknown as { audioSession: { type: string } })
        .audioSession.type,
    }))
  const set = (to: object) =>
    page.evaluate(
      (state) =>
        Object.assign((window as unknown as { phone: object }).phone, state),
      to,
    )
  await page.goto("/?from=17:50")
  const menu = page.getByRole("button", { exact: true, name: "Meny" })
  await menu.click()
  expect(await phone()).toMatchObject({ made: 1, session: "playback" })

  const sound = page.getByRole("slider", { name: "Ljud" })
  await sound.press("Home")
  expect((await phone()).session).toBe("ambient")
  await set({ state: "interrupted" })
  await sound.press("End")
  expect(await phone()).toMatchObject({
    made: 1,
    session: "playback",
    state: "",
  })

  await set({ stuck: true })
  await expect(async () => {
    await sound.press("End")
    expect((await phone()).made).toBe(2)
  }).toPass({ intervals: [600] })
})

test("the menu copies a log that survives a reload", async ({
  context,
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-text]")).toContainText("Klockan är tolv")
  const copied = async () => {
    await page.getByRole("button", { name: "Meny" }).click()
    await page.getByText("Felsökning").click()
    await page.getByRole("button", { name: "Kopiera logg" }).click()
    await expect(page.getByRole("button", { name: "Kopierad!" })).toBeVisible()
    return page.evaluate(() => navigator.clipboard.readText())
  }
  const log = await copied()
  expect(log).toContain('"chapter":"ch2"')
  expect(log).toContain('"waitingFor":"tap to continue"')
  expect(log).toContain("== ch2")
  expect(log).toContain("radio: Klockan är tolv.")

  // The page is not left before what goes wrong has gone wrong.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        addEventListener("unhandledrejection", () => setTimeout(resolve), {
          once: true,
        })
        setTimeout(() => Promise.reject(new Error("oj")))
      }),
  )
  await page.reload()
  await page.locator(".title-card").click()
  const again = await copied()
  expect(again).toContain("!! oj")
  expect(again.match(/== ch2/g)).toHaveLength(2)
})

test("the log is copied where the browser refuses or never answers", async ({
  context,
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () =>
      location.search.includes("name=Saga")
        ? Promise.reject(new DOMException("", "NotAllowedError"))
        : new Promise(() => {})
  })
  for (const address of ["/?from=ch2&name=Saga", "/?from=ch2"]) {
    await page.goto(address)
    await page.locator(".title-card").click()
    await page.getByRole("button", { name: "Meny" }).click()
    await page.getByText("Felsökning").click()
    await page.getByRole("button", { name: "Kopiera logg" }).click()
    await expect(page.getByRole("button", { name: "Kopierad!" })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      `page loaded ${address}`,
    )
  }
})

test("a log that cannot be copied is shown instead", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined })
    document.execCommand = () => false
  })
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await page.getByRole("button", { exact: true, name: "Meny" }).click()
  await page.getByText("Felsökning").click()
  await page.getByRole("button", { name: "Kopiera logg" }).click()
  const log = page.getByRole("textbox", { name: /Det gick inte att kopiera/ })
  await expect(log).toHaveValue(/Saunazi log[^]*== ch2[^]*could not copy: /)
  const selected = () => page.evaluate(() => String(getSelection()))
  await page.getByRole("button", { name: "Markera allt" }).click()
  const whole = await log.inputValue()
  expect(await selected()).toBe(whole)
  // It takes a finger like any field, but what is in it stays.
  await page.keyboard.type("oj")
  await expect(log).toHaveValue(whole)
  await page.locator("[data-note] [data-drop]").click()
  await expect(log).toBeHidden()

  // It can be asked for too, and any part of it can be picked.
  await page.getByRole("button", { exact: true, name: "Meny" }).click()
  await page.getByText("Felsökning").click()
  await page.getByRole("button", { name: "Visa logg" }).click()
  const shown = page.getByRole("textbox", { name: /Markera det du vill ha/ })
  await shown.dblclick({ position: { x: 20, y: 16 } })
  expect((await selected()).trim()).toBe("Saunazi")
})

test("the old address still opens the saved night", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await page.goto("/ladles")
  await expect(
    page.getByRole("button", { name: /Fortsätt: Kapitel II/ }),
  ).toBeVisible()
})

test("a note is marked at the moment something looked wrong", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch1")
  await tapOn(page, "[data-done]")
  const box = (await page.locator("[data-touch]").boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 - 80, box.y + box.height * 0.5, {
    steps: 4,
  })
  await page.mouse.up()
  await page.getByRole("button", { name: "Meny" }).click()
  await page.getByText("Felsökning").click()
  await page.getByRole("button", { name: "Något är fel här" }).click()
  await page.getByLabel("Vad är fel här?").fill("Skylten hänger\nsnett")
  await page.getByRole("button", { exact: true, name: "Spara" }).click()
  await page.getByRole("button", { name: "Fortsätt spela" }).click()
  await page.locator("[data-done]").click()
  const before = await saved(page)
  expect(before.moves).toMatch(/ p\w{4,}:\d+ x\w{4,}:Skylten%20h\S+ d\w+$/)

  await page.goto("/")
  await goOn(page, /Fortsätt: Kapitel I/)
  await expect(page.locator("[data-dialog]")).toBeVisible()
  expect(await saved(page)).toEqual(before)
  await playAgain(page, [before])

  // Pans were once written without a mark. Those saves must still open.
  const old = before.moves!.replace(/ p000/, " p")
  await page.evaluate(
    (save) => localStorage.setItem("ladles-save", save),
    JSON.stringify({ ...before, moves: old }),
  )
  await page.goto("/")
  await goOn(page, /Fortsätt: Kapitel I/)
  await expect.poll(async () => (await saved(page)).moves).toBe(before.moves)
})

test("a toast stays long enough to read, not counting time away", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  // A hidden page draws no frames, so hold them back until it is shown again.
  await page.addInitScript(() => {
    const draw = window.requestAnimationFrame.bind(window)
    let held: FrameRequestCallback[] = []
    window.requestAnimationFrame = (callback) =>
      document.hidden ? held.push(callback) : draw(callback)
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return
      for (const callback of held) draw(callback)
      held = []
    })
  })
  await page.goto("/?from=ch1")
  await tapOn(page, "[data-done]")
  const toast = page.locator("[data-toast]")
  await page.evaluate(() =>
    (
      window as unknown as {
        ladles: { story: { toast(label: string, text: string): void } }
      }
    ).ladles.story.toast("Anteckning", "Grinden är låst"),
  )
  await expect(toast).toContainText("Grinden är låst")

  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value,
      })
      document.dispatchEvent(new Event("visibilitychange"))
    }, hidden)
  await page.waitForTimeout(2_000)
  await setHidden(true)
  await page.waitForTimeout(8_000)
  await setHidden(false)
  await page.waitForTimeout(800)
  await expect(toast).toBeVisible()
  await expect(toast).not.toHaveClass(/is-out/)
  await expect(toast).toBeHidden({ timeout: 10_000 })
})

/** Like `tapOn`, but also does what is asked, and takes the first answer. */
const playOn = async (page: Page, until: string) => {
  await expect(async () => {
    const line = page.locator("[data-text]")
    const looked = await line.textContent()
    if (await page.locator(until).isVisible()) return
    await page.evaluate((seen) => {
      // A line that has come since then has not been looked at.
      if (document.querySelector("[data-text]")!.textContent !== seen) return
      const { moves } = (
        window as unknown as {
          ladles: {
            story: { moves: { answer(kind: string, value?: string): void } }
          }
        }
      ).ladles.story
      moves.answer("task")
      moves.answer("choice", "0")
      moves.answer("tap")
    }, looked)
    await expect(page.locator(until)).toBeVisible({ timeout: 50 })
  }).toPass({ intervals: [50], timeout: 60_000 })
}

const middle = async (page: Page, selector: string, x = 0.5, y = 0.5) => {
  const box = (await page.locator(selector).boundingBox())!
  return [box.x + box.width * x, box.y + box.height * y] as const
}

test("lines can be read again, and coming back tells what has happened", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch1")
  await tapOn(page, "[data-done]")
  await page.locator("[data-done]").click()
  await expect(page.locator("[data-dialog]")).toBeVisible()
  const before = (await saved(page)).moves
  await page.getByRole("button", { name: "Läs tillbaka" }).click()
  await expect(page.locator(".said")).toContainText("Radiotjänst")
  await expect(page.locator(".said")).toContainText("Grinden till landgången")
  // The text can be selected, so that it can be copied.
  await page.locator(".said p").last().dblclick()
  expect(
    await page.evaluate(() => getSelection()?.toString().trim()),
  ).toBeTruthy()
  await page.getByRole("button", { name: "Stäng" }).click()
  expect((await saved(page)).moves).toBe(before)

  await page.goto("/")
  await page.getByRole("button", { name: /Fortsätt/ }).click()
  await expect(page.locator(".said p")).toHaveCount(3)
  await expect(page.locator(".said")).toContainText("Tommy Empsson")
  await page.getByRole("button", { exact: true, name: "Fortsätt" }).click()
  await expect(page.locator(".said")).toBeHidden()
  await expect(page.locator("[data-screen]")).toBeHidden()
  await expect(page.locator("[data-text]")).toBeVisible()
})

test("the player speaks from the right, and everyone else from the left", async ({
  page,
}) => {
  await page.goto("/?from=epilogue")
  const dialog = page.locator("[data-dialog]")
  /** How far the middle of something is into the box, from 0 to 1. */
  const across = async (selector: string) => {
    const box = (await dialog.boundingBox())!
    const part = (await dialog.locator(selector).boundingBox())!
    return (part.x + part.width / 2 - box.x) / box.width
  }
  await tapOn(page, "[data-face]")
  expect(await across("[data-face]")).toBeLessThan(0.3)
  expect(await across(".dialog-back")).toBeGreaterThan(0.7)
  await tapOn(page, '[data-choice="0"]')
  await page.locator('[data-choice="0"]').click()
  await expect(page.locator("[data-text]")).toHaveText("Vår ordförande.")
  expect(await across("[data-face]")).toBeGreaterThan(0.7)
  expect(await across(".dialog-back")).toBeLessThan(0.3)

  await dialog.locator(".dialog-back").click()
  const said = page.locator(".said p")
  await expect(said.last()).toHaveClass("is-mine")
  await expect(
    said.filter({ hasText: "polisen i Liljeholmen" }),
  ).not.toHaveClass("is-mine")
})

test("what is faint in the dark is heard by listening there", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=21:30")
  await playOn(page, "[data-ear]")
  const swan = page.locator(".heard", { hasText: "Gunde" })
  await expect(swan).toBeAttached({ timeout: 20_000 })
  await expect(swan).not.toHaveClass(/is-clear/)
  await page.mouse.move(...(await middle(page, "[data-ear]", 0.2, 0.82)))
  await expect(
    page.locator(".heard.is-clear", { hasText: "nyser" }),
  ).toBeVisible()
  // It comes through all the same, but the other faint sound is lost.
  await expect(swan).toHaveClass(/is-clear/)
  await expect
    .poll(async () => (await saved(page)).moves)
    .toMatch(/ h\w+:faintSneeze$/)
  const book = () =>
    page.evaluate(
      () =>
        (window as unknown as { ladles: { story: { book: string[] } } }).ladles
          .story.book,
    )
  await expect.poll(book).toContain("d2135")
  expect(await book()).not.toContain("faintPaper")

  await page.goto("/")
  await page.getByRole("button", { name: /Fortsätt/ }).click()
  await expect.poll(book).toContain("faintSneeze")
})

test("a finger does not hide what is heard under it", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=21:30")
  await playOn(page, "[data-ear]")
  const sounds = page.locator(".heard:not(.is-gone)")
  await expect(sounds.first()).toBeAttached({ timeout: 20_000 })
  const hidden = await page.evaluate(async () => {
    const seen = new Map<string, boolean>()
    const touch = document.querySelector("[data-touch]")!
    const layer = document.querySelector("[data-ear]")!
    for (const start = Date.now(); Date.now() - start < 14_000;) {
      const sound = layer.querySelector<HTMLElement>(".heard:not(.is-gone)")
      const box = layer.getBoundingClientRect()
      if (sound) {
        const clientX =
          box.left + (parseFloat(sound.style.left) / 100) * box.width
        const clientY =
          box.top + (parseFloat(sound.style.top) / 100) * box.height
        const type = "pointermove"
        touch.dispatchEvent(
          new PointerEvent(type, { clientX, clientY, pointerType: "touch" }),
        )
        await new Promise((resolve) => setTimeout(resolve, 400))
        const text = sound.querySelector("span")!
        const { bottom, left, right, top } = text.getBoundingClientRect()
        if (sound.isConnected && !sound.classList.contains("is-gone"))
          seen.set(
            text.textContent,
            (left < clientX + 30 &&
              right > clientX - 30 &&
              bottom > clientY - 30) ||
              left < box.left ||
              right > box.right ||
              top < box.top,
          )
      }
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    return [...seen]
  })
  expect(hidden.length).toBeGreaterThan(3)
  expect(hidden.filter(([, under]) => under)).toEqual([])
})

test("steam is rubbed away before the story goes on", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch4")
  await tapOn(page, ".steam")
  const text = page.locator(".closeup-card p")
  await expect(text).toBeHidden()
  const size = page.viewportSize()!
  for (const small of [
    { height: 320, width: 568 },
    { height: 568, width: 320 },
    size,
  ]) {
    await page.setViewportSize(small)
    await expect(page.locator(".steam-wipe button")).toBeInViewport({
      ratio: 1,
    })
    await expect(page.locator(".steam")).toBeInViewport({ ratio: 1 })
  }
  const before = (await saved(page)).moves
  await page.mouse.move(...(await middle(page, ".steam", 0.05, 0.1)))
  await page.mouse.down()
  for (const [index, y] of [0.1, 0.3, 0.5, 0.7, 0.9].entries()) {
    const [from, to] = index % 2 ? [0.95, 0.05] : [0.05, 0.95]
    await page.mouse.move(...(await middle(page, ".steam", from, y)))
    await page.mouse.move(...(await middle(page, ".steam", to, y)))
  }
  await page.mouse.up()
  await expect(text).toBeVisible()
  expect((await saved(page)).moves).toBe(before)
  await expect(async () => {
    await text.click({ timeout: 500 })
    await expect(text).toBeHidden({ timeout: 100 })
  }).toPass()
  await expect(page.locator("[data-task]")).toContainText("Leta efter Bullberg")
})

test("water is thrown with a swipe, or with the button", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=19:00")
  const way = page.locator(".ladles-ladle:not(.is-thrown)")
  const throws = async () =>
    (await saved(page)).moves!.split(" ").filter((move) => /^w\w+:/.test(move))
  await playOn(page, ".ladles-ladle")
  const [x, y] = await middle(page, "[data-view]", 0.5, 0.6)
  const swipe = async (by: number) => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - by, { steps: 4 })
    await page.mouse.up()
  }
  await swipe(20)
  expect(await throws()).toHaveLength(0)
  await swipe(80)
  await expect.poll(throws).toHaveLength(1)
  await expect(page.locator("[data-throw]")).toHaveCount(0)
  await expect(way).toBeVisible()
  await page.getByRole("button", { exact: true, name: "Kasta på" }).click()
  await expect.poll(throws).toHaveLength(2)
})

test.describe("in a browser that is not Swedish", () => {
  test.use({ locale: "en-GB" })

  test("the night plays in English, with nothing left untranslated", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    test.setTimeout(240_000)
    await page.goto("/?auto&speed=12&from=ch1")
    await expect(page.locator("html")).toHaveAttribute("lang", "en")
    await expect(page.locator(".end-card h1")).toHaveText(
      "Everyone throws water",
      { timeout: 220_000 },
    )
    const missing = await page.evaluate(() => [
      ...(window as unknown as { ladles: { untranslated: Set<string> } }).ladles
        .untranslated,
    ])
    expect(missing).toEqual([])
  })

  test("the language can be switched without losing the spot", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    await page.goto("/")
    await expect(page.locator(".title-card")).toContainText("Top Bench")
    await page.getByRole("button", { name: "Svenska" }).click()
    await expect(page.locator(".title-card")).toContainText("översta bänken")
    await page.getByRole("button", { name: "English" }).click()
    await expect(page.locator(".title-card")).toContainText("Top Bench")

    await page.goto("/?from=ch1")
    await skipTo(page, '[data-text]:has-text("But tonight")')
    const text = page.locator("[data-text]")
    await expect(text).toHaveText(/^But tonight the heat was too much/)
    const before = await saved(page)

    await page.getByRole("button", { name: "Menu" }).click()
    const picked = page.getByRole("button", { name: "English" })
    await expect(picked).toHaveAttribute("aria-pressed", "true")
    await page.getByRole("button", { name: "Svenska" }).click()
    await expect(text).toHaveText(/^Men i kväll tålde han inte värmen/)
    expect(await saved(page)).toEqual(before)
  })
})

test("a long line turns pages, and leaves room for the answers", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  // On so narrow a screen the conversation up to there is a dozen pages.
  test.setTimeout(120_000)
  await page.setViewportSize({ height: 560, width: 320 })
  await page.goto("/?from=21:00&speed=4")
  await playOn(page, '[data-choice="1"]')
  const text = page.locator("[data-text]")
  const number = page.locator("[data-page]")
  await expect(number).toHaveText("2/2")
  await expect(text).toContainText("Du får två kronor.")
  const panel = (await page.locator("[data-panel]").boundingBox())!
  for (const answer of await page.locator("[data-choice]").all()) {
    const box = (await answer.boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(panel.y)
    expect(box.y + box.height).toBeLessThanOrEqual(panel.y + panel.height)
  }

  await text.click()
  await expect(number).toHaveText("1/2")
  await expect(text).toContainText("Kan du låta bli att låsa")
  // On another screen the page is still the one with the same words.
  await page.setViewportSize({ height: 844, width: 390 })
  await expect(number).toHaveText("1/2")
  // All on one page is the end of the line, and the end is kept.
  await page.setViewportSize({ height: 844, width: 760 })
  await expect(number).toBeHidden()
  await page.setViewportSize({ height: 560, width: 320 })
  await expect(number).toHaveText("2/2")
  await page.getByRole("button", { name: "Ta emot pengarna." }).click()
  await expect(page.locator("[data-choice]")).toHaveCount(0)
})

/** Lets the story tell itself, up to something for the player to work out. */
const skipTo = async (page: Page, until: string) => {
  await expect(async () => {
    if (await page.locator(until).isVisible()) return
    await page.evaluate(() => {
      const { moves } = (
        window as unknown as {
          ladles: {
            story: {
              moves: {
                answer(kind: string, value?: string): void
                asks(kind: string): boolean
              }
            }
          }
        }
      ).ladles.story
      for (const kind of ["title", "tap", "task", "done"]) moves.answer(kind)
      const box = document.querySelector<HTMLElement>("[data-choices]")!
      const asks = document.querySelector<HTMLElement>("[data-task]")!
      // What there is a right answer to is skipped, since guessing costs.
      const wonders = box.dataset.kind || asks.dataset.kind === "question"
      moves.answer("choice", wonders ? "!" : "0")
      if (moves.asks("evidence")) moves.answer("evidence", "!")
    })
    await expect(page.locator(until)).toBeVisible({ timeout: 50 })
  }).toPass({ intervals: [30], timeout: 50_000 })
}

test("a shout comes and goes by itself, and can be read again", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch5")
  const cut = page.locator('[data-cutin][data-kind="outburst"]')
  await skipTo(page, '[data-cutin][data-kind="outburst"]')
  await expect(cut).toContainText("MEN DET ÄR JU MORSE ALLTIHOP!")
  const drawn = await cut.locator("canvas").evaluate((canvas) => {
    const { height, width } = canvas as HTMLCanvasElement
    return (canvas as HTMLCanvasElement)
      .getContext("2d")!
      .getImageData(0, 0, width, height)
      .data.some((value) => value > 0)
  })
  expect(drawn).toBe(true)
  await expect(cut).toBeHidden()
  await expect(page.locator("[data-text]")).toContainText("Elva. Över.")
  await page.getByRole("button", { name: "Läs tillbaka" }).click()
  await expect(page.locator(".said")).toContainText(
    "MEN DET ÄR JU MORSE ALLTIHOP!",
  )
})

test("Kallfors is unveiled in a picture over the whole screen", async ({
  page,
}) => {
  await page.goto("/?from=dawn&speed=12")
  const picture = page.locator('[data-unveiled="kallfors"]')
  const text = page.locator("[data-text]")
  await skipTo(page, '[data-unveiled="kallfors"]')
  await expect(text).toContainText("Ich bin")
  const { height, width } = page.viewportSize()!
  for (const layer of await picture.locator("img").all())
    expect(
      await layer.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    ).toBe(150)
  const covers = await picture.boundingBox()
  expect(covers).toEqual({ height, width, x: 0, y: 0 })
  // A tap on the picture goes on, as it does on the scene.
  await expect(async () => {
    await page.mouse.click(width / 2, height / 2)
    await expect(text).toContainText("Kaltfuß.", { timeout: 100 })
  }).toPass({ timeout: 20_000 })
  await expect(async () => {
    await page.mouse.click(width / 2, height / 2)
    await expect(page.locator("[data-unveiled]")).toBeHidden({ timeout: 700 })
  }).toPass({ timeout: 10_000 })
})

test("nobody has to remember who was where at midnight", async ({ page }) => {
  await page.goto("/?from=ch2")
  await skipTo(page, ".is-where")
  const place = (id: string) => page.locator(`[data-place="${id}"]`)
  const wrong = page.locator(".is-where [data-show]")
  await expect(wrong).toBeDisabled()
  await place("lockers").click()
  await expect(page.locator(".place-told")).toContainText("loggboken")
  for (const each of await page.locator(".is-where button").all())
    await expect(each).toBeInViewport({ ratio: 0.99 })

  // Someone has something to say about it, so it costs nothing to ask.
  await wrong.click()
  await expect(page.locator("[data-text]")).toContainText("Då satt ni där")
  await skipTo(page, ".is-where")
  await expect(page.locator(".is-where")).toContainText("Hur många var det")
  await place("lockers").click()
  await expect(wrong).toBeDisabled()
  await place("deck").click()
  await wrong.click()
  await skipTo(page, ".is-where")
  await expect(place("sauna")).toHaveClass(/is-lit/)
  await expect(page.locator(".sheet-head .stake")).toHaveCount(0)
  await place("sauna").click()
  await wrong.click()

  // The picture is there to look at again from then on.
  await expect(page.locator("[data-text]")).toContainText("Du var inte ensam", {
    timeout: 15_000,
  })
  await page.locator("[data-apron]").click()
  await place("deck").click()
  await expect(page.locator(".place-told")).toContainText("stjärnorna")
  await page.locator("[data-sheet] [data-close]").click()
  await playAgain(page, [await saved(page)])
})

test("nobody has to remember the evening to say whom they suspect", async ({
  page,
}) => {
  await page.goto("/?from=ch1")
  await skipTo(page, ".choices.has-notes")
  for (const [name, seen] of [
    ["Direktör Kallfors", "Ville ha det mörkt"],
    ["Herr Bullberg", "Kan inte förklara 500 kronor"],
    ["Pertti", "Blev vit när Tommy räknade"],
    ["Vivi Stern", "Hotade Tommy"],
    ["Agda", "Bröt upp isen vid stegen"],
  ] as const) {
    const button = page.locator("[data-choice]", { hasText: name })
    await expect(button).toContainText(seen)
    await expect(button).toBeInViewport({ ratio: 1 })
    // All of it is inside the button.
    const spills = await button.evaluate(
      ({ clientHeight, scrollHeight }) => scrollHeight > clientHeight,
    )
    expect(spills, name).toBe(false)
  }
})

test("Kallfors is caught out with what the keeper knows by dawn", async ({
  page,
}) => {
  await page.goto("/?from=dawn")
  const text = page.locator("[data-text]")
  const cards = page.locator('.choices button:not([data-choice="?"])')
  const cut = page.locator("[data-cutin]")
  const ready = page.locator('[data-task]:has-text("Vad säger emot honom?")')
  const right = [
    "Bullberg vid skåpen",
    "Kolmörkret",
    "Träskorna",
    "Tommys dikter",
    "Fäktningen",
  ]
  for (const [at, card] of right.entries()) {
    await skipTo(page, '[data-task]:has-text("Vad säger emot honom?")')
    await expect(ready).toBeVisible()
    await expect(cards).toHaveCount(right.length - at)
    for (const each of await cards.all()) {
      await expect(each).toBeInViewport({ ratio: 0.99 })
      const spills = await each.evaluate(
        ({ clientHeight, clientWidth, scrollHeight, scrollWidth }) =>
          scrollHeight > clientHeight + 1 || scrollWidth > clientWidth + 1,
      )
      expect(spills).toBe(false)
    }
    if (at === 0) {
      // What says nothing against him is laughed off, and is gone after that.
      await cards.filter({ hasText: "Fäktningen" }).click()
      await expect(text).toContainText("vad har det med saken att göra")
      await skipTo(page, '[data-task]:has-text("Vad säger emot honom?")')
      await expect(cards).toHaveCount(4)
    }
    await cards.filter({ hasText: card }).click()
    await expect(cut).toContainText("NU LJUGER DU!")
  }
})

/** The row at dawn that shows how each of the lies went. */
const LIES_SO_FAR = "[data-task] .stake-score i"

test("what the keeper only guessed does not hold at dawn", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  // Bullberg by the lockers, the clogs and the poems were all guessed at.
  await page.goto("/?from=dawn&flags=guessed=41,sawHeat")
  const cards = page.locator('.choices button:not([data-choice="?"])')
  const text = page.locator("[data-text]")
  await skipTo(page, '[data-text]:has-text("Han kommer att ljuga")')
  await expect(async () => {
    await text.click()
    await expect(text).toContainText(/har gissat|hjälper mig/, { timeout: 300 })
  }).toPass({ timeout: 10_000 })
  await skipTo(page, '.ladles:has(.choices button) [data-kind="question"]')
  await expect(cards.locator(".is-guess")).toHaveCount(3)
  for (const each of await page.locator(".choices button").all())
    await expect(each).toBeInViewport({ ratio: 0.99 })
  await cards.filter({ hasText: "Bullberg vid skåpen" }).click()
  await skipTo(page, '[data-text]:has-text("svära på det")')
  await skipTo(page, '[data-text]:has-text("Jag… gissade.")')
  await skipTo(page, `${LIES_SO_FAR}[data-went="stands"]`)
  await cards.filter({ hasText: "Kolmörkret" }).click()
  await expect(page.locator("[data-cutin]")).toContainText("NU LJUGER DU!")
  await skipTo(page, `${LIES_SO_FAR}[data-went="proved"]`)
  await cards.filter({ hasText: "Träskorna" }).click()
  // Two are left, and one is proved, so three is out of reach only after this.
  await skipTo(page, '[data-text]:has-text("Har ni gissat det också?")')
  await skipTo(page, `${LIES_SO_FAR}:nth-child(3)[data-went="stands"]`)
  await cards.filter({ hasText: "Tommys dikter" }).click()
  await skipTo(page, '[data-text]:has-text("mycket prat och lite bevis")')
  expect(await flagsOf(page)).toMatchObject({ lost: 1 })
})

test("an old hand who holds up the wrong things loses the dawn", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.addInitScript(() => localStorage.setItem("ladles-level", "3"))
  await page.goto("/?from=dawn&flags=sawHeat")
  const right = ["Bullberg vid skåpen", "Kolmörkret", "Träskorna"]
  // Two wrong things and the lie stands, and three of those are too many.
  for (const [at, card] of right.entries())
    for (const wrong of [0, 1]) {
      await expect(async () => {
        await skipTo(
          page,
          '.ladles:has(.choices button) [data-kind="question"]',
        )
        await expect(
          page.locator(`${LIES_SO_FAR}[data-went="stands"]`),
        ).toHaveCount(at)
        await expect(page.locator("[data-task] .stake b")).toHaveCount(wrong)
      }).toPass({ timeout: 15_000 })
      await page
        .locator('.choices button:not([data-choice="?"])')
        .filter({ hasNotText: card })
        .first()
        .click()
      await expect(page.locator(".choices button")).toHaveCount(0)
    }
  await skipTo(page, '[data-text]:has-text("mycket prat och lite bevis")')
})

test("whoever settles on the wrong one accuses them at dawn", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(120_000)
  await page.goto("/?from=ch6&speed=12")
  const people = page.locator('.choices[data-kind="people"]')
  const asked = '.ladles:has(.choices[data-kind="people"] button) [data-task]'
  await skipTo(page, `${asked}:has-text("Vem stod vid stegen med Tommy?")`)
  await people.getByRole("button", { name: "Pertti" }).click()
  await skipTo(page, `${asked}:has-text("Den du väljer nu pekar du ut")`)
  await people.getByRole("button", { name: "Bullberg" }).click()
  await skipTo(page, '[data-text]:has-text("Då är det Bullberg.")')
  expect((await flagsOf(page)).named).toBeUndefined()
  await skipTo(page, '[data-text]:has-text("Det var Bullberg som gick med")')
  await skipTo(page, '[data-text]:has-text("rotade i skåpen")')
  await skipTo(page, ".end-card h1")
  await expect(page.locator(".end-card h1")).toHaveText("En olycka")
  // It went wrong at five, so that is where to go back to.
  await expect(page.locator('[data-back="dawn"]')).toHaveCount(0)
  await expect(page.locator('[data-back="ch6"]')).toBeVisible()
})

test("an old hand can think it over at dawn", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ladles-level", "3"))
  await page.goto("/?from=dawn")
  const asked = '[data-task]:has-text("Vad säger emot honom?")'
  const cards = page.locator('.choices button:not([data-choice="?"])')
  const think = page.locator(".choices .think")
  await skipTo(page, asked)
  for (const each of await page.locator(".choices button").all())
    await expect(each).toBeInViewport({ ratio: 0.99 })
  await think.click()
  await expect(page.locator("[data-text]")).toContainText("Vem mer var i")
  await skipTo(page, ".choices .think")
  await think.click()
  await expect(cards).toHaveCount(2)
  await think.click()
  await expect(cards).toHaveText(["Bullberg vid skåpen"])
  await expect(think).toHaveCount(0)
  await expect(page.locator("[data-task] .stake b")).toHaveCount(0)
  await cards.click()
  await expect(page.locator("[data-cutin]")).toContainText("NU LJUGER DU!")
})

test("the picture of who was where says all it shows", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch4")
  const told = page.locator("[data-aloud]")
  const place = (id: string) => page.locator(`[data-place="${id}"]`)
  await skipTo(page, ".is-where")
  await expect(place("lockers")).toHaveAttribute(
    "aria-label",
    /Kallfors säger sig ha varit här, Bullberg/,
  )
  const think = page.locator(".is-where .think")
  await think.focus()
  await page.keyboard.press("Enter")
  await expect(told).toContainText("Hon låg precis under stegen")
  await expect(think).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(told).toContainText("Stegen, det är här")
  await expect(place("ladder")).toBeFocused()
  await expect(place("ladder")).toHaveAttribute("aria-label", /det är här$/)
})

test("the keeper's own part in the dark is left for the player to say", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(120_000)
  await page.goto("/?from=ch6&auto&speed=12")
  const last = await page.waitForFunction(
    () =>
      [...document.querySelectorAll(".caption")].find(({ textContent }) =>
        textContent.includes("Och vem hörde ropet"),
      )?.textContent,
    undefined,
    { timeout: 100_000 },
  )
  expect(await last.jsonValue()).toBe("Och vem hörde ropet, men kom inte?")
})

test("going back to the dark does not show who was where", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(180_000)
  await page.addInitScript(() =>
    localStorage.setItem(
      "ladles-crossroads",
      JSON.stringify({
        dark: {
          book: [],
          chapter: "prologue",
          flags: {},
          name: "Saga",
          words: 0,
        },
      }),
    ),
  )
  await page.goto("/?auto&speed=12&from=dawn")
  await page.locator('[data-back="dark"]').click({ timeout: 150_000 })
  await expect(page.locator(".end-card")).toHaveCount(0)
  await page.locator("[data-apron]").evaluate((each) => {
    ;(each as HTMLElement).click()
  })
  await expect(page.locator("[data-sheet] .sheet-card")).toBeVisible()
  await expect(page.locator("[data-place]")).toHaveCount(0)
})

test("whoever guesses wrong all night still gets through it", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(240_000)
  const errors: string[] = []
  page.on("pageerror", ({ message }) => errors.push(message))
  await page.goto("/?from=ch1&speed=12")
  await expect(page.locator(".title-card")).toBeVisible()
  await page.waitForFunction(
    () => {
      const { story } = (
        window as unknown as {
          ladles: {
            story: {
              moves: {
                answer(kind: string, value?: string): void
                asks(kind: string): boolean
              }
            }
          }
        }
      ).ladles
      if (document.querySelector(".end-card h1")) return true
      for (const kind of ["title", "tap", "task", "done"])
        story.moves.answer(kind)
      if (story.moves.asks("evidence")) {
        const where = document.querySelector(".is-where")
        const lit = where?.querySelector<HTMLElement>(".is-lit")
        const wrong = [
          ...(where?.querySelectorAll<HTMLElement>("[data-place]") ?? []),
        ].at(-1)
        story.moves.answer(
          "evidence",
          where?.querySelector("[data-show]")
            ? (lit ?? wrong)!.dataset.place
            : "",
        )
      }
      // The last answer is the wrong one more often than not.
      const last = [
        ...document.querySelectorAll<HTMLElement>(
          '.choices button:not([data-choice="?"])',
        ),
      ].at(-1)
      if (last && story.moves.asks("choice"))
        story.moves.answer("choice", last.dataset.choice)
      return false
    },
    null,
    { polling: 30, timeout: 220_000 },
  )
  expect(errors).toEqual([])
  // They get to the end, but Kallfors walks free, and they gave Agda away.
  await expect(page.locator(".end-card h1")).toHaveText("Kungsfiskaren flyger")
})

test("what the picture is held up against is there to read", async ({
  page,
}) => {
  await page.goto("/?from=ch1")
  await skipTo(page, ".is-where")
  const said = page.locator(".where-said")
  await expect(said).toContainText("Direktör Kallfors")
  await expect(said).toContainText("Han var ensam där ute.")
  await expect(said).toBeInViewport({ ratio: 1 })
  const give = page.locator(".is-where [data-show]")
  await expect(give).toHaveText("Välj en plats")
  await expect(give).toBeDisabled()
  await page.locator('[data-place="sauna"]').click()
  await expect(give).toHaveText("Svara: Bastun")
  await give.click()
  // One that has been tried is still there to look at.
  await skipTo(page, ".is-where")
  await page.locator('[data-place="sauna"]').click()
  await expect(give).toHaveText("Redan provat")
  await expect(give).toBeDisabled()
  await expect(said).toBeVisible()
  await page.locator('[data-place="lockers"]').click()
  for (const each of await page.locator(".is-where button").all())
    await expect(each).toBeInViewport({ ratio: 0.99 })
})

test("Vivi answers when the keeper asks with water", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch2")
  const people = page.locator('.choices[data-kind="people"]')
  const text = page.locator("[data-text]")
  await skipTo(page, '.choices[data-kind="people"]')
  // The keeper knows the code, so there is nothing to throw by hand.
  await expect(page.locator(".ladles-ladle")).toHaveCount(0)
  await people.getByRole("button", { name: "Agda" }).click()
  await expect(text).toContainText("det är inte Agda", { timeout: 15_000 })
  await skipTo(page, '.choices[data-kind="people"]')
  await expect(people.getByRole("button", { name: "Agda" })).toHaveCount(0)
  await people.getByRole("button", { name: "Vivi" }).click()
  await expect(text).toContainText("Vivi tittar på sin egen hand", {
    timeout: 15_000,
  })
  await skipTo(page, ".is-where")
  await expect(page.locator('[data-place="sauna"] i')).toHaveCount(2)
  await playAgain(page, [await saved(page)])
})

const flagsOf = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          ladles: { story: { flags: Record<string, number> } }
        }
      ).ladles.story.flags,
  )

test("the keeper throws the scarf on the stones, and Pertti reads it", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch5")
  await skipTo(page, '[data-choice="0"]:text("Kasta på efter mönstret")')
  await page
    .getByRole("button", { name: "Kasta på efter mönstret i halsduken." })
    .click()
  await expect(page.locator("[data-text]")).toContainText("Ett.", {
    timeout: 20_000,
  })
  await skipTo(page, "[data-closeup]:not([hidden])")
  await expect(page.locator("[data-closeup]")).toContainText("11 ÖVER")
  await playAgain(page, [await saved(page)])
})

test("the keeper is told that they need three of the others, and who they have", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch1&flags=voice")
  await skipTo(page, '[data-text]:has-text("Säger alla att det")')
  // Kallfors has just told everyone that the keeper was out in the dark.
  await tapOn(page, "[data-toast][data-leaning]")
  const swayed = page.locator("[data-toast][data-leaning]")
  await expect(swayed).toContainText("Vem står på min sida?")
  await expect(swayed).toContainText("Bullberg är inte helt säker på mig")
  await expect(swayed).toHaveAttribute("data-leaning", "with")
  await expect(swayed.locator("img")).toHaveCount(1)

  await page.locator("[data-apron]").click()
  const sides = page.locator("[data-sides]")
  await expect(sides).toContainText("5 av 5")
  // Closed, it is five faces, since nobody knows yet who did it. It has a dot, since Bullberg has changed.
  await expect(sides).not.toHaveAttribute("open")
  await expect(sides).toHaveClass(/has-new/)
  await expect(sides.locator(".sides-faces img")).toHaveCount(5)
  await sides.locator("summary").click()
  await expect(sides).toContainText("Minst tre av dem måste säga som jag")
  await expect(sides).toContainText("Bullberg har börjat titta bort")
  await expect(sides.locator("li")).toHaveCount(4)
  await page.getByRole("button", { name: "Stäng" }).click()
  await page.locator("[data-apron]").click()
  await expect(sides).not.toHaveClass(/has-new/)
})

test("a keeper who was not caught is shown where to look for who they have", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch1")
  await skipTo(page, '[data-text]:has-text("Säger alla att det")')
  await tapOn(page, '[data-toast]:has-text("Vem står på min sida?")')
  const toast = page.locator("[data-toast]")
  await expect(toast).toContainText("Vem står på min sida?")
  await expect(toast).toContainText("Nytt i förklädet")
  await expect(toast).not.toHaveAttribute("data-leaning")
})

test("at five the keeper counts who they have, and can still change it", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch6&flags=elseMarieIn,doubt=2")
  const text = page.locator("[data-text]")
  await skipTo(page, '[data-text]:has-text("tre av de andra på min sida")')
  await expect(text).toContainText("nu får ingen mer ändra sig")
  await page.locator("[data-apron]").click()
  const sides = page.locator("[data-sides]")
  await expect(sides).toContainText("4 av 5")
  await sides.locator("summary").click()
  await expect(sides.locator('li[data-leaning="silent"]')).toContainText(
    "Så länge den är låst",
  )
  await page.getByRole("button", { name: "Stäng" }).click()

  // Letting Else-Marie out wins Agda back, and costs what was left of Bullberg.
  await skipTo(page, '[data-text]:has-text("Släpper jag ut henne")')
  const swayed = page.locator("[data-toast][data-leaning]")
  await skipTo(page, '[data-toast][data-leaning]:has-text("Agda")')
  await expect(swayed).toContainText("Agda är på min sida")
  await expect(swayed).toContainText("Bullberg är inte på min sida", {
    timeout: 15_000,
  })
  await expect(swayed).toHaveAttribute("data-leaning", "silent")
  expect(await flagsOf(page)).toMatchObject({ doubt: 3, elseMarieFree: 1 })
})

test("Kallfors looks like anyone else until the keeper names him", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch6")
  await skipTo(page, '[data-task]:has-text("Vem stod vid stegen med Tommy?")')
  await page.locator("[data-apron]").click()
  const sides = page.locator("[data-sides]")
  await expect(sides).toContainText("5 av 5")
  await expect(sides.locator(".sides-faces img")).toHaveCount(5)
  await page.getByRole("button", { name: "Stäng" }).click()
  await skipTo(page, '[data-toast][data-leaning="silent"]')
  await expect(page.locator("[data-toast]")).toContainText(
    "Direktör Kallfors är inte på min sida",
  )
})

test("with too few on their side, the apron lies open at who they are", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch6&flags=exposed,doubt=3")
  await skipTo(page, '[data-text]:has-text("tre av de andra på min sida")')
  await expect(page.locator("[data-text]")).toContainText("Det har jag inte")
  await page.locator("[data-apron]").click()
  const sides = page.locator("[data-sides]")
  await expect(sides).toHaveAttribute("open")
  await expect(sides).toHaveAttribute("data-enough", "false")
  await expect(sides).toContainText("1 av 5")
  await expect(sides.locator('li[data-leaning="silent"]')).toHaveCount(3)
})

test("the swan flaps and quacks when he is poked", async ({ page }) => {
  await page.goto("/?from=22:00")
  await tapOn(page, "[data-task]:not(:empty)")
  // He swims where he likes, so he is called to where the camera is.
  await expect(async () => {
    const x = await page.evaluate(() => {
      const { scene } = (
        window as unknown as {
          ladles: {
            scene: {
              anchor(id: string): { x: number }
              swanTo(x: number): void
            }
          }
        }
      ).ladles
      scene.swanTo(150)
      return scene.anchor("gunde").x
    })
    expect(Math.abs(x - 150)).toBeLessThan(12)
  }).toPass()
  const poke = async () => {
    const at = await page.evaluate(() => {
      const { scene } = (
        window as unknown as {
          ladles: {
            scene: {
              anchor(id: string): { x: number; y: number }
              project(x: number, y: number): { x: number; y: number }
            }
          }
        }
      ).ladles
      const { x } = scene.anchor("gunde")
      const point = scene.project(x, 162)
      const box = document
        .querySelector("#ladles-game canvas")!
        .getBoundingClientRect()
      return {
        x: box.left + point.x * box.width,
        y: box.top + point.y * box.height,
      }
    })
    await page.mouse.click(at.x, at.y)
  }
  const bubble = page.locator('.bubble[data-kind="gunde"]')
  await poke()
  await expect(bubble).toHaveText("KVACK!")
  // The first time, he is also told about.
  const told = page.locator("[data-dialog]")
  await expect(told).toContainText("Gunde är svanen")
  await expect(async () => {
    await page.locator("[data-panel]").click()
    await expect(told).toBeHidden({ timeout: 50 })
  }).toPass({ intervals: [50] })
  await poke()
  await expect(bubble).toHaveText("KVACK! KVACK!")
  await expect(told).toBeHidden()
})

/** Where the dip has left Agda, the ice and the prints on the deck. */
const night = (of: Page) =>
  of.evaluate(() => {
    const { scene } = (
      window as unknown as {
        ladles: {
          scene: {
            iceState: string
            position(id: string): { x: number; y: number }
            printed: { left: number; right: number } | null
          }
        }
      }
    ).ladles
    return {
      agda: scene.position("agda"),
      ice: scene.iceState,
      prints: scene.printed,
    }
  })

test("Agda's dip leaves the same evening when it is played again", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  await page.goto("/?from=17:50&name=Saga")
  const task = page.locator("[data-task]")
  const walkOn = async () => {
    const box = (await page.locator("[data-panel]").boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  }
  await tapOn(page, "[data-task]:not(:empty)")
  await expect(task).toHaveText("Håll i Agdas handduk")
  await page.keyboard.press("Enter")
  const text = page.locator("[data-text]")
  await expect(async () => {
    if (!(await text.textContent())?.startsWith("God afton")) await walkOn()
    await expect(text).toContainText("God afton", { timeout: 200 })
  }).toPass({ timeout: 40_000 })
  const before = await night(page)
  expect(before).toEqual({
    agda: { x: 267, y: 141 },
    ice: "hole",
    prints: null,
  })
  await page.goto("/")
  await page.getByRole("button", { name: "Fortsätt" }).click()
  // From the last tap on: she climbs out, and Gunde takes the clog.
  await expect(text).toContainText("God afton", { timeout: 40_000 })
  expect(await night(page)).toEqual(before)
  expect(errors).toEqual([])
})

test("the story can be played with the keyboard", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "that is where the keys are")
  await page.goto("/?from=ch1")
  await expect(page.locator(".title-card")).toBeVisible()
  await expect(async () => {
    await page.keyboard.press("Space")
    await expect(page.locator("[data-done]")).toBeVisible({ timeout: 50 })
  }).toPass({ intervals: [50], timeout: 30_000 })
  await page.keyboard.press("Escape")
  const drawer = page.locator("[data-drawer]")
  await expect(drawer).toBeVisible()
  // It comes in all the way to the edge of the screen.
  const { width } = page.viewportSize()!
  await expect
    .poll(async () => {
      const box = await drawer.boundingBox()
      return box && box.x + box.width
    })
    .toBe(width)
  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
  await page.locator("[data-done]").click()
  await expect(async () => {
    await page.keyboard.press("Enter")
    await expect(page.locator(".is-where")).toBeVisible({ timeout: 50 })
  }).toPass({ intervals: [50], timeout: 60_000 })
  // The place that does not add up is pointed out with the keys too.
  await page.locator('[data-place="ladder"]').focus()
  await page.keyboard.press("Enter")
  await page.locator(".is-where [data-show]").focus()
  await page.keyboard.press("Enter")
  await expect(page.locator(".is-where")).toBeHidden()
})

test("starting over is asked about first", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch3")
  await expect(page.locator(".title-card")).toBeVisible()
  await page.goto("/")
  const restart = page.getByRole("button", { name: "Börja från början" })
  await restart.click()
  await page.getByRole("button", { name: "Avbryt" }).click()
  await expect(restart).toBeVisible()
  expect((await saved(page)).chapter).toBe("ch3")
  await restart.click()
  await page.getByRole("button", { name: "Börja om" }).click()
  await expect
    .poll(async () => (await saved(page))?.chapter ?? "prologue")
    .toBe("prologue")
})

test("the start screens fit, and leave the sauna in view", async ({ page }) => {
  const sizes = [
    { height: 568, width: 320 },
    { height: 320, width: 568 },
    page.viewportSize()!,
  ]
  const check = async (kind: string) => {
    const card = page.locator(`.title-card[data-kind="${kind}"]`)
    for (const size of sizes) {
      await page.setViewportSize(size)
      await expect(card.locator(".ui-primary")).toBeInViewport({ ratio: 1 })
      await expect(card.locator(".game-logo")).toBeInViewport({ ratio: 1 })
      for (const aside of ["[data-language]", "[data-sound-switch]"])
        await expect(card.locator(aside)).toBeInViewport({ ratio: 1 })
      for (const chapters of await card.locator("[data-chapters]").all())
        await expect(chapters).toBeInViewport({ ratio: 1 })
      // Everyone on the benches can be seen, clear of what lies over them.
      await expect
        .poll(() =>
          page.evaluate(() => {
            const { scene } = (
              window as unknown as {
                ladles: {
                  scene: {
                    anchor(id: string): { x: number; y: number }
                    project(x: number, y: number): { x: number; y: number }
                  }
                }
              }
            ).ladles
            const canvas = document
              .querySelector("canvas")!
              .getBoundingClientRect()
            const over = [".start-title", ".start-dock"].map((selector) =>
              document.querySelector(selector)!.getBoundingClientRect(),
            )
            return ["tommy", "pertti", "vivi", "kullberg"].filter((id) => {
              const { x, y } = scene.anchor(id)
              const at = scene.project(x, y + 12)
              const left = canvas.left + at.x * canvas.width
              const top = canvas.top + at.y * canvas.height
              return over.some(
                (box) =>
                  left > box.left &&
                  left < box.right &&
                  top > box.top &&
                  top < box.bottom,
              )
            })
          }),
        )
        .toEqual([])
    }
  }
  await page.goto("/")
  await check("cover")
  await page.goto("/?from=ch3")
  await expect(page.locator(".title-card")).toBeVisible()
  await page.goto("/")
  await check("menu")
  // With one more thing to do on them.
  await finished(page, "")
  await page.goto("/")
  await check("cover")
  await finished(page, "ch3")
  await page.goto("/")
  await check("menu")
})

/** Where everything in here is, and how large its text. */
const layout = (page: Page, selector: string) =>
  page.locator(selector).evaluate((top) =>
    [top, ...top.querySelectorAll("*")]
      .filter((element) => !element.closest(".menu-sample"))
      .map((element) => {
        const { height, width, x, y } = element.getBoundingClientRect()
        const box = [x, y, width, height].map((side) => side.toFixed(1))
        const { fontSize } = getComputedStyle(element)
        return `${element.tagName}.${element.className} ${box.join(" ")} ${fontSize}`
      }),
  )

test("the text is large in the night, and can be made smaller", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  const line = page.locator("[data-text]")
  const letters = () =>
    line.evaluate((text) => parseFloat(getComputedStyle(text).fontSize))
  await expect(line).toBeVisible()
  const large = await letters()
  await page.getByRole("button", { name: "Meny" }).click()
  const size = page.getByRole("group", { name: "Text i spelet" })
  const [small, big] = ["Liten", "Stor"].map((name) =>
    size.getByRole("button", { exact: true, name }),
  )
  await expect(big!).toHaveAttribute("aria-pressed", "true")
  await small!.click()
  await expect(small!).toHaveAttribute("aria-pressed", "true")
  await expect(big!).toHaveAttribute("aria-pressed", "false")
  expect(await letters()).toBeLessThan(large)
  await page.reload()
  await page.locator(".title-card").click()
  await expect(line).toBeVisible()
  expect(await letters()).toBeLessThan(large)
})

test("the size of the text leaves the menu and the start screen be", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.emulateMedia({ reducedMotion: "reduce" })
  const same = async (selector: string) => {
    const seen = async (small: boolean) => {
      await page.evaluate(
        (on) => document.documentElement.classList.toggle("is-small", on),
        small,
      )
      return layout(page, selector)
    }
    await expect(async () =>
      expect(await seen(false)).toEqual(await seen(true)),
    ).toPass({ timeout: 10_000 })
  }
  for (const viewport of [
    { height: 664, width: 390 },
    { height: 390, width: 844 },
    { height: 568, width: 320 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto("/?from=ch2")
    await page.locator(".title-card").click()
    await page.getByRole("button", { name: "Meny" }).click()
    await expect(page.locator(".ladles-drawer")).toBeVisible()
    await same(".ladles-drawer")
    // Nothing sticks out, with the larger sample too.
    await page.evaluate(() =>
      document.documentElement.classList.remove("is-small"),
    )
    const wide = await page
      .locator(
        ".ladles-drawer :is(.menu-rows, .menu-card, .menu-row, .menu-sample, .menu-volume)",
      )
      .evaluateAll((boxes) =>
        boxes
          .filter((box) => box.scrollWidth > box.clientWidth)
          .map((box) => box.className),
      )
    expect(wide).toEqual([])
    await page.goto("/")
    await expect(page.locator(".title-card.start")).toBeVisible()
    await same(".title-card.start")
    await page.getByRole("button", { name: "Börja från början" }).click()
    await same(".ladles-report .name-card")
    await page.evaluate(() => localStorage.clear())
    await page.goto("/?from=prologue")
    await expect(page.locator('[data-kind="cover"]')).toBeVisible()
    await same(".title-card.start")
  }
})

test("the view fills the sides, and the scene can be tapped there", async ({
  page,
}) => {
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  const canvas = page.locator("#ladles-game canvas")
  const column = (await page.locator(".ladles").boundingBox())!
  await expect
    .poll(async () => (await canvas.boundingBox())!.width)
    .toBeGreaterThan(column.width + 100)
  const box = (await canvas.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  await expect(page.locator("[data-text]")).toBeVisible()
  await expect(async () => {
    await page.mouse.click(box.x + 40, box.y + box.height / 2)
    await expect(page.locator("[data-task]")).toContainText("Lägg in mer ved", {
      timeout: 200,
    })
  }).toPass({ timeout: 10_000 })
})

test.describe("on a phone held upright", () => {
  test.use({ viewport: { height: 844, width: 390 } })

  test("the night plays to its end without anything out of place", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    test.setTimeout(240_000)
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(String(error)))
    await page.goto("/?auto&speed=12&from=ch3")
    const end = page.locator(".end-card")
    // Whatever can be pressed along the way is all of it on the screen.
    const astray = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("button")]
          .filter((button) => button.checkVisibility())
          .map((button) => ({
            box: button.getBoundingClientRect(),
            name: button.textContent?.trim() ?? "",
          }))
          .filter(
            ({ box }) =>
              box.width > 0 &&
              (box.left < -1 || box.right > window.innerWidth + 1),
          )
          .map(({ name }) => name),
      )
    await expect(async () => {
      expect(await astray()).toEqual([])
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
      await expect(end).toBeVisible({ timeout: 400 })
    }).toPass({ intervals: [400], timeout: 220_000 })
    await expect(page.locator(".end-picture")).toBeVisible()
    expect(errors).toEqual([])
  })

  test("a finger on a slider sets how loud it is", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    await page.goto("/?from=ch1")
    await page.locator(".title-card").click()
    await page.getByRole("button", { name: "Meny" }).click()
    const music = page.getByRole("slider", { name: "Musik" })
    // Where it is, once the drawer has come in.
    await music.click({ trial: true })
    const box = (await music.boundingBox())!
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    const value = Number(await music.inputValue())
    expect(value).toBeGreaterThan(35)
    expect(value).toBeLessThan(65)
    // The thumb is big enough for one.
    expect(box.height).toBeGreaterThanOrEqual(28)
  })

  test("a tap meant for the line does not land on what comes up under it", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    await page.goto("/?from=ch1")
    await expect(page.locator("#splash")).toHaveCount(0)
    await tapOn(page, "[data-done]")
    const first = await page.evaluate(() => {
      const button = document.querySelector("[data-done]")!
      const box = button.getBoundingClientRect()
      return {
        arriving: button.parentElement!.classList.contains("is-arriving"),
        hit:
          document.elementFromPoint(
            box.left + box.width / 2,
            box.top + box.height / 2,
          ) === button,
      }
    })
    expect(first).toEqual({ arriving: true, hit: false })
    // Once it has arrived it is there to be hit, like any other button.
    await page.locator("[data-done]").click()
    await expect(page.locator("[data-done]")).toBeHidden()
  })

  test("only its button begins the night", async ({ page }) => {
    await page.goto("/")
    const cover = page.locator('.title-card[data-kind="cover"]')
    const begin = cover.locator(".ui-primary")
    await expect(begin).toBeVisible()
    await cover.locator("p").first().click()
    await page.locator("[data-screen]").click({ position: { x: 8, y: 8 } })
    await page.waitForTimeout(900)
    await expect(begin).toBeVisible()
    await begin.click()
    await page.locator(".is-setup .ui-primary").click()
    await expect(cover).toBeHidden()
  })

  test("a tap beside the menu closes it", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    await page.goto("/?from=ch1")
    await page.locator(".title-card").click()
    await page.getByRole("button", { name: "Meny" }).click()
    const drawer = page.locator("[data-drawer]")
    await expect(drawer).toBeVisible()
    await page.mouse.click(300, 700)
    await expect(drawer).toBeVisible()
    await page.mouse.click(15, 300)
    await expect(drawer).toBeHidden()
  })
})

/** Begins the night at the first thing to work out, at so many ladles. */
const wonder = async (page: Page, level: number) => {
  await page.addInitScript(
    (ladles) => localStorage.setItem("ladles-level", ladles),
    `${level}`,
  )
  await page.goto("/?from=ch1")
  await skipTo(page, ".is-where")
}

/** Points a place out, and goes on to when the next can be pointed out. */
const pointAt = async (page: Page, id: string) => {
  await page.locator(`[data-place="${id}"]`).click()
  await page.locator(".is-where [data-show]").click()
  await expect(page.locator(".is-where")).toBeHidden()
}

test.describe("how hard it is", () => {
  test("one ladle gives a hint at once, and the place after one try", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    await wonder(page, 1)
    await expect(page.locator(".is-where")).toContainText("Hur många gick")
    await pointAt(page, "woodshed")
    await skipTo(page, ".is-where")
    await expect(page.locator('[data-place="ladder"]')).toHaveClass(/is-lit/)
    await pointAt(page, "ladder")
    await skipTo(page, '.choices[data-kind="people"]')
    expect((await saved(page)).flags.guessed).toBeUndefined()
  })

  test("two ladles forgive one wrong guess on each question", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    await wonder(page, 2)
    // Kallfors has something to say about that, so it was worth asking.
    await pointAt(page, "woodshed")
    await skipTo(page, ".is-where")
    await expect(page.locator(".sheet-head .stake")).toHaveCount(0)
    await pointAt(page, "ladder")
    const people = page.locator('.choices[data-kind="people"]')
    const stake = page.locator("[data-task] .stake")
    await skipTo(page, '.choices[data-kind="people"]')
    await expect(stake).toHaveCount(0)
    await people.getByRole("button", { name: "Agda" }).click()
    await skipTo(page, '[data-text]:has-text("En gång kan man ha fel.")')
    await skipTo(page, '.choices[data-kind="people"]')
    await expect(stake).toHaveText("Du har en gissning kvar")
    // One more, and the keeper is told, but will have nothing to show for it.
    await people.getByRole("button", { name: "Vivi" }).click()
    await skipTo(
      page,
      '[data-text]:has-text("Nu har jag gissat fel två gånger.")',
    )
    await expect(page.locator("[data-toast]")).toContainText("4 av 5")
    expect(await flagsOf(page)).toMatchObject({ guessed: 2 })
    // Whoever thinks it over gets there without having to guess.
    const think = page.locator(".choices .think")
    const options = page.locator('.choices button:not([data-choice="?"])')
    await skipTo(page, '.choices:has-text("Hem för att sova")')
    await think.click()
    await expect(page.locator("[data-text]")).toContainText("grinden var låst")
    await skipTo(page, '.choices:has-text("Hem för att sova")')
    await think.click()
    await expect(options).toHaveCount(2)
    await expect(think).toContainText("Visa svaret")
    await think.click()
    await expect(options).toHaveText(["Tillbaka in till oss"])
    await expect(think).toHaveCount(0)
    // Being helped has not cost anything.
    expect(await flagsOf(page)).toMatchObject({ guessed: 2 })
    expect((await flagsOf(page)).doubt ?? 0).toBe(0)
    await playAgain(page, [await saved(page)])
  })

  test("the deck proves that Tommy was not alone, like the ladder", async ({
    page,
  }) => {
    await wonder(page, 2)
    await page.locator('[data-place="deck"]').click()
    await expect(page.locator(".place-told")).toContainText("gick två förbi")
    await page.locator(".is-where [data-show]").click()
    await expect(page.locator("[data-text]")).toContainText("i träskor gå över")
    await skipTo(page, "[data-cutin]")
    await expect(page.locator("[data-cutin]")).toContainText("NU LJUGER DU!")
    await skipTo(page, ".is-where")
    await expect(page.locator(".sheet-head")).toContainText("Någon stod vid")
    await playAgain(page, [await saved(page)])
  })

  test("three ladles only help those who ask", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    await wonder(page, 3)
    const hint = page.locator(".is-where .where-hint")
    const lit = page.locator(".is-where .is-lit")
    await expect(hint).toHaveCount(0)
    await pointAt(page, "woodshed")
    await skipTo(page, ".is-where")
    await expect(hint).toHaveCount(0)
    await pointAt(page, "sauna")
    await skipTo(page, ".is-where")
    await expect(lit).toHaveCount(0)
    await page.locator(".is-where .think").click()
    await expect(hint).toContainText("Hur många gick")
    await page.locator(".is-where .think").click()
    await expect(page.locator('[data-place="ladder"]')).toHaveClass(/is-lit/)
    await playAgain(page, [await saved(page)])
  })

  test("a night from before there was a choice goes on where it was", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "one device is enough")
    await wonder(page, 3)
    await pointAt(page, "woodshed")
    await skipTo(page, ".is-where")
    const { level, ...before } = await saved(page)
    expect(level).toBe(3)
    await page.addInitScript(
      ([save]) => {
        localStorage.setItem("ladles-level", "2")
        if (!sessionStorage.getItem("put"))
          localStorage.setItem("ladles-save", save!)
        sessionStorage.setItem("put", "1")
      },
      [JSON.stringify(before)],
    )
    await page.goto("/")
    await goOn(page, /Fortsätt: Kapitel I/)
    await expect(page.locator(".is-where")).toBeVisible()
    await expect
      .poll(async () => (await saved(page)).moves)
      .toMatch(
        new RegExp(
          `^${before.moves!.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&")} v\\w+:2$`,
        ),
      )
  })

  test("it is chosen on the title screen and in the menu", async ({ page }) => {
    await page.goto("/")
    const level = (name: string) => page.getByRole("button", { name })
    await expect(level("Två skopor")).toHaveAttribute("aria-pressed", "true")
    await level("En skopa").click()
    await expect(level("En skopa")).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator("[data-level-note]")).toContainText(
      "ledtråd direkt",
    )
    const begin = page.getByRole("button", { exact: true, name: "Börja" })
    await expect(begin).toBeInViewport({ ratio: 1 })
    await page.goto("/?from=ch2")
    await page.locator(".title-card").click()
    await page.getByRole("button", { name: "Meny" }).click()
    await expect(level("En skopa")).toHaveAttribute("aria-pressed", "true")
    await level("Tre skopor").click()
    await expect.poll(async () => (await saved(page)).moves).toMatch(/v\w+:3$/)
  })
})

test("Kallfors is heard once for each step, and from out of view", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch1")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-dialog]")).toBeVisible()
  const heard = await page.evaluate(async () => {
    type Spot = { x: number; y: number }
    const { scene, story } = (
      window as unknown as {
        ladles: {
          scene: {
            cast: (id: string, at: Spot) => void
            setBase: (at: Spot) => void
            snapCamera: () => void
          }
          story: { walk: (id: string, to: Spot) => Promise<void> }
        }
      }
    ).ladles
    const file = "/src/audio/sfx.ts"
    const { SFX } = (await import(file)) as {
      SFX: Record<string, (...how: unknown[]) => void>
    }
    const takes = "/src/audio/samples.ts"
    const { TAKES } = (await import(takes)) as {
      TAKES: Record<string, unknown>
    }
    let sounds = new Set<string>()
    for (const name of ["click", "clog", "step"]) {
      // Made by the synth here, where it can be seen which one a step asks for.
      delete TAKES[name]
      const play = SFX[name]!
      SFX[name] = (...how) => {
        sounds.add(name)
        play(...how)
      }
    }
    const walk = async (from: number, to: number, view: number) => {
      scene.cast("kallfors", { x: from, y: 150 })
      scene.setBase({ x: view, y: 118 })
      scene.snapCamera()
      await new Promise((resolve) => setTimeout(resolve, 400))
      sounds = new Set()
      await story.walk("kallfors", { x: to, y: 150 })
      return [...sounds]
    }
    return {
      barefoot: await walk(90, 150, 116),
      outOfView: await walk(300, 360, 116),
      seen: await walk(220, 280, 250),
    }
  })
  expect(heard).toEqual({
    barefoot: ["step"],
    outOfView: ["clog"],
    seen: ["clog"],
  })
})

test("they walk to where the next scene of the evening has them, and do not jump", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(150_000)
  await page.goto("/?from=17:50&auto")
  await page.waitForFunction(() => {
    const { ladles } = window as { ladles?: { scene: { actors: Map<0, 0> } } }
    return !!ladles?.scene.actors.size
  })
  const jumps = await page.evaluate(
    (until) =>
      new Promise<string[]>((resolve) => {
        type Spot = { x: number; y: number }
        const { scene } = (
          window as unknown as {
            ladles: {
              scene: {
                actors: Map<string, Spot>
                events: { on: (what: string, then: () => void) => void }
              }
            }
          }
        ).ladles
        const last = new Map<string, Spot>()
        const found: string[] = []
        scene.events.on("postupdate", () => {
          const clock = document.querySelector("[data-clock]")?.textContent
          for (const [id, { x, y }] of scene.actors) {
            const was = last.get(id)
            // Under the water she isn't seen, and comes up from there.
            const seen = was && was.y < 190
            if (seen && Math.hypot(x - was.x, y - was.y) > 16)
              found.push(`${clock} ${id}`)
            last.set(id, { x, y })
          }
          if (clock === until) resolve(found)
        })
      }),
    "21:28",
  )
  expect(jumps).toEqual([])
})

test("the view goes back to the story after a look around", async ({
  page,
}) => {
  type Game = {
    ladles: {
      scene: {
        position: (id: string) => { x: number; y: number }
        project: (x: number, y: number) => { x: number }
        view: { pan: number | null }
      }
      story: { moves: { asks: (kind: string) => boolean } }
    }
  }
  const asks = (kind: string) =>
    page.waitForFunction(
      (what) =>
        (window as unknown as Game).ladles?.story.moves.asks(what) ?? false,
      kind,
    )
  const pan = () =>
    page.evaluate(() => (window as unknown as Game).ladles.scene.view.pan)
  /** Pulls the scene to the right, to see what is to the left. */
  const pull = async () => {
    const box = (await page.locator("[data-touch]").boundingBox())!
    const y = box.y + box.height * 0.4
    await page.mouse.move(box.x + box.width * 0.2, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.8, y, { steps: 5 })
  }

  // While Tommy walks in, before he says his first line.
  await page.goto("/?from=19:00")
  await page.waitForFunction(
    () => !!(window as unknown as Game).ladles?.scene.position("tommy"),
  )
  await pull()
  expect(await pan()).not.toBeNull()
  // Still held when he speaks.
  await expect(page.locator("[data-text]")).toContainText("God afton")
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scene } = (window as unknown as Game).ladles
        const { x, y } = scene.position("tommy")
        return Math.abs(scene.project(x, y).x - 0.5)
      }),
    )
    .toBeLessThan(0.3)
  await page.mouse.up()
  expect(await pan()).toBeNull()

  // While the story waits for the player, the view stays where they put it.
  await page.goto("/?from=22:00")
  await asks("task")
  await pull()
  await page.mouse.up()
  const put = await pan()
  expect(put).not.toBeNull()
  await page.waitForTimeout(500)
  expect(await pan()).toBe(put)
})

type Seen = {
  ladles: {
    scene: {
      position(id: string): { x: number; y: number }
      project(x: number, y: number): { x: number; y: number }
      sightAt(id: string): { x: number; y: number }
      sights: string[]
    }
  }
}

/** Whom the scene marks as someone to look at. */
const sights = (page: Page) =>
  page.evaluate(() => (window as unknown as Seen).ladles.scene.sights)

/** Taps someone, or the mark over them. */
const tapOnWho = async (page: Page, id: string, mark = false) => {
  const spot = await page.evaluate(
    ([who, marked]) => {
      const { scene } = (window as unknown as Seen).ladles
      const { x, y } = marked ? scene.sightAt(who) : scene.position(who)
      const point = scene.project(x, marked ? y : y - 10)
      const box = document
        .querySelector("#ladles-game canvas")!
        .getBoundingClientRect()
      return {
        x: box.left + point.x * box.width,
        y: box.top + point.y * box.height,
      }
    },
    [id, mark] as const,
  )
  await page.mouse.click(spot.x, spot.y)
}

test("looking around is taught once, when the night has begun", async ({
  page,
}) => {
  await page.goto("/?from=ch1")
  const dialog = page.locator("[data-dialog]")
  const task = page.locator("[data-task]")
  const toast = page.locator("[data-toast]")
  await tapOn(page, "[data-dialog]")
  expect(await sights(page)).toEqual([])

  await tapOn(page, "[data-done]")
  await expect(dialog).toBeHidden()
  await expect(task).toContainText("När ingen pratar")
  await expect(task.locator(".icon-look")).toBeVisible()
  // Nothing else asks for attention while it is taught.
  await expect(toast).toBeHidden()
  await expect.poll(async () => (await sights(page)).length).toBe(1)
  const [who = ""] = await sights(page)

  // The mark can be tapped too. After that there are no more of them.
  await page.waitForTimeout(1_500)
  await tapOnWho(page, who, true)
  await expect(dialog).toBeVisible()
  expect((await saved(page)).moves).toMatch(new RegExp(`:${who}$`))
  await tapOn(page, "[data-done]")
  await expect(task).toBeEmpty()
  expect(await sights(page)).toEqual([])

  await page.waitForTimeout(1_500)
  await tapOnWho(page, "pertti")
  await expect(dialog).toBeVisible()
  expect((await saved(page)).moves).toMatch(/:pertti$/)
})

test("the start of the evening is not interrupted by a lesson", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=17:50&speed=6")
  await playOn(page, "[data-text]:has-text('armbågen först')")
  expect(await sights(page)).toEqual([])
  await playOn(page, "[data-clock]:has-text('19:00')")
  await expect(page.locator("[data-done]")).toHaveCount(0)
})

/** Whose heads are under the card that says what was found. */
const hiddenHeads = (page: Page) =>
  page.evaluate(() => {
    const { scene } = (
      window as unknown as {
        ladles: {
          story: {
            scene: {
              actors: Map<string, unknown>
              anchor(id: string): { x: number; y: number }
              project(x: number, y: number): { x: number; y: number }
            }
          }
        }
      }
    ).ladles.story
    const set = document
      .querySelector("#ladles-game canvas")!
      .getBoundingClientRect()
    const card = document.querySelector("[data-toast]")!.getBoundingClientRect()
    return [...scene.actors.keys()].flatMap((who) => {
      // From the top of the head to the chin.
      const above = scene.anchor(who)
      const top = scene.project(above.x, above.y + 5)
      const x = set.left + top.x * set.width
      const y = set.top + top.y * set.height
      return x > card.left - 8 &&
        x < card.right + 8 &&
        y < card.bottom &&
        y + 20 > card.top
        ? [who]
        : []
    })
  })

/** Where the view is on its way to, and who it has moved in on. */
const viewOf = (page: Page) =>
  page.evaluate(() => {
    const { scene } = (
      window as unknown as {
        ladles: {
          scene: {
            cameras: { main: { scrollX: number; width: number } }
            closeUp: string | null
            position(id: string): { x: number } | null
          }
        }
      }
    ).ladles
    const { scrollX, width } = scene.cameras.main
    return {
      fromKeeper: Math.abs(scrollX + width / 2 - scene.position("keeper")!.x),
      on: scene.closeUp,
    }
  })

test("the view stays on those who talk while something is told in between", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=21:00&speed=4")
  await playOn(page, "[data-text]:has-text('Bullberg tittar i taket')")
  await playOn(page, "[data-text]:has-text('En badmästare ser allt')")
  for (let looks = 0; looks < 8; looks++) {
    expect((await viewOf(page)).on).toBe("kullberg")
    await page.waitForTimeout(150)
  }
})

test("the light on the deck is in the middle of those who talk", async ({
  page,
}) => {
  await page.goto("/?from=ch5")
  await skipTo(page, '[data-text]:has-text("Säg vad du tror om mig")')
  await expect(page.locator("[data-dark]")).toHaveAttribute("data-dark", "lamp")
  const light = () =>
    page.evaluate(() => {
      const { scene } = (
        window as unknown as {
          ladles: {
            scene: {
              position(id: string): { x: number; y: number }
              project(x: number, y: number): { x: number; y: number }
            }
          }
        }
      ).ladles
      const at = (id: string) => {
        const { x, y } = scene.position(id)
        return scene.project(x, y).x * 100
      }
      const { style } = document.querySelector<HTMLElement>("[data-dark]")!
      const x = parseFloat(style.getPropertyValue("--lx"))
      return {
        offPair: Math.abs(x - (at("keeper") + at("agda")) / 2),
        offScreen: Math.abs(x - 50),
      }
    })
  await expect.poll(async () => (await light()).offScreen).toBeLessThan(1)
  expect((await light()).offPair).toBeLessThan(1)
})

/** Whether something lies over the face of whoever is seen up close. */
const hidesFace = (page: Page, selector: string) =>
  page.evaluate((over) => {
    const { scene } = (
      window as unknown as {
        ladles: {
          scene: {
            anchor(id: string): { x: number; y: number }
            closeUp: string
            project(x: number, y: number): { x: number; y: number }
          }
        }
      }
    ).ladles
    const above = scene.anchor(scene.closeUp || "kallfors")
    const [top, chin] = [5, 16].map((y) => scene.project(above.x, above.y + y))
    const set = document
      .querySelector("#ladles-game canvas")!
      .getBoundingClientRect()
    const card = document.querySelector(over)!.getBoundingClientRect()
    const x = set.left + top!.x * set.width
    return (
      x > card.left - 10 &&
      x < card.right + 10 &&
      set.top + top!.y * set.height < card.bottom &&
      set.top + chin!.y * set.height > card.top
    )
  }, selector)

test("nothing lies over the face of whoever is being questioned", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "it is only narrow on a phone")
  for (const size of [
    { height: 375, width: 667 },
    { height: 568, width: 320 },
  ]) {
    await page.setViewportSize(size)
    await page.goto("/?from=dawn")
    const task = "[data-task][data-kind='question']"
    await skipTo(page, task)
    // The view is on its way to whoever speaks.
    await page.waitForTimeout(2000)
    expect(await hidesFace(page, task), `at ${size.width}`).toBe(false)
  }
})

test("nobody is in the sauna at nine without having come in", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  const inside = () =>
    page.evaluate(() => {
      const { scene } = (
        window as unknown as {
          ladles: { scene: { actors: Map<string, unknown> } }
        }
      ).ladles
      return ["kullberg", "pertti", "vivi"].filter((id) => scene.actors.has(id))
    })
  await page.goto("/?from=21:00&speed=4")
  await playOn(page, "[data-task]:has-text('Lägg in mer ved')")
  expect(await inside()).toEqual([])
  await playOn(page, "[data-text]:has-text('Just dig ville jag prata med')")
  expect(await inside()).toEqual(["kullberg"])
  await playOn(page, "[data-text]:has-text('På klubben där jag sjunger')")
  expect(await inside()).toEqual(["kullberg", "vivi"])
  await playOn(page, "[data-text]:has-text('Släpp inte in någon')")
  expect(await inside()).toEqual(["kullberg", "pertti", "vivi"])
})

test("the dark goes on at a tap when it is played back", async ({ page }) => {
  await page.goto("/?from=ch6")
  const heard = page.locator(".caption:not(.is-gone)")
  await skipTo(page, ".caption:has-text('21:31')")
  await page.locator("[data-dark]").click({ force: true })
  // Otherwise each of them is there for at least a second and a half.
  await expect(heard).toContainText("21:32", { timeout: 1_000 })
  await page.keyboard.press("Space")
  await expect(heard).toContainText("21:33", { timeout: 1_000 })
})

test("what is found does not hide who gave it", async ({ page }, info) => {
  // The scene is played once for each size.
  test.slow()
  const sizes =
    info.project.name === "phone"
      ? [null, { height: 664, width: 390 }, { height: 568, width: 320 }]
      : [null]
  for (const size of sizes) {
    if (size) await page.setViewportSize(size)
    await page.goto("/?from=21:00&speed=4")
    const toast = page.locator("[data-toast]")
    await playOn(page, "[data-toast]:has-text('finsk')")
    await expect(toast).toBeVisible()
    await page.waitForTimeout(600)
    expect(await hiddenHeads(page), JSON.stringify(size)).toEqual([])
  }
})

test("Pertti's words are explained, and only counted out when he says a lot", async ({
  page,
}) => {
  await page.goto("/?from=21:00&speed=4")
  const count = page.locator("[data-pertti]")
  await playOn(page, "[data-text]:has-text('Släpp inte in någon')")
  await expect(count).toHaveText("Pertti: 6 ord i kväll")
  await playOn(page, "[data-text]:has-text('fyra ord om dagen')")
  await expect(count).toBeHidden()
  // A word or two is how he always talks, so there is nothing to point out.
  await page.goto("/?from=ch1&speed=4")
  await skipTo(page, "[data-text]:has-text('Han räknade rätt')")
  await expect(count).toBeHidden()
})

test("a no to the guests is a no, and they remember it", async ({ page }) => {
  await page.goto("/?from=21:00&speed=4")
  await playOn(page, "[data-choice]:has-text('Nyckelskåpet ska vara låst')")
  await page.getByRole("button", { name: "Nyckelskåpet ska" }).click()
  await playOn(page, "[data-choice]:has-text('bara en beundrare')")
  await page.getByRole("button", { name: "bara en beundrare" }).click()
  await playOn(page, "[data-choice]:has-text('Vad ska ni göra')")
  await page.getByRole("button", { name: "Vad ska ni göra" }).click()
  await playOn(page, "[data-text]:has-text('Han stoppar undan')")
  const kept = await page.evaluate(() => {
    const { story } = (
      window as unknown as {
        ladles: { story: { book: string[]; flags: Record<string, number> } }
      }
    ).ladles
    return { book: story.book, flags: story.flags }
  })
  expect(kept.flags).toMatchObject({
    poem: 2,
    refusedKullberg: 1,
    refusedPertti: 1,
  })
  expect(kept.book).not.toContain("kronor")
  expect(kept.book).not.toContain("mark")
})

test("a tap takes the clock on to when the light comes back", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=21:45&speed=0.2")
  await playOn(page, "[data-text]:has-text('Ljusen tänds')")
  const clock = page.locator("[data-clock]")
  // Left alone, it takes ten seconds at this speed.
  await expect(async () => {
    await page.locator("[data-touch]").click({ position: { x: 200, y: 150 } })
    await expect(clock).toHaveText("21:50", { timeout: 300 })
  }).toPass({ intervals: [100], timeout: 6000 })
})

test("the first chapter begins as soon as the body has been found", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=22:10&speed=4")
  await playOn(page, ".title-card")
  await expect(page.locator(".title-card")).toContainText("Kapitel I")
})

/** What was done, without when. */
const kinds = (moves = "") => moves.split(" ").map((move) => move.slice(0, 4))

const lineOf = (page: Page) => page.locator("[data-text]").textContent()

/** Opens the menu and does something in it, and closes it again. */
const inMenu = async (page: Page, act: () => Promise<void>) => {
  await page.getByRole("button", { name: "Meny" }).click()
  await act()
  await page.locator("[data-drawer] [data-close]").click()
}

test("the text can come at once, and the choice is kept", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  const instant = page
    .getByRole("group", { name: "Textens fart" })
    .getByRole("button", { name: "Direkt" })
  await inMenu(page, () => instant.click())
  await page.reload()
  await page.locator("[data-dialog]").waitFor({ state: "attached" })
  await page.evaluate(() => {
    const times: number[] = []
    ;(window as unknown as { typed: number[] }).typed = times
    const dialog = document.querySelector("[data-dialog]")!
    let from = 0
    new MutationObserver(() => {
      if (!dialog.classList.contains("is-typing")) {
        if (from) times.push(performance.now() - from)
        from = 0
      } else from ||= performance.now()
    }).observe(dialog, { attributeFilter: ["class"], attributes: true })
  })
  await page.locator(".title-card").click()
  const times = () =>
    page.evaluate(() => (window as unknown as { typed: number[] }).typed)
  await expect.poll(async () => (await times()).length).toBeGreaterThan(0)
  expect((await times())[0]).toBeLessThan(300)
})

test("lines go on by themselves, but not behind the menu", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-dialog]")).toBeVisible()
  await page.getByRole("button", { name: "Meny" }).click()
  await page.getByRole("button", { name: /Bläddra av sig själv/ }).click()
  const taps = async () => (await saved(page)).moves!.match(/\bt/g)?.length ?? 0
  await page.waitForTimeout(7000)
  expect(await taps()).toBe(0)
  await page.locator("[data-drawer] [data-close]").click()
  await expect.poll(taps, { timeout: 20_000 }).toBeGreaterThan(0)
})

test("what has been seen can be skipped, up to what is new", async ({
  page,
}) => {
  const rush = page.locator("[data-rush]")
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-dialog]")).toBeVisible()
  await expect(rush).toBeHidden()
  await tapOn(page, "[data-task]:not(:empty)")
  const { moves } = await saved(page)

  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-dialog]")).toBeVisible()
  // Only those who ask for it in the menu get the button.
  const choose = async (state: string) => {
    await page.getByRole("button", { name: "Meny" }).click()
    const button = page.locator("[data-skips]")
    await button.click()
    await expect(button.locator("b")).toHaveText(state)
    await page.locator("[data-drawer] [data-close]").click()
  }
  await expect(rush).toBeHidden()
  await choose("på")
  await expect(rush).toBeVisible()
  await choose("av")
  await expect(rush).toBeHidden()
  await choose("på")
  // It is remembered the next time.
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await expect(rush).toHaveText(/Spola fram/)
  // A tap stops it, and does nothing else. Both at once, before it is through.
  const label = await page.evaluate(() => {
    const button = document.querySelector<HTMLElement>("[data-rush]")!
    button.click()
    const { textContent } = button
    document.querySelector<HTMLElement>("[data-dialog]")!.click()
    return textContent
  })
  expect(label).toBe("Stanna")
  await expect(rush).toHaveText(/Spola fram/)
  await expect(page.locator(".is-typing")).toHaveCount(0)
  const line = await lineOf(page)
  await page.waitForTimeout(600)
  expect(await lineOf(page)).toBe(line)
  await rush.click()
  // It does what there is only one way to do, and stops at what is new.
  await expect(page.locator("[data-dialog]")).toBeHidden()
  await expect(page.locator("[data-dialog]")).toBeVisible()
  await expect(rush).toBeHidden()
  const made = kinds((await saved(page)).moves)
  expect(made.slice(0, -1)).toEqual(kinds(moves))
  expect(made.at(-1)).toMatch(/^w/)
})

test("the menu leads to the start screen and to a new night", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch3")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-dialog]")).toBeVisible()
  await page.getByRole("button", { name: "Meny" }).click()
  await page.getByRole("button", { name: /Till startsidan/ }).click()
  await goOn(page, /Fortsätt: Kapitel III/)
  await expect(page.locator("[data-dialog]")).toBeVisible()
  await page.getByRole("button", { name: "Meny" }).click()
  await page.getByRole("button", { name: "Börja från början" }).click()
  await page.getByRole("button", { name: "Avbryt" }).click()
  expect((await saved(page)).chapter).toBe("ch3")
  await page.getByRole("button", { name: "Meny" }).click()
  await page.getByRole("button", { name: "Börja från början" }).click()
  await page.getByRole("button", { name: "Börja om" }).click()
  await expect(page.locator('.start[data-kind="cover"]')).toBeVisible()
})
