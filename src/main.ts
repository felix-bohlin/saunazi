import "@fontsource/pixelify-sans/400.css"
import "@fontsource/pixelify-sans/700.css"
import "opui-css/css/imports.css"
import "./styles/theme.css"
import "./styles/game.css"
import { App } from "./app.ts"
import { initLanguage } from "./i18n/index.ts"

const params = new URLSearchParams(location.search)
const number = (name: string) => {
  const value = params.get(name)
  return value === null || value === "" || Number.isNaN(Number(value))
    ? null
    : Number(value)
}

initLanguage()
const root = document.getElementById("app")
if (root) {
  const app = new App(root, {
    auto: params.has("auto"),
    night: number("night"),
    seed: number("seed"),
    speed: Math.min(8, Math.max(0.25, number("speed") ?? 1)),
  })
  Object.assign(window, { saunazi: app })
}
