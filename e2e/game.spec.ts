import { expect, test } from "@playwright/test"
import { parseLog, replayLog } from "../src/game/log.ts"
import { snapshot, tapGame } from "./helpers.ts"

test("starts night 1 from the title and feeds the stove", async ({ page }) => {
  await page.goto("/")
  const play = page.getByRole("button", { name: /Play night 1|Spela kväll 1/ })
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

test("shows the results when the night ends", async ({ page }) => {
  await page.goto("/?night=1&seed=2&auto&speed=8")
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible({ timeout: 45_000 })
  await expect(dialog.getByRole("meter")).toBeVisible()
  await expect(
    dialog.getByRole("button", { name: /Try again|Försök igen/ }),
  ).toBeVisible()
})

test("asks portrait phones to rotate", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { height: 844, width: 390 },
  })
  const page = await context.newPage()
  await page.goto("/")
  await expect(page.locator(".rotate")).toBeVisible()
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
    .getByRole("button", { name: /Continue night 1|Fortsätt kväll 1/ })
    .click()
  await expect(page.getByRole("dialog")).toBeVisible()
  expect(await snapshot(page)).toMatchObject({ logs: 1, mode: "paused" })
  await page.getByRole("button", { name: /Back to|Tillbaka/ }).click()
  await tapGame(page, 60, 135)
  await expect
    .poll(async () => (await snapshot(page)).logs, { timeout: 8000 })
    .toBe(2)
})
