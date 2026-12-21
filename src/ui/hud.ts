import type { AllyKind } from "../../shared/nights.ts"
import { ALLY_KEYS } from "../game/input.ts"
import { ALLY_COOLDOWN, allyReady } from "../sim/allies.ts"
import { presentGuests } from "../sim/guests.ts"
import type { WeatherKind } from "../sim/weather.ts"
import { felt } from "../sim/sauna.ts"
import { TICK_RATE } from "../sim/layout.ts"
import { timeLeft } from "../sim/night.ts"
import type { NightState } from "../sim/types.ts"
import { t } from "../i18n/index.ts"
import { $, html, setText } from "./dom.ts"

const PAUSE_ICON =
  '<svg aria-hidden="true" viewBox="0 0 8 8" width="32" height="32" shape-rendering="crispEdges"><path fill="currentColor" d="M1 1h2v6H1zM5 1h2v6H5z"/></svg>'

export const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds)) return "∞"
  const whole = Math.ceil(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}

export type HudOptions = {
  onAlly: (kind: AllyKind) => void
  onPause: () => void
  portrait: (kind: AllyKind) => string
}

const keyLabel = (code: string) => code.replace("Key", "")

const WEATHER_ICONS = {
  clear:
    "M3 0h2v1H3zM3 7h2v1H3zM0 3h1v2H0zM7 3h1v2H7zM1 1h1v1H1zM6 1h1v1H6zM1 6h1v1H1zM6 6h1v1H6zM2 2h4v4H2z",
  cloudy: "M3 1h2v1H3zM2 2h4v1H2zM1 3h6v1H1zM0 4h8v2H0z",
  fog: "M0 1h6v1H0zM2 3h6v1H2zM0 5h6v1H0zM2 7h5v1H2z",
  moon: "M3 0h3v1H3zM2 1h2v1H2zM1 2h2v4H1zM2 6h2v1H2zM3 7h3v1H3z",
  rain: "M3 0h2v1H3zM2 1h4v1H2zM0 2h8v2H0zM1 5h1v2H1zM4 5h1v2H4zM6 5h1v2H6z",
  snow: "M3 0h2v1H3zM2 1h4v1H2zM0 2h8v2H0zM1 5h1v1H1zM4 6h1v1H4zM6 5h1v1H6zM2 7h1v1H2z",
}

export type SkyReport = {
  clock: string
  day: boolean
  weather: WeatherKind
}

export class Hud {
  readonly root: HTMLElement
  private allies: AllyKind[] = []
  private last = new Map<string, string>()
  private readonly options: HudOptions

