import type Phaser from "phaser"
import { urgentNazi } from "../game/input.ts"
import { t, type MessageKey } from "../i18n/index.ts"
import { presentGuests } from "../sim/guests.ts"
import { poleReady } from "../sim/traditions.ts"
import type { Command, NightState } from "../sim/types.ts"
import { $, html, setText } from "./dom.ts"
import { spriteIcon } from "./portraits.ts"

type Action = Extract<
  Command["type"],
  "bench" | "bucket" | "plunge" | "pole" | "stove" | "woodpile"
>

type Supply = "basket" | "beer" | "bucket" | "woodpile"

const ACTIONS: {
  command: Action
  crop?: { h: number; w: number; x: number; y: number }
  icon: string
  label: MessageKey
  supply?: Supply
}[] = [
  {
    command: "woodpile",
    icon: "woodpile_4",
    label: "dock.woodpile",
    supply: "woodpile",
  },
  { command: "stove", icon: "logs", label: "dock.stove", supply: "basket" },
  {
    command: "bucket",
    icon: "steam_1",
    label: "dock.bucket",
    supply: "bucket",
  },
  { command: "plunge", icon: "splash_1", label: "dock.plunge" },
  { command: "bench", icon: "crate_3", label: "dock.bench", supply: "beer" },
  {
    command: "pole",
    crop: { h: 26, w: 27, x: 0, y: 0 },
    icon: "maypole",
    label: "dock.pole",
  },
]

const STOP_ICONS = {
  calm: "fx_heart",
  gramophone: "gramophone_0",
  nazi: "fx_tell_0",
  sausage: "sausage",
}

export type DockOptions = {
  onCommand: (command: Command) => void
  textures: () => Phaser.Textures.TextureManager
}

export class Dock {
  readonly root: HTMLElement
  private last = new Map<string, string>()
  private stop: Command | null = null
  private readonly options: DockOptions

  constructor(options: DockOptions) {
    this.options = options
    this.root = html(`
      <div class="dock layer" hidden>
        <div class="dock-actions" role="group" data-actions></div>
        <button class="ui-button ui-filled dock-stop" type="button" data-stop disabled>
          <img alt="" data-stop-icon><span data-stop-label></span>
        </button>
      </div>`)
    $(this.root, "[data-actions]").replaceChildren(
      ...ACTIONS.map(({ command }) =>
        html(
          `<button class="ui-button ui-tonal dock-action" type="button" data-command="${command}"><img alt=""><span class="dock-label"></span><span class="dock-count" aria-hidden="true"></span></button>`,
        ),
      ),
    )
    this.root.addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>(
        "button",
      )
      if (!button || button.disabled) return
      if (button.dataset["command"])
        options.onCommand({ type: button.dataset["command"] as Action })
      else if (this.stop) options.onCommand(this.stop)
    })
    this.translate()
  }

  show(visible: boolean) {
    this.root.hidden = !visible
    if (visible) this.icons()
  }

  translate() {
    $(this.root, "[data-actions]").setAttribute("aria-label", t("dock.actions"))
    for (const action of ACTIONS)
      setText(
        $(this.root, `[data-command="${action.command}"] .dock-label`),
        t(action.label),
      )
    this.last.clear()
  }

  private icons() {
    const textures = this.options.textures()
    for (const action of ACTIONS) {
      const image = $<HTMLImageElement>(
        this.root,
        `[data-command="${action.command}"] img`,
      )
      if (!image.getAttribute("src"))
        image.src = spriteIcon(textures, action.icon, action.crop)
    }
  }

  private write(key: string, value: string, apply: () => void) {
    if (this.last.get(key) === value) return
    this.last.set(key, value)
    apply()
  }

  update(s: NightState) {
    for (const action of ACTIONS) {
      const value = action.supply ? s.supplies[action.supply] : null
      const count =
        value === null || !Number.isFinite(value) ? "" : String(value)
      const wanted =
        (action.command === "bucket" &&
          presentGuests(s).some((guest) => guest.request !== null)) ||
        (action.command === "pole" && poleReady(s))
      const hidden =
        action.command === "pole" && s.night.tradition?.kind !== "midsummer"
      this.write(action.command, `${count}|${wanted}|${hidden}`, () => {
        const button = $(this.root, `[data-command="${action.command}"]`)
        button.hidden = hidden
        button.classList.toggle("is-wanted", wanted)
        button.classList.toggle("is-empty", count === "0")
        setText($(button, ".dock-count"), count)
      })
    }
    const nazi = urgentNazi(s)
    const object = s.objects[0]
    const kind = nazi ? "nazi" : (object?.kind ?? "calm")
    this.stop = nazi
      ? { naziId: nazi.id, type: "intervene" }
      : object
        ? { objectId: object.id, type: "removeObject" }
        : null
    this.write("stop", kind, () => {
      const button = $<HTMLButtonElement>(this.root, "[data-stop]")
      button.disabled = kind === "calm"
      button.dataset["kind"] = kind
      button.classList.toggle("ui-critical", kind === "nazi")
      button.classList.toggle("ui-primary", kind !== "nazi" && kind !== "calm")
      button.classList.toggle("ui-filled", kind !== "calm")
      button.classList.toggle("ui-tonal", kind === "calm")
      $<HTMLImageElement>(button, "[data-stop-icon]").src = spriteIcon(
        this.options.textures(),
        STOP_ICONS[kind],
      )
      setText($(button, "[data-stop-label]"), t(`dock.stop.${kind}`))
    })
  }
}
