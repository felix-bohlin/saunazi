import type { HtmlTagDescriptor, Plugin } from "vite"

/** The fonts on the start screen. */
const FONTS = [/\/jersey-20-latin-400-normal-/, /\/literata-latin-400-italic-/]

/** What the scene waits for before it shows anything. */
const PICTURES = ["sprites.png", "sprites.json", "faces.png"]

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
    handler(_, { bundle = {}, filename }) {
      if (!filename.endsWith("index.html")) return []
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
      return [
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
    },
  },
})
