import { expect, test } from "@playwright/test"

test("the night plays from the first hour to the end card", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  test.setTimeout(240_000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  await page.goto("/?auto&speed=12&from=ch1")
  await expect(page.locator(".end-card")).toBeVisible({ timeout: 220_000 })
  await expect(page.locator(".end-card h1")).toHaveText("Tre skopor, inte fler")
  expect(errors).toEqual([])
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
  const resume = page.getByRole("button", { name: /Fortsätt: Kapitel III/ })
  await expect(resume).toBeVisible()
  await resume.click()
  await expect(page.locator(".title-card")).toContainText("Dikter")
  await expect(page.locator("[data-apron-count]")).toHaveText("2")
})

test("the apron copies a log that survives a reload", async ({
  context,
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "one device is enough")
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/?from=ch2")
  await page.locator(".title-card").click()
  await expect(page.locator("[data-text]")).toContainText("Klockan är tolv")
  const copied = async () => {
    await page.getByRole("button", { name: /Förklädet/ }).click()
    await page.getByRole("button", { name: "Kopiera logg" }).click()
    await expect(page.getByRole("button", { name: "Kopierad!" })).toBeVisible()
    return page.evaluate(() => navigator.clipboard.readText())
  }
  const log = await copied()
  expect(log).toContain('"chapter":"ch2"')
  expect(log).toContain('"waitingFor":"tap to continue"')
  expect(log).toContain("== ch2")
  expect(log).toContain("radio: Klockan är tolv.")

  await page.evaluate(() => setTimeout(() => Promise.reject(new Error("oj"))))
  await page.reload()
  await page.locator(".title-card").click()
  const again = await copied()
  expect(again).toContain("!! oj")
  expect(again.match(/== ch2/g)).toHaveLength(2)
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
