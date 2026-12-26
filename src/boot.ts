import "@fontsource/literata/400.css"
import "@fontsource/literata/400-italic.css"
import "@fontsource/literata/700.css"
import "@fontsource/courier-prime/400.css"
import "@fontsource/courier-prime/400-italic.css"
import "opui-css/css/imports.css"
import "./theme.css"
import "./ladles.css"
import "./start.css"
import { language, learn } from "./language.ts"

/**
 * The game comes after its words, which only those who play in English have to
 * fetch. The page has asked for the game already (`scripts/preload.ts`).
 */
const boot = async () => {
  if (language === "en") learn((await import("./english/index.ts")).ENGLISH)
  await import("./main.ts")
}

void boot()
