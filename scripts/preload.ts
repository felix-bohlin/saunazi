import { readFileSync } from "node:fs"
import type { HtmlTagDescriptor, Plugin } from "vite"

/** The fonts on the start screen. */
const FONTS = [/\/jersey-20-latin-400-normal-/, /\/literata-latin-400-italic-/]

/** What the scene waits for before it shows anything. */
const PICTURES = ["sprites.png", "sprites.json", "faces.png"]

/** What Vite puts in the head. */
const STYLESHEET = /[ \t]*<link rel="stylesheet"[^>]*>\n?/g

/** What is shown until the game has loaded. */
const SPLASH = /<div id="splash"[\s\S]*?<\/div>\s*<\/div>\n/
const ICON = "/assets/icon-192.png"

/**
 * Shows the splash as soon as the page itself is here. Its picture comes with
 * the page, and the stylesheets come after it, since a page shows nothing until
 * those in its head have arrived. The game still waits for them, as scripts do.
 */
const splashFirst = (html: string) => {
  const styles = html.match(STYLESHEET)
  const splash = SPLASH.exec(html)?.[0]
  if (!styles || !splash?.includes(ICON))
    throw new Error("There is no splash to show before the stylesheets")
  const icon = readFileSync(`public${ICON}`, "base64")
  const shown = splash.replace(ICON, `data:image/png;base64,${icon}`)
  return html
    .replace(STYLESHEET, "")
    .replace(splash, () => shown + styles.join(""))
}

const link = (attrs: HtmlTagDescriptor["attrs"]): HtmlTagDescriptor => ({
  attrs,
  injectTo: "head",
  tag: "link",
})

/**
 * Has the page ask at once for what the start screen needs. Otherwise the
 * browser learns of each part only once the one before it has arrived.
 */
export const preload = (picturesId: string): Plugin => ({
  name: "preload",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler(html, { bundle = {}, filename }) {
      if (!filename.endsWith("index.html")) return html
      const chunks = Object.values(bundle).filter(
        ({ type }) => type === "chunk",
      )
      const game = chunks.find(
        (chunk) =>
          chunk.type === "chunk" && chunk.facadeModuleId?.endsWith("/main.ts"),
      )
      if (game?.type !== "chunk") throw new Error("There is no game to preload")
      const fonts = FONTS.map((font) => {
        const found = Object.keys(bundle).find(
          (name) => font.test(name) && name.endsWith(".woff2"),
        )
        if (!found) throw new Error(`There is no font like ${font} to preload`)
        return found
      })
      const tags = [
        ...[game.fileName, ...game.imports].map((name) =>
          link({ crossorigin: true, href: `/${name}`, rel: "modulepreload" }),
        ),
        ...fonts.map((name) =>
          link({
            as: "font",
            crossorigin: true,
            href: `/${name}`,
            rel: "preload",
            type: "font/woff2",
          }),
        ),
        ...PICTURES.map((name) =>
          link({
            href: `/assets/${name}?v=${picturesId}`,
            rel: "preload",
            ...(name.endsWith(".json")
              ? { as: "fetch", crossorigin: true }
              : { as: "image" }),
          }),
        ),
      ]
      return { html: splashFirst(html), tags }
    },
  },
})
