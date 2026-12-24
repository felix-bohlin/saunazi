import { expect, test, type Page } from "@playwright/test"

const KEY = "open-the-dev-page"

const openStatistics = async (page: Page) => {
  await page.goto("/dev")
  await page.getByLabel("Key").fill(KEY)
  await page.getByRole("button", { name: "Open", exact: true }).click()
  await expect(page.getByText("Visits", { exact: true }).first()).toBeVisible()
}

test("a night that is played shows up on the dev page", async ({ page }) => {
  await page.goto("/?from=ch1&auto&speed=12&stats")
  await page.waitForResponse(
    (answer) => answer.url().endsWith("/api/play") && answer.status() === 204,
    { timeout: 45_000 },
  )
  await openStatistics(page)
  await expect(page.locator(".bars > div").nth(1)).toHaveAttribute(
    "title",
    /Chapter 1: [1-9]/,
  )
  await expect(
    page.getByRole("button", { name: "Copy for an LLM" }),
  ).toBeEnabled()
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  )
  expect(wide).toBeLessThanOrEqual(0)
})

test("the dev page asks for the right key", async ({ page }) => {
  await page.goto("/dev")
  await page.getByLabel("Key").fill("wrong")
  await page.getByRole("button", { name: "Open", exact: true }).click()
  await expect(page.getByText("That is not the key.")).toBeVisible()
  // What was typed is still there, to look at and put right.
  const key = page.getByLabel("Key")
  await expect(key).toHaveValue("wrong")
  await page.getByRole("button", { name: "Show" }).click()
  await expect(key).toHaveAttribute("type", "text")
  await key.fill(` ${KEY} `)
  await page.getByRole("button", { name: "Open", exact: true }).click()
  await expect(page.getByRole("button", { name: "Copy the key" })).toBeVisible()
})

/** Puts the page away, which sends what has not been sent. */
const putAway = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true })
    document.dispatchEvent(new Event("visibilitychange"))
  })

test("a player can turn the statistics off", async ({ page }) => {
  const sent: string[] = []
  page.on("request", (request) => {
    if (request.url().endsWith("/api/play")) sent.push(request.postData() ?? "")
  })
  const share = page.locator("[data-counted]")
  const openMenu = async () => {
    await page.goto("/?from=ch1&stats")
    await page.locator(".title-card").click()
    await page.locator("[data-menu]").click()
    await page.getByText("Statistik", { exact: true }).click()
  }
  await openMenu()
  await expect(share).toHaveAttribute("aria-pressed", "true")
  await putAway(page)
  await expect.poll(() => sent.length).toBe(1)
  // The keeper's name is never told.
  expect(sent[0]).not.toContain("Saga")

  await openMenu()
  await share.click()
  await expect(share).toHaveAttribute("aria-pressed", "false")
  await putAway(page)
  await page.waitForTimeout(500)
  expect(sent).toHaveLength(1)
})
