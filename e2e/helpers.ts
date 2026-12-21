import type { Page } from "@playwright/test"

export type Snapshot = {
  allies: { cooldown: number; kind: string }[]
  anticsStopped: number
  ended: string | null
  logs: number
  mode: string
  night: number | null
  throws: number
  windup: { id: number; seated: boolean; x: number } | null
}

export const snapshot = (page: Page) =>
  page.evaluate((): Snapshot => {
    const app = (
      window as unknown as {
        saunazi?: {
          mode: string
          session: { night: { id: number }; state: unknown } | null
        }
      }
    ).saunazi
    if (!app?.session)
      return {
        allies: [],
        anticsStopped: 0,
        ended: null,
        logs: 0,
        mode: app?.mode ?? "loading",
        night: null,
        throws: 0,
        windup: null,
      }
    const s = app.session.state as {
      allies: { cooldown: number; kind: string }[]
      ended: string | null
      nazis: { id: number; seat: number | null; state: string; x: number }[]
      stats: { anticsStopped: number; logs: number; throws: number }
    }
    const nazi = s.nazis.find((candidate) => candidate.state === "windup")
    return {
      allies: s.allies.map(({ cooldown, kind }) => ({ cooldown, kind })),
      anticsStopped: s.stats.anticsStopped,
      ended: s.ended,
      logs: s.stats.logs,
      mode: app.mode,
      night: app.session.night.id,
      throws: s.stats.throws,
      windup: nazi
        ? { id: nazi.id, seated: nazi.seat !== null, x: nazi.x }
        : null,
    }
  })

export const tapGame = async (page: Page, x: number, y: number) => {
  const box = await page.locator("#game canvas").boundingBox()
  if (!box) throw new Error("no canvas")
  const view = await page.evaluate(() => {
    const camera = (
      window as unknown as {
        saunazi: {
          game: {
            scene: {
              getScene: (key: string) => {
                cameras: {
                  main: {
                    height: number
                    scrollX: number
                    scrollY: number
                    width: number
                  }
                }
              }
            }
          }
        }
      }
    ).saunazi.game.scene.getScene("night").cameras.main
    return {
      height: camera.height,
      left: camera.scrollX,
      top: camera.scrollY,
      width: camera.width,
    }
  })
  const point = {
    x: box.x + ((x - view.left) / view.width) * box.width,
    y: box.y + ((y - view.top) / view.height) * box.height,
  }
  const touch = await page.evaluate(
    () => matchMedia("(pointer: coarse)").matches,
  )
  if (touch) await page.touchscreen.tap(point.x, point.y)
  else await page.mouse.click(point.x, point.y)
}
