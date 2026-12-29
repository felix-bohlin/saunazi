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
  const apron = page.getByRole("dialog", {
    name: "Var var alla när det var mörkt?",
  })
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

test("a new player can set the game up before the night", async ({ page }) => {
  await page.goto("/")
  const begin = page.getByRole("button", { exact: true, name: "Börja" })
  const setup = page.getByRole("dialog", { name: "Innan vi börjar" })
  await begin.click()
  await expect(setup).toBeVisible()
  const on = setup.getByRole("button", { name: "Fortsätt" })
  const root = page.locator("html")
  await setup.getByRole("button", { name: "Störst" }).click()
  await expect(root).toHaveClass(/is-largest/)
  await setup.getByRole("button", { name: "Lugn" }).click()
  await setup.getByRole("button", { name: "Mindre rörelse" }).click()
  await expect(root).toHaveClass(/is-still/)
  await expect(on).toBeInViewport({ ratio: 1 })
  await on.click()
  await expect(setup).toBeHidden()
  await expect(page.getByLabel("Vad heter du?")).toBeVisible()
  // It is kept, and what was picked is what the menu shows.
  await page.goto("/?from=ch2")
  await expect(root).toHaveClass(/is-largest/)
  await expect(root).toHaveClass(/is-still/)
  await page.locator(".title-card").click()
  await page.getByRole("button", { name: "Meny" }).click()
  for (const name of ["Störst", "Lugn", /Mindre rörelse/])
    await expect(page.getByRole("button", { name })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
})

test("the first settings fit on every screen", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.goto("/")
  await page.getByRole("button", { exact: true, name: "Börja" }).click()
  const setup = page.locator(".is-setup")
  for (const viewport of [
    { height: 844, width: 390 },
    { height: 390, width: 844 },
    { height: 568, width: 320 },
    { height: 320, width: 568 },
    { height: 720, width: 1280 },
  ])
    for (const size of ["small", "large", "largest"]) {
      await page.setViewportSize(viewport)
      await setup.locator(`[data-text-size="${size}"]`).click()
      await expect(setup.locator(".ui-primary")).toBeInViewport({ ratio: 1 })
      const cut = await setup
        .locator(".sheet-body, .menu-card, .menu-row, .menu-either, button")
        .evaluateAll((boxes) =>
          boxes
            .filter((box) => box.scrollWidth > box.clientWidth + 1)
            .map((box) => box.className || box.textContent),
        )
      expect(cut, `${size} at ${viewport.width}`).toEqual([])
      await setup.locator("[data-still]").scrollIntoViewIfNeeded()
      // It can be scrolled to a part of a pixel, which is not cut off.
      await expect(setup.locator("[data-still]")).toBeInViewport({
        ratio: 0.98,
      })
    }
})

test("sounds, bubbles and places follow the size of the text", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.setViewportSize({ height: 844, width: 390 })
  await page.goto("/?from=ch2&speed=6")
  // Until the picture with the places waits for an answer.
  await page.waitForFunction(
    () => {
      if (document.querySelector(".is-where .place")) return true
      const moves = (
        window as unknown as {
          ladles?: {
            story: { moves: { answer(kind: string, value?: string): void } }
          }
        }
      ).ladles?.story.moves
      if (!moves) return false
      for (const kind of ["title", "tap", "task", "done"]) moves.answer(kind)
      moves.answer("choice", "!")
      return false
    },
    null,
    { polling: 50, timeout: 40_000 },
  )
  await expect(page.locator(".is-where .place").first()).toBeVisible()
  const measured = await page.evaluate(() => {
    const { story } = (
      window as unknown as {
        ladles: {
          story: {
            bubble(who: string, text: string, ms: number): void
            caption(text: string, at: null, ms: number): Promise<void>
          }
        }
      }
    ).ladles
    void story.caption("[krasch]", null, 60_000)
    story.bubble("agda", "Jaha, du.", 60_000)
    const { classList } = document.documentElement
    const labels = [...document.querySelectorAll<HTMLElement>(".place > b")]
    const sizes = ["is-small", "is-large", "is-largest"].map((size) => {
      classList.remove("is-small", "is-largest")
      classList.add(size)
      return [".caption:not(.is-gone)", ".bubble", ".place > b"].map((each) =>
        parseFloat(getComputedStyle(document.querySelector(each)!).fontSize),
      )
    })
    const cut = labels
      .filter((label) => label.scrollWidth > label.clientWidth)
      .map(({ textContent }) => textContent)
    return { cut, sizes }
  })
  const [small, large, largest] = measured.sizes as [
    number[],
    number[],
    number[],
  ]
  for (const index of [0, 1, 2]) {
    expect(large[index]).toBeGreaterThan(small[index]! * 1.1)
    expect(largest[index]).toBeGreaterThan(large[index]! * 1.1)
  }
  expect(measured.cut).toEqual([])
})

test("whoever has played before goes straight on", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await page.addInitScript(() => localStorage.setItem("ladles-seen", "abc"))
  await page.goto("/")
  await page.getByRole("button", { exact: true, name: "Börja" }).click()
  await expect(page.getByLabel("Vad heter du?")).toBeVisible()
  await expect(page.locator(".is-setup")).toHaveCount(0)
})

test("a choice is told to whoever skips ahead to it", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  const choice = page.locator('[data-choice="0"]')
  await page.addInitScript(() =>
    localStorage.setItem("ladles-skips-ahead", "1"),
  )
  // Once chapter IV begins, all of chapter III has been seen.
  await page.goto("/?from=ch3&auto&speed=12")
  await expect(page.locator("[data-clock]")).toHaveText("02:00", {
    timeout: 60_000,
  })
  await page.goto("/?from=ch3")
  await page.locator(".title-card").click()
  await page.locator("[data-rush]").click()
  await expect(choice).toHaveText("Läs dikten högt.", { timeout: 30_000 })
  await expect(page.locator("[data-rush]")).toHaveText("Stanna")
  const line = await page.locator("[data-text]").textContent()
  await expect(told(page)).toContainText(line!)
  await expect(told(page)).toContainText(
    "Välj: Läs dikten högt. / Läs dikten tyst.",
  )
})
