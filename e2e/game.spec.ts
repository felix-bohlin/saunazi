import { expect, test } from "@playwright/test"
import { parseLog, replayLog } from "../src/game/log.ts"
import { snapshot, tapGame } from "./helpers.ts"

test("starts shift 1 from the title and feeds the stove", async ({ page }) => {
  await page.goto("/")
  const play = page.getByRole("button", { name: /Play shift 1|Spela pass 1/ })
  await expect(play).toBeVisible()
  await play.click()
  await expect.poll(async () => (await snapshot(page)).mode).toBe("playing")
  await tapGame(page, 60, 135)
  await expect
    .poll(async () => (await snapshot(page)).logs, { timeout: 8000 })
    .toBeGreaterThan(0)
  await tapGame(page, 80, 140)
  await expect
    .poll(async () => (await snapshot(page)).throws, { timeout: 8000 })
    .toBeGreaterThan(0)
})

test("a tap during the tell stops the towel snap", async ({ page }) => {
  await page.goto("/?night=4&seed=3&speed=3")
  await expect
    .poll(async () => (await snapshot(page)).windup, {
      intervals: [100],
      timeout: 40_000,
    })
    .not.toBeNull()
  const { windup } = await snapshot(page)
  if (!windup) throw new Error("no windup")
  await tapGame(page, windup.x, windup.seated ? 130 : 140)
  await expect
    .poll(async () => (await snapshot(page)).anticsStopped, { timeout: 8000 })
    .toBeGreaterThan(0)
})

test("an ally button calls in Pertti", async ({ page }) => {
  await page.goto("/?night=5&seed=3&speed=4")
  const pertti = page.getByRole("button", { name: /Pertti/ })
  await expect(pertti).toBeDisabled()
  await expect(pertti).toBeEnabled({ timeout: 15_000 })
  await pertti.click()
  await expect
    .poll(async () => (await snapshot(page)).allies[0]?.cooldown ?? 0)
    .toBeGreaterThan(0)
  await expect(pertti).toBeDisabled()
})

test("the shift list starts unlocked shifts only", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "saunazi.progress",
      JSON.stringify({ best: { 1: 1500 }, stars: { 1: 2 } }),
    ),
  )
  await page.goto("/")
  await page.getByRole("button", { name: /^(Shifts|Pass)$/ }).click()
  await expect(
    page.getByRole("button", { name: /^(Shift|Pass) 3$/ }),
  ).toBeDisabled()
  await page.getByRole("button", { name: /^(Shift|Pass) 2$/ }).click()
  await expect.poll(async () => (await snapshot(page)).night).toBe(2)
  expect((await snapshot(page)).mode).toBe("playing")
})

test("shows the results when the shift ends", async ({ page }) => {
  await page.goto("/?night=1&seed=2&auto&speed=8")
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible({ timeout: 45_000 })
  await expect(dialog.getByRole("meter")).toBeVisible()
  await expect(
    dialog.getByRole("button", { name: /Try again|Försök igen/ }),
  ).toBeVisible()
})

test("plays in portrait with the dock and a camera that follows trouble", async ({
  browser,
}, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "one portrait run is enough")
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { height: 844, width: 390 },
  })
  const page = await context.newPage()
  await page.goto("/?night=4&seed=3&speed=2")
  const dock = page.getByRole("group", { name: "Actions" })
  await expect(dock).toBeVisible()
  await dock.getByRole("button", { name: "Add log" }).tap()
  await expect
    .poll(async () => (await snapshot(page)).logs, { timeout: 8000 })
    .toBeGreaterThan(0)
  await tapGame(page, 60, 135)
  await expect
    .poll(async () => (await snapshot(page)).logs, { timeout: 8000 })
    .toBeGreaterThan(1)
  await expect
    .poll(async () => (await snapshot(page)).windup, {
      intervals: [100],
      timeout: 40_000,
    })
    .not.toBeNull()
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const app = (
            window as unknown as {
              saunazi: {
                game: {
                  scene: {
                    getScene: (key: string) => {
                      cameras: { main: { scrollX: number; width: number } }
                    }
                  }
                }
                session: { state: { nazis: { state: string; x: number }[] } }
              }
            }
          ).saunazi
          const camera = app.game.scene.getScene("night").cameras.main
          const nazi = app.session.state.nazis.find(
            (candidate) => candidate.state === "windup",
          )
          return (
            !nazi ||
            (nazi.x >= camera.scrollX &&
              nazi.x <= camera.scrollX + camera.width)
          )
        }),
      { intervals: [100], timeout: 3000 },
    )
    .toBe(true)
  await page.getByRole("button", { name: "Stop him!" }).tap({ force: true })
  await expect
    .poll(async () => (await snapshot(page)).anticsStopped, { timeout: 8000 })
    .toBeGreaterThan(0)
  await context.close()
})

