import { t } from "./language.ts"

type InstallPrompt = Event & { prompt: () => Promise<unknown> }

let offer: InstallPrompt | null = null

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault()
  offer = event as InstallPrompt
})

const isApple = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1)

/** False once the game has been opened from the home screen. */
export const canInstall = () =>
  !matchMedia("(display-mode: standalone)").matches &&
  !matchMedia("(display-mode: fullscreen)").matches

/** Asks to put the game on the home screen. Gives how to, if it cannot ask. */
export const install = async () => {
  if (offer) {
    const { prompt } = offer
    await prompt.call(offer)
    offer = null
    return null
  }
  return isApple()
    ? t(
        "Tryck på dela-knappen i webbläsaren och välj ”Lägg till på hemskärmen”. Där börjar du en ny natt, för det du har spelat här följer inte med.",
      )
    : t(
        "Öppna webbläsarens meny och välj ”Installera” eller ”Lägg till på startskärmen”.",
      )
}
