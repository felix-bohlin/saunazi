import { expect, test, type Page } from "@playwright/test"

const told = (page: Page) => page.locator("[data-aloud]")
const focused = (page: Page) => page.locator(":focus")

/** Presses whatever has the focus until the story wants something else. */
const pressOn = async (page: Page, until: string) => {
  const goal = page.locator(until)
  await expect(async () => {
    if (await goal.isVisible()) return
    if (await page.locator(":is([data-on], .steam-wipe button):focus").count())
      await page.keyboard.press("Enter")
    await expect(goal).toBeVisible({ timeout: 100 })
  }).toPass({ intervals: [50], timeout: 30_000 })
}

test("what happens is told to a screen reader", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch2")
  await expect(told(page)).toContainText(/II/)
  await page.locator(".title-card").click()
  const name = page.locator("[data-name]")
  await expect(name).not.toBeEmpty()
  await expect(page.locator(".dialog.is-typing")).toHaveCount(0)
  const line = await page.locator("[data-text]").textContent()
  await expect(told(page)).toContainText(
    `${await name.textContent()}: ${line!}`,
  )
})

test("the night is played from button to button", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch2")
  const begin = page.locator(".title-card [data-on]")
  await expect(begin).toBeVisible()
  await begin.focus()
  await page.keyboard.press("Enter")
  await expect(page.locator(".dialog [data-on]")).toBeFocused()
  // The task and everyone there is to look at can be reached with Tab.
  await pressOn(page, "[data-ways] button >> nth=0")
  const ways = page.locator("[data-ways]")
  await expect(ways.locator("button").first()).toBeFocused()
  await expect(ways).toHaveCSS("clip-path", "none")
  const task = await page.locator("[data-task]").textContent()
  await expect(focused(page)).toHaveText(task!)
  await expect(told(page)).toContainText(task!)
  const look = ways.getByRole("button", { name: /Titta på/ }).first()
  await look.focus()
  await page.keyboard.press("Enter")
  await expect(ways.locator("button")).toHaveCount(0)
  await pressOn(page, "[data-ways] button >> nth=0")
  await ways.locator("button").first().focus()
  await page.keyboard.press("Enter")
  await expect(page.locator("[data-task]")).not.toHaveText(task!)
})

test("the apron takes the focus while it is open", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/?from=ch3")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-dialog]")).toBeVisible()
  await page.locator("[data-apron]").focus()
  await page.keyboard.press("Enter")
  const apron = page.getByRole("dialog", { name: "Förklädet" })
  await expect(apron).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(apron).toBeHidden()
  await expect(page.locator(".dialog [data-on]")).toBeFocused()
})

test("a cut-in does not flash white with reduced motion", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?from=ch2")
  await expect(page.locator(".title-card")).toBeVisible()
  const seen = await page.evaluate(async () => {
    const { story } = (window as any).ladles
    const cut = document.querySelector("[data-cutin]")!
    void story.cutIn()
    const colors = new Set<string>()
    while (!cut.hasAttribute("hidden")) {
      colors.add(getComputedStyle(cut).backgroundColor)
      await new Promise(requestAnimationFrame)
    }
    return [...colors]
  })
  expect(seen).toEqual(["rgba(5, 6, 12, 0.55)"])
})

test("two fingers zoom in, and move nothing else", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "only a phone is pinched")
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-text]")).toBeVisible()
  const client = await page.context().newCDPSession(page)
  await client.send("Input.synthesizePinchGesture", {
    scaleFactor: 2,
    x: 300,
    y: 120,
  })
  await expect
    .poll(() => page.evaluate(() => visualViewport!.scale))
    .toBeGreaterThan(1.5)
  const keyboard = await page
    .locator(".ladles")
    .evaluate((root) => root.style.getPropertyValue("--keyboard"))
  expect(["", "0px"]).toContain(keyboard)
})

test("the largest text fits on every screen", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.addInitScript(() =>
    localStorage.setItem("ladles-small-text", "largest"),
  )
  for (const viewport of [
    { height: 844, width: 390 },
    { height: 390, width: 844 },
    { height: 568, width: 320 },
    { height: 720, width: 1280 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto("/?from=ch2")
    await page.locator(".title-card").click()
    const text = page.locator("[data-text]")
    await expect(text).toBeVisible()
    const size = await text.evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize),
    )
    expect(size).toBeGreaterThanOrEqual(18.8)
    const out = await page
      .locator(".ladles-top > *, .dialog, .dialog-text, [data-task]")
      .evaluateAll((boxes) =>
        boxes
          .filter((box) => {
            const { left, right } = box.getBoundingClientRect()
            return left < 0 || right > innerWidth + 1
          })
          .map((box) => box.className),
      )
    expect(out).toEqual([])
  }
})
