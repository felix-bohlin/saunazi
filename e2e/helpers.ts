import type { Page } from "@playwright/test"

export type Snapshot = {
  anticsStopped: number
  ended: string | null
  logs: number
  mode: string
  throws: number
  windup: { id: number; seated: boolean; x: number } | null
}

export const snapshot = (page: Page) =>
  page.evaluate((): Snapshot => {
    const app = (
      window as unknown as {
        saunazi?: { mode: string; session: { state: unknown } | null }
      }
    ).saunazi
    if (!app?.session)
      return {
        anticsStopped: 0,
        ended: null,
        logs: 0,
        mode: app?.mode ?? "loading",
        throws: 0,
        windup: null,
      }
    const s = app.session.state as {
      ended: string | null
      nazis: { id: number; seat: number | null; state: string; x: number }[]
      stats: { anticsStopped: number; logs: number; throws: number }
    }
    const nazi = s.nazis.find((candidate) => candidate.state === "windup")
    return {
      anticsStopped: s.stats.anticsStopped,
      ended: s.ended,
      logs: s.stats.logs,
      mode: app.mode,
      throws: s.stats.throws,
      windup: nazi
        ? { id: nazi.id, seated: nazi.seat !== null, x: nazi.x }
        : null,
    }
  })

export const tapGame = async (page: Page, x: number, y: number) => {
  const box = await page.locator("#game canvas").boundingBox()
  if (!box) throw new Error("no canvas")
  const point = {
    x: box.x + (x / 384) * box.width,
    y: box.y + (y / 216) * box.height,
  }
  const touch = await page.evaluate(
    () => matchMedia("(pointer: coarse)").matches,
  )
  if (touch) await page.touchscreen.tap(point.x, point.y)
  else await page.mouse.click(point.x, point.y)
}
