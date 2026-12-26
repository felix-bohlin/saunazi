import { expect, test, type Page } from "@playwright/test"

/** The sounds are listened to without the key, since nothing is fetched. */
const listen = async (page: Page) => {
  await page.goto("/dev")
  await page.getByRole("button", { name: "Listen" }).click()
  await expect(page.getByText("Measured as they are")).toBeVisible({
    timeout: 45_000,
  })
}

/** A third of a second of one note, as a file a phone could have recorded. */
const note = () => {
  const rate = 22_050
  const count = Math.round(rate * 0.3)
  const file = Buffer.alloc(44 + count * 2)
  file.write("RIFF", 0)
  file.writeUInt32LE(36 + count * 2, 4)
  file.write("WAVEfmt ", 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(1, 22)
  file.writeUInt32LE(rate, 24)
  file.writeUInt32LE(rate * 2, 28)
  file.writeUInt16LE(2, 32)
  file.writeUInt16LE(16, 34)
  file.write("data", 36)
  file.writeUInt32LE(count * 2, 40)
  for (let index = 0; index < count; index++)
    file.writeInt16LE(
      Math.round(8000 * Math.sin((2 * Math.PI * 440 * index) / rate)),
      44 + index * 2,
    )
  return file
}

test("every sound is heard, and none is too loud or goes on too long", async ({
  page,
}) => {
  await listen(page)
  const sounds = await page
    .locator(".sound")
    .evaluateAll((rows) =>
      rows.map((row) => ({ ...(row as HTMLElement).dataset })),
    )
  expect(sounds.length).toBeGreaterThan(40)
  for (const { loud, peak, seconds, sound } of sounds) {
    // Louder than a phone's own hiss, and well under where it distorts.
    expect(Number(loud), sound).toBeGreaterThan(-45)
    expect(Number(loud), sound).toBeLessThan(-12)
    expect(Number(peak), sound).toBeLessThan(0.7)
    expect(Number(seconds), sound).toBeLessThan(4)
  }
})

test("a recording can be tried in the place of a sound that is made", async ({
  page,
}) => {
  await listen(page)
  const row = page.locator('.sound[data-sound="schhh"]')
  await row
    .locator("input[type=file]")
    .setInputFiles({ buffer: note(), mimeType: "audio/wav", name: "note.wav" })
  await expect(row.locator(".value")).toHaveText(
    /^recording, -\d+ dB · 0\.[3-5] s$/,
  )
  await row.getByRole("button", { name: "Recording" }).click()
  await row.getByRole("button", { name: "Remove" }).click()
  await expect(row.locator(".value")).toHaveText(/^-\d+ dB · \d\.\d s$/)
})

test("the band arrives, and can be sent away", async ({ page }) => {
  await listen(page)
  await expect(page.getByText("The band is here.")).toBeVisible()
  await page.getByText("Played by the band").click()
  await expect(
    page.getByText("The band is sent away, so the synth plays."),
  ).toBeVisible()
})

test("what is far off is fainter than what is here", async ({ page }) => {
  await listen(page)
  const loud = () =>
    page
      .locator(".sound")
      .evaluateAll((rows) =>
        rows.map((row) => Number((row as HTMLElement).dataset["loud"])),
      )
  const here = await loud()
  await page.getByText("Far off", { exact: true }).click()
  await expect(page.getByText("Measuring")).toBeVisible()
  await expect(page.getByText("Measured as they are")).toBeVisible({
    timeout: 45_000,
  })
  const far = await loud()
  // Noise is not the same twice, so a decibel either way says nothing.
  for (const [index, was] of here.entries())
    expect(far[index]).toBeLessThan(was + 1)
  expect(
    far.filter((now, index) => now < (here[index] ?? 0) - 2).length,
  ).toBeGreaterThan(20)
})

test("a knock, a clog and a thud are recordings of wood", async ({ page }) => {
  await listen(page)
  for (const name of ["rap", "clog", "thud"]) {
    const row = page.locator(`.sound[data-sound="${name}"]`)
    await expect(row.locator(".value")).toHaveText(/^recording, /, {
      timeout: 45_000,
    })
    // It can be heard next to what the synth made of it.
    await expect(row.getByRole("button", { name: "Recording" })).toBeVisible()
  }
  // Water is still made, until someone records it.
  await expect(
    page.locator('.sound[data-sound="schhh"] .value'),
  ).not.toHaveText(/recording/)
})
