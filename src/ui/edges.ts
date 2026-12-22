import type { NightScene } from "../game/night-scene.ts"
import { visible } from "../game/camera.ts"
import { t } from "../i18n/index.ts"
import type { NightState } from "../sim/types.ts"
import { html } from "./dom.ts"

const BODY_OFFSET = 10

export class Edges {
  readonly root: HTMLElement
  private buttons = new Map<number, HTMLButtonElement>()

  constructor(onIntervene: (naziId: number) => void) {
    this.root = html('<div class="edges layer"></div>')
    this.root.addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>(
        "[data-nazi]",
      )
      if (button) onIntervene(Number(button.dataset["nazi"]))
    })
  }

  clear() {
    this.buttons.clear()
    this.root.replaceChildren()
  }

  frame(scene: NightScene, s: NightState) {
    const { scroll, width } = scene.view
    const seen = new Set<number>()
    for (const nazi of s.nazis) {
      if (nazi.state !== "windup" || visible(nazi.x, scroll, width, 4)) continue
      const anchor = scene.anchor("nazi", nazi.id)
      if (!anchor) continue
      seen.add(nazi.id)
      let button = this.buttons.get(nazi.id)
      if (!button) {
        button = html(
          `<button class="ui-button ui-filled ui-critical edge" type="button" data-nazi="${nazi.id}"><span aria-hidden="true">!</span></button>`,
        ) as HTMLButtonElement
        button.setAttribute("aria-label", t("edge.stop"))
        this.buttons.set(nazi.id, button)
        this.root.append(button)
      }
      const side = nazi.x < scroll ? "left" : "right"
      if (button.dataset["side"] !== side) button.dataset["side"] = side
      button.style.top = scene.project(nazi.x, anchor.y + BODY_OFFSET).top
    }
    for (const [id, button] of this.buttons)
      if (!seen.has(id)) {
        button.remove()
        this.buttons.delete(id)
      }
  }
}
