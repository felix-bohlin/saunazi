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
  await expect(page.locator(".bar").nth(1)).toHaveText(/Chapter 1[1-9]/)
  await expect(
    page.getByRole("button", { name: "Copy for an LLM" }),
  ).toBeVisible()
  // The narrowest phones have the least room for it.
  await page.setViewportSize({ height: 640, width: 320 })
  for (const name of ["Overview", "Puzzles", "Notes", "Visits", "Tools"]) {
    await page.locator(".sections").getByText(name, { exact: true }).click()
    await expect(page.getByRole("radio", { name })).toBeChecked()
    await expect(page.locator(".view h2").first()).toBeVisible()
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    )
    expect(wide).toBeLessThanOrEqual(0)
  }
  // The sounds are a section of their own, which is reached from the tools.
  await page.getByRole("button", { name: "Listen" }).click()
  await expect(page.getByRole("radio", { name: "Tools" })).toBeChecked()
  await expect(page.locator('.sound[data-sound="schhh"]')).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0)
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
  await page.locator(".sections").getByText("Tools", { exact: true }).click()
  await expect(page.getByRole("button", { name: "Copy the key" })).toBeVisible()
})

test("whoever opens the dev page is not counted unless they ask", async ({
  page,
}) => {
  await page.goto("/dev")
  const counted = page.getByRole("switch", { name: "Count what I play here" })
  await expect(counted).not.toBeChecked()
  await page.goto("/")
  expect(
    await page.evaluate(() => localStorage.getItem("ladles-stats-off")),
  ).toBe("1")
  await page.goto("/dev")
  await counted.check()
  await page.reload()
  await expect(counted).toBeChecked()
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