test("copies a log that replays the night, also after a reload", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/?night=1&seed=7")
  await expect.poll(async () => (await snapshot(page)).mode).toBe("playing")
  await tapGame(page, 60, 135)
  await expect
    .poll(async () => (await snapshot(page)).logs, { timeout: 8000 })
    .toBeGreaterThan(0)
  await page.keyboard.press("Escape")
  const copy = page.getByRole("button", { name: /Copy debug|Kopiera felsök/ })
  await copy.click()
  await expect(
    page.getByRole("button", { name: /Copied!|Kopierad!/ }),
  ).toBeVisible()
  const text = await page.evaluate(() => navigator.clipboard.readText())
  const log = parseLog(text)
  expect(log.seed).toBe(7)
  expect(log.commands.map(([, command]) => command.type)).toEqual(["stove"])
  const result = replayLog(log)
  expect(result.driftedAt).toBeNull()
  expect(result.state.stats.logs).toBe(1)

  await page.goto("/")
  await copy.click()
  const again = await page.evaluate(() => navigator.clipboard.readText())
  expect(parseLog(again).commands).toEqual(log.commands)
})

test("continues an unfinished night after a reload", async ({ page }) => {
  await page.goto("/?night=1&seed=7")
  await expect.poll(async () => (await snapshot(page)).mode).toBe("playing")
  await tapGame(page, 60, 135)
  await expect
    .poll(async () => (await snapshot(page)).logs, { timeout: 8000 })
    .toBe(1)
  await page.keyboard.press("Escape")

  await page.goto("/")
  await page
    .getByRole("button", { name: /Continue shift 1|Fortsätt pass 1/ })
    .click()
  await expect(page.getByRole("dialog")).toBeVisible()
  expect(await snapshot(page)).toMatchObject({ logs: 1, mode: "paused" })
  await page.getByRole("button", { name: /Back to|Tillbaka/ }).click()
  await tapGame(page, 60, 135)
  await expect
    .poll(async () => (await snapshot(page)).logs, { timeout: 8000 })
    .toBe(2)
})

test("sound starts on the first tap and the switches are remembered", async ({
  page,
}) => {
  const audioState = () =>
    page.evaluate(
      () =>
        (window as unknown as { saunazi: { audio: { state: string } } }).saunazi
          .audio.state,
    )
  await page.goto("/")
  const music = page.getByRole("switch", { name: /^(Music|Musik)$/ })
  await expect(music).toBeChecked()
  expect(await audioState()).toBe("locked")
  await music.click()
  await expect(music).not.toBeChecked()
  await expect.poll(audioState).toBe("running")
  await page.reload()
  await expect(
    page.getByRole("switch", { name: /^(Music|Musik)$/ }),
  ).not.toBeChecked()
  await expect(
    page.getByRole("switch", { name: /Sound effects|Ljudeffekter/ }),
  ).toBeChecked()
})

test("posts a score after logging in on the results screen", async ({
  page,
}) => {
  test.setTimeout(90_000)
  const name = `e2e_${Math.random().toString(36).slice(2, 10)}`
  await page.goto("/?night=1&speed=8")
  const results = page.getByRole("dialog", { name: "Shift 1 is over" })
  await expect(results).toBeVisible({ timeout: 60_000 })
  await expect(results.getByText("Log in to post this score.")).toBeVisible()
  await results.getByRole("button", { name: "Log in" }).click()
  const auth = page.getByRole("dialog", { name: "Bastu account" })
  await auth.locator("label", { hasText: "New player" }).click()
  await auth.getByLabel("Username").fill(name)
  await auth.getByLabel("PIN", { exact: true }).fill("4821")
  await auth.getByRole("button", { name: "Create account" }).click()
  await expect(auth).toBeHidden()
  await expect(results.getByText(/on the leaderboard!/)).toBeVisible()
  await results.getByRole("button", { name: "Leaderboard" }).click()
  await expect(page.getByRole("row", { name: new RegExp(name) })).toBeVisible()
})

test("posts a score for a shift continued after a reload", async ({ page }) => {
  test.setTimeout(90_000)
  const name = `e2e_${Math.random().toString(36).slice(2, 10)}`
  await page.goto("/?night=1&speed=8")
  await expect.poll(async () => (await snapshot(page)).mode).toBe("playing")
  await page.waitForTimeout(2000)
  await page.keyboard.press("Escape")
  await page.goto("/?speed=8")
  await page.getByRole("button", { name: "Continue shift 1" }).click()
  await page.getByRole("button", { name: "Back to the steam" }).click()
  const results = page.getByRole("dialog", { name: "Shift 1 is over" })
  await expect(results).toBeVisible({ timeout: 60_000 })
  await results.getByRole("button", { name: "Log in" }).click()
  const auth = page.getByRole("dialog", { name: "Bastu account" })
  await auth.locator("label", { hasText: "New player" }).click()
  await auth.getByLabel("Username").fill(name)
  await auth.getByLabel("PIN", { exact: true }).fill("4821")
  await auth.getByRole("button", { name: "Create account" }).click()
  await expect(results.getByText(/on the leaderboard!/)).toBeVisible()
})