  constructor(options: HudOptions) {
    this.options = options
    this.root = html(`
      <div class="hud layer" hidden>
        <div class="hud-row">
          <div class="hud-gauge">
            <span class="hud-label"><span id="hud-chill-label" data-label="hud.chill"></span><span data-chill-value></span></span>
            <meter class="ui-meter ui-filled" data-chill aria-labelledby="hud-chill-label" min="0" max="100" low="30" high="55" optimum="100" value="60"></meter>
          </div>
          <dl class="ui-stat ui-small"><dt class="ui-label" data-label="hud.time" data-time-label></dt><dd class="ui-value" data-time></dd></dl>
          <dl class="ui-stat ui-small hud-temp"><dt class="ui-label" data-label="hud.temp"></dt><dd class="ui-value" data-temp></dd></dl>
          <dl class="ui-stat ui-small hud-clock"><dt class="ui-label" data-label="hud.clock"></dt><dd class="ui-value"><svg role="img" viewBox="0 0 8 8" width="16" height="16" shape-rendering="crispEdges" data-weather><title></title><path fill="currentColor" d=""/></svg><span data-clock></span></dd></dl>
          <span class="hud-spacer"></span>
          <dl class="ui-stat ui-small"><dt class="ui-label" data-label="hud.score"></dt><dd class="ui-value" data-score></dd></dl>
          <button class="ui-button ui-round ui-tonal ui-small" type="button" data-pause>${PAUSE_ICON}</button>
        </div>
        <div class="hud-row">
          <div class="hud-gauge is-small" data-heat-wrap>
            <span class="hud-label"><span id="hud-heat-label" data-label="hud.heat"></span><span data-heat-value></span></span>
            <meter class="ui-meter ui-filled" data-heat aria-labelledby="hud-heat-label" min="0" max="100" low="55" high="80" optimum="0" value="20"></meter>
          </div>
          <div class="hud-allies" role="group" data-allies></div>
          <span class="hud-spacer"></span>
          <div class="hud-supplies" data-supplies></div>
        </div>
      </div>`)
    $(this.root, "[data-pause]").addEventListener("click", options.onPause)
    $(this.root, "[data-allies]").addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>(
        "[data-ally]",
      )
      if (button && !button.disabled)
        options.onAlly(button.dataset["ally"] as AllyKind)
    })
    this.translate()
  }

  translate() {
    for (const element of this.root.querySelectorAll<HTMLElement>(
      "[data-label]",
    ))
      element.textContent = t(
        element.dataset["label"] as Parameters<typeof t>[0],
      )
    $(this.root, "[data-pause]").setAttribute("aria-label", t("hud.pause"))
    $(this.root, "[data-allies]").setAttribute("aria-label", t("hud.allies"))
    for (const button of this.root.querySelectorAll<HTMLElement>("[data-ally]"))
      button.setAttribute(
        "aria-label",
        t(`ally.${button.dataset["ally"] as AllyKind}`),
      )
    this.last.clear()
  }

  setLayout(layout: "landscape" | "portrait") {
    const heat = $(this.root, "[data-heat-wrap]")
    const [top, bottom] = this.root.querySelectorAll(".hud-row")
    if (layout === "portrait" && heat.parentElement !== top)
      top?.insertBefore(heat, top.children[1] ?? null)
    if (layout === "landscape" && heat.parentElement !== bottom)
      bottom?.prepend(heat)
  }

  show(visible: boolean) {
    this.root.hidden = !visible
  }

  private write(key: string, value: string, apply: () => void) {
    if (this.last.get(key) === value) return
    this.last.set(key, value)
    apply()
  }

  sky(report: SkyReport) {
    this.write("clock", report.clock, () =>
      setText($(this.root, "[data-clock]"), report.clock),
    )
    const icon =
      report.weather === "clear" && !report.day ? "moon" : report.weather
    this.write("weather", icon, () => {
      const svg = $(this.root, "[data-weather]")
      $(svg, "path").setAttribute("d", WEATHER_ICONS[icon])
      svg.dataset["kind"] = icon
      $(svg, "title").textContent = t(`weather.${report.weather}`)
    })
  }

  private buildAllies(allies: AllyKind[]) {
    this.allies = allies
    $(this.root, "[data-allies]").replaceChildren(
      ...allies.map((kind, index) => {
        const key = ALLY_KEYS[index] ?? ""
        const button = html(`
          <button class="ui-button ui-tonal ally" type="button" data-ally="${kind}" aria-keyshortcuts="${keyLabel(key)}">
            <img alt="" src="${this.options.portrait(kind)}">
            <kbd aria-hidden="true">${keyLabel(key)}</kbd>
            <span class="ui-progress ui-filled"><progress max="100" value="100" aria-hidden="true"></progress></span>
          </button>`)
        button.setAttribute("aria-label", t(`ally.${kind}`))
        return button
      }),
    )
  }

  private updateAllies(s: NightState) {
    const kinds = s.allies.map((ally) => ally.kind)
    if (kinds.join() !== this.allies.join()) {
      this.buildAllies(kinds)
      this.last.delete("allies")
    }
    const states = s.allies.map((ally) => {
      const charge = Math.round(
        (1 - ally.cooldown / ALLY_COOLDOWN[ally.kind]) * 100,
      )
      return { charge, kind: ally.kind, ready: allyReady(s, ally.kind) }
    })
    const key = states
      .map((state) => `${state.charge}${state.ready ? "+" : "-"}`)
      .join("/")
    this.write("allies", key, () => {
      for (const state of states) {
        const button = $<HTMLButtonElement>(
          this.root,
          `[data-ally="${state.kind}"]`,
        )
        const wasReady = !button.disabled
        button.disabled = !state.ready
        button.classList.toggle("is-charging", state.charge < 100)
        if (state.ready && !wasReady) {
          button.classList.remove("is-fresh")
          void button.offsetWidth
          button.classList.add("is-fresh")
        }
        $<HTMLProgressElement>(button, "progress").value = state.charge
      }
    })
  }

  update(s: NightState) {
    const vibe = Math.round(s.vibe)
    this.write("vibe", String(vibe), () => {
      $<HTMLMeterElement>(this.root, "[data-chill]").value = vibe
      setText($(this.root, "[data-chill-value]"), String(vibe))
    })
    const endless = !Number.isFinite(s.night.duration)
    const time = formatTime(endless ? s.tick / TICK_RATE : timeLeft(s))
    this.write("time", time, () => setText($(this.root, "[data-time]"), time))
    this.write("timeLabel", String(endless), () => {
      const label = $(this.root, "[data-time-label]")
      label.dataset["label"] = endless ? "results.survived" : "hud.time"
      label.textContent = t(endless ? "results.survived" : "hud.time")
    })
    const temp = Math.round(felt(s.sauna, 1))
    const guests = presentGuests(s).filter((guest) => guest.state === "sauna")
    const lo = guests.length ? Math.min(...guests.map((guest) => guest.lo)) : 0
    const hi = guests.length
      ? Math.max(...guests.map((guest) => guest.hi))
      : 999
    const mood = temp < lo ? "is-cold" : temp > hi ? "is-hot" : ""
    this.write("temp", `${temp}${mood}`, () => {
      const element = $(this.root, ".hud-temp")
      element.classList.remove("is-cold", "is-hot")
      if (mood) element.classList.add(mood)
      setText($(element, "[data-temp]"), `${temp}°`)
    })
    const score = String(Math.round(s.score))
    this.write("score", score, () =>
      setText($(this.root, "[data-score]"), score),
    )
    const heat = Math.round(s.host.heat)
    this.write("heat", `${heat}${s.night.hostHeat}`, () => {
      $(this.root, "[data-heat-wrap]").hidden = !s.night.hostHeat
      $<HTMLMeterElement>(this.root, "[data-heat]").value = heat
      setText($(this.root, "[data-heat-value]"), `${heat}%`)
    })
    this.updateAllies(s)
    const supplies = [
      ["hud.logs", s.supplies.basket],
      ["hud.bucket", s.supplies.bucket],
      ["hud.wood", s.supplies.woodpile],
      ["hud.beer", s.supplies.beer],
    ] as const
    const key = supplies.map(([, value]) => String(value)).join("/")
    this.write("supplies", key, () => {
      $(this.root, "[data-supplies]").replaceChildren(
        ...supplies
          .filter(([, value]) => value !== null && Number.isFinite(value))
          .map(([label, value]) =>
            html(
              `<span class="ui-chip ui-small${value === 0 ? " is-empty" : ""}"><span class="ui-text">${t(label)} ${value}</span></span>`,
            ),
          ),
      )
    })
  }
}
