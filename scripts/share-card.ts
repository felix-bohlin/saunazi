import { chromium } from "@playwright/test"
import { serve } from "./serve.ts"

/** The picture shown with a link to the game: the start screen, less its buttons. */
const CARD = "public/preview.png"

// The title is larger than on the screen, since the card is mostly seen small.
// The dock keeps a little height, so that the sauna is not set on the very edge.
const STYLE = `
  .title-card p.game-logo { --size: 104px; }
  .start-title p:nth-child(2) { font-size: 22px !important; }
  .start-dock { height: 24px; padding: 0 !important; }
  .start-dock > * { display: none !important; }
  .start-dock::before { display: none; }
`

const { stop, url } = await serve("5199")
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    locale: "sv-SE",
    reducedMotion: "reduce",
    viewport: { height: 630, width: 1200 },
  })
  await page.goto(url)
  await page.locator(".start-dock").waitFor()
  await page.addStyleTag({ content: STYLE })
  await page.locator("#splash").waitFor({ state: "detached" })
  // Long enough for the steam to rise from the stove.
  await page.waitForTimeout(4000)
  await page.screenshot({ path: CARD })
  console.log(`Wrote ${CARD}`)
} finally {
  await browser.close()
  stop()
}
