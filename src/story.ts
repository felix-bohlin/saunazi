import {
  after,
  BENCH,
  CROSSROADS,
  crossroadText,
  decided,
  ENDINGS,
  enough,
  GUESSES,
  isCrossroad,
  knownFlags,
  onMySide,
  sides,
  suspected,
  suspecting,
  SUSPECTS,
  type Crossroad,
  type Ending,
  type Flags,
  type Happening,
  type Leaning,
  type Side,
} from "./paths.ts"
import type Phaser from "phaser"
import {
  CHAPTERS,
  GAME_TITLE,
  NEXT_THURSDAY,
  THURSDAY,
  type Chapter,
} from "./chapters.ts"
import { Aloud } from "./aloud.ts"
import { Apron, hold, sectionOf, type Section } from "./apron.ts"
import { Clock } from "./clock.ts"
import { Deduction } from "./deduction.ts"
import { bridgeAt } from "./bridge.ts"
import { Ear, type Faint, type Place } from "./ear.ts"
import { escape } from "./escape.ts"
import type { Reel, Shot } from "./film.ts"
import { buzz } from "./haptics.ts"
import { Hands, timeOf } from "./hands.ts"
import { handful, type Asking, type Step } from "./help.ts"
import { ICONS } from "./icons.ts"
import {
  chooseLevel,
  chosenLevel,
  LEVELS,
  levelOf,
  counts,
  OLD_LEVEL,
  type Level,
} from "./level.ts"
import {
  setTextSize,
  TEXT_SIZES,
  textSize,
  type TextSize,
} from "./text-size.ts"
import { Lineup } from "./lineup.ts"
import { Journal } from "./journal.ts"
import {
  chooseLanguage,
  other,
  place,
  t,
  type Values,
  language,
} from "./language.ts"
import { mapAddress } from "./art.ts"
import { Ladle } from "./ladle.ts"
import { caught, chore, stung, throwLadle, type Chore } from "./moments.ts"
import { lessMotion, setLessMotion } from "./motion.ts"
import { Moves } from "./moves.ts"
import { mistakable } from "./namesake.ts"
import { paginate } from "./pages.ts"
import {
  FACE,
  type Faced,
  faceAt,
  type Feeling,
  type Feelings,
  moodsOf,
} from "./feelings.ts"
import { type Listener, Talk } from "./facing.ts"
import { headAt } from "./people.ts"
import {
  restFor,
  setTextSpeed,
  setTurnsItself,
  TEXT_SPEEDS,
  textSpeed,
  turnsItself,
  typingAt,
  type TextSpeed,
} from "./pace.ts"
import { Portrait, SILENCE } from "./portrait.ts"
import {
  BOTTOM,
  MAP,
  PLACES,
  TOP,
  type PlaceId,
  type Whereabouts,
} from "./places.ts"
import { ENTRIES, KINDS, type About, type EntryId } from "./notebook.ts"
import {
  ATLAS,
  FACES,
  type Cast,
  type LadlesScene,
  type Point,
  type Pose,
} from "./scene.ts"
import { SPOT } from "./scenery.ts"
import { Said, type LineKind } from "./said.ts"
import { BEAT_MS, beatsOf, delivery, plain, startsOf } from "./delivery.ts"
import { Reach, type Way } from "./reach.ts"
import * as saves from "./saves.ts"
import type { Mood } from "./audio/music.ts"
import {
  musicLevel,
  deepenMusic,
  holdBreath,
  hush,
  leadMusic,
  playMusic,
  sfx,
  siren,
  tuneWireless,
  slam,
  setMusicVolume,
  setSoundVolume,
  soundVolume,
  switchSound,
  type Sound,
} from "./sound.ts"
import {
  FRAME_MS,
  INTRO,
  SHOUT_CHIN,
  SHOUT_H,
  shoutFrame,
  type Shouter,
} from "./shouts.ts"
import { Seen } from "./seen.ts"
import { asksNotTo, isCounted, setCounted, Stats } from "./stats.ts"
import { Steam } from "./steam.ts"
import type { MoveKind, Run } from "./tape.ts"
import {
  unveiledPicture,
  UNVEILING,
  VEILING,
  type Unveiled,
} from "./unveiled.ts"
import {
  PATIENCE,
  Testimony,
  type Aftermath,
  type Contradiction,
  type Heard,
} from "./testimony.ts"
import {
  LAST,
  moments,
  Timeline,
  type Moment,
  type Part,
  type Who,
} from "./timeline.ts"

/** What the swan has to say about being poked, in turn. */
const SQUAWKS = ["KVACK!", "KVACK! KVACK!", "HSSSS!"]

export type Speaker = Cast | "gunde"

/** What the view turns to: someone, or everyone who is there. */
type Sight = Speaker | "everyone"

export type Observation = {
  id: EntryId
  /** Something to see up close, once the steam has been wiped off it. */
  steamy?: string
  text: string
}

/** Something said in passing. */
export type Remark = { feeling: Feelings; text: string; who: Faced }

/** Something muttered, in a bubble by whoever it is. */
export type Aside = Omit<Remark, "feeling">

/** Nobody's face may tell who lies, or there would be nothing to work out. */
export type Composed = Exclude<
  Feeling,
  "doubtful" | "sad" | "scared" | "shy" | "sly" | "uneasy"
>

export type Statement = {
  /** How they put it once they have already said it. It means the same. */
  again: string
  feeling: Composed
  /** What comes out when they are asked for more. */
  more: Remark[]
  /** What someone else mutters meanwhile. */
  mutters?: Aside
  text: string
  who: Faced
}

/** What shows who it was, and why it was none of the others. */
export type Trace = {
  /** What stays up while the player chooses. */
  kept: string
  not: Partial<Record<Speaker, string>>
  picture: string
  text: string
}

export type Hit = Contradiction & {
  /** `shown` is what the keeper picked, unless they were just told. */
  run: (shown?: EntryId) => Promise<void>
} & ({ final: true; hint: string } | { final?: never; hint?: never })

const HELP = "Tänk efter"

/** What the button that helps does next, once there has been a hint. */
const HELPS: Record<Step, string> = {
  answer: HELP,
  few: "Visa svaret",
  hint: "Visa färre",
}

/** So long after some help, a tap is for the button that was there before. */
const HELPED_MS = 600

const MORE = "Berätta mer"
const LIAR = "NU LJUGER DU!"
const WRONG = "Det här stämmer inte: ”{lie}”"
const LISTENS = ["Nästa", "Det stämmer inte!"]
const DISPROVE = "Vad motbevisar det här: ”{lie}”"

/** How to hear a testimony, for each level. */
const TAUGHT: Record<Level, string> = {
  1: "Lyssna på alla först. Sedan börjar den som ljuger svettas. Tryck då på ”Det stämmer inte!” och välj det som motbevisar lögnen.",
  2: "Lyssna noga. Tryck på ”Det stämmer inte!” när någon säger något som inte går ihop med det du vet. Kör du fast trycker du på ”Tänk efter”. Det kostar ingenting.",
  3: "Lyssna noga. Tryck på ”Det stämmer inte!” när någon säger något som inte går ihop med det du vet.",
}

/** What to think of two things that give nothing together. */
const UNFIT = {
  half: "Den ena har med saken att göra, men inte den andra.",
  same: "Båda har med saken att göra, men något fattas.",
  wrong: "Nej, de där två hör inte ihop.",
}

/** What to think of something that is true, but proves nothing here. */
const NEARLY = {
  elsewhere: "Det är sant, men det biter bättre på något annat som sägs här.",
  near: "Det säger något om {who}, men det motbevisar inte det här.",
  said: "Det har jag redan sagt, och det räckte inte.",
}

/** What to think of a statement after a miss, for those who are helped. */
const MISSES: Record<Heard, string> = {
  lie: "Det är något konstigt med det här, men det var inte det jag visade som avslöjar det.",
  nothing:
    "Det där stämmer nog. Jag får leta efter lögnen i något annat som sägs.",
  weak: "Det här går kanske att ifrågasätta, men det avgör ingenting. Den stora lögnen är något annat som sägs.",
}

const COUNTED =
  "Vad du väljer och var du kör fast skickas till den som gör spelet, liksom fel och det du skriver under ”Något är fel här”. Inget namn skickas, och allt raderas efter 90 dagar."

const DECLINED =
  "Din webbläsare ber om att inte bli räknad, så ingenting skickas härifrån."

/** What the player answers when they want help rather than to pick. */
const ASKS = "?"
/** And when they would rather be told, or throw some water first. */
const SKIPS = "!"
const HEATS = "~"
/** Or hear more about what was just said. */
const PRESSES = "+"
/** What they answer to a scene, to go past all of them. */
const LEAVES = "!"

/** About how many words Pertti says in a day, as the keeper has noticed. */
const PERTTIS_DAY = 4

/** How it shows on those who lie when it is hot. */
const SLIPS: Partial<Record<Speaker, string>> = {
  agda: "Oj, oj.",
  kallfors: "Varmt det är!",
  kullberg: "Puh!",
  pertti: "Hm.",
  vivi: "Huh!",
}

/** Whom the keeper suspected at eleven, as the end card tells it. */
const RECALL = {
  agda: "Klockan elva misstänkte du Agda. Hon hade annat för sig.",
  kallfors: "Redan klockan elva misstänkte du Kallfors.",
  kullberg: "Klockan elva misstänkte du Kullberg. Han stal bara en dikt.",
  pertti: "Klockan elva misstänkte du Pertti. Han räknade bara kast.",
  vivi: "Klockan elva misstänkte du Vivi. Hon trodde att en dikt var ett hot.",
}

const EVERYONE: Who[] = [
  "agda",
  "tommy",
  "kallfors",
  "elseMarie",
  "kullberg",
  "pertti",
  "vivi",
  "keeper",
]

const WHOSE = "Vem var det du hörde i mörkret?"
const WHERE = "Var var alla när det var mörkt?"
/** What the rows of the dark say when a title would say too much. */
const ROWS: Partial<Record<EntryId, string>> = {
  d2141: "21:40 ”Bara ett dopp, lilla vän”",
  yourPart: "Och vem hörde ropet, men kom inte?",
}

/** The first and last minute the hands can be set to, and where they start. */

type Choosing = {
  /** Which one the auto mode takes. */
  auto?: number
  /** Whose faces to show beside the options. */
  faces?: Speaker[]
  /** Whether the line it is about is still being discussed. */
  keepLine?: boolean
  /** Offers help, lit up or not. */
  lit?: boolean
  /** Offers to ask for more, unless that has been done. */
  more?: "asked" | "open"
  /** How much help there has been, which says what the button does next. */
  step?: Step | undefined
  /** Offers to throw water. */
  warm?: boolean
}

export type Dark = "black" | "blackout" | "city" | "dusk" | "lamp" | "none"

type Person = { color: string; frame: string; name: string }

const NOBODY = "Badmästarn"

const PEOPLE: Record<Speaker, Person> = {
  agda: { color: "#3d5a9a", frame: "agda_stand", name: "Agda" },
  tommy: { color: "#c8a040", frame: "tommy_stand", name: "Tommy" },
  gunde: { color: "#c9c6bd", frame: "swan_0", name: "Gunde" },
  kallfors: {
    color: "#5d6f8a",
    frame: "kallfors_stand",
    name: "Direktör Kallfors",
  },
  elseMarie: { color: "#5b7a52", frame: "elseMarie_stand", name: "Else-Marie" },
  keeper: { color: "#4f7f9a", frame: "keeper_stand", name: "Du" },
  kullberg: {
    color: "#d9a43c",
    frame: "kullberg_stand",
    name: "Herr Kullberg",
  },
  kling: { color: "#2b3d66", frame: "kling_stand", name: "Konstapel Kling" },
  pertti: { color: "#3466b8", frame: "pertti_stand", name: "Pertti" },
  vivi: { color: "#9a4a7a", frame: "vivi_stand", name: "Vivi Stern" },
}

/**
 * What each of them answers to something that proves nothing, in their own
 * way of speaking. Which one it is goes by how many times it has happened.
 */
const REBUFFS = {
  agda: [
    "Och vad skulle det visa, lilla vän?",
    "Nu tror jag att du är trött, lilla vän.",
    "Det där bevisar ingenting, och det vet du nog själv.",
    "Nej, inte det heller.",
  ],
  elseMarie: [
    "Hva har det med saken att göra?",
    "Nei. Det stämmer ikke.",
    "Det bevisar ingenting.",
    "Jeg har sagt det jeg hörde.",
  ],
  kallfors: [
    "Och vad har det med saken att göra?",
    "Ni är trött, badmästarn. Det förstår vi ju.",
    "Det där bevisar ingenting.",
    "Jaså, och?",
  ],
  kullberg: [
    "Vad har det med saken att göra, badmästarn?",
    "Nej, nej, nej, badmästarn! Det där hör inte hit!",
    "Det bevisar ingenting! Absolut ingenting!",
    "Jaha, och? Mer säger jag inte.",
  ],
  pertti: ["Och?", "Nej.", "Fel.", "Nej. Fel."],
  vivi: [
    "Och vad skulle det bevisa?",
    "Du gissar. Det hörs.",
    "Det där bevisar ingenting, och det vet du.",
    "Är du klar snart?",
  ],
} satisfies Partial<Record<Faced, string[]>>

/** Whoever has none of their own answers as Kallfors would. */
const rebuff = (who: Faced, misses: number) => {
  const said = (REBUFFS as Partial<Record<Faced, string[]>>)[who]
  return (said ?? REBUFFS.kallfors)[misses % 4] ?? ""
}

const $ = <T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
) => root.querySelector(selector) as T

const html = (markup: string) => {
  const template = document.createElement("template")
  template.innerHTML = markup.trim()
  return template.content.firstElementChild as HTMLElement
}

/** A row of the places that someone can have been at. */
const placesRow = (ids: PlaceId[]) =>
  `<div class="places-row">${ids.map((id) => `<button class="place" type="button" data-place="${id}" aria-pressed="false"><b>${t(PLACES[id].name)}</b><span></span></button>`).join("")}</div>`

const portion = (at: number, of: number) => `${(100 * at) / of}%`

/** How long it is dark between two scenes, in ms, as in `.film-frame`. */
const FILM_CUT = 420

/** How long a screen takes to fade, in ms, as in `.ladles-screen`. */
const SCREEN_FADE = 450

/** How soon after a tap what comes up under the finger is its own, in ms. */
const HASTE = 600

/** How long answers take to come up, in ms, as in `.choices.is-arriving`. */
const ARRIVAL = 320

/** The question that is answered by who is on the keeper's side. */
const SIDES = "Vem står på min sida?"

/** A word for each way of leaning, under the face. */
const LEANS: Record<Leaning, string> = {
  held: "Måste",
  silent: "Nej",
  unsure: "Tvekar",
  with: "Ja",
}

/** How they look at the keeper. */
const FELT: Record<Leaning, Feeling> = {
  held: "cold",
  silent: "doubtful",
  unsure: "uneasy",
  with: "warm",
}

/** Seconds a toast takes to fade, as in `.ladles-toast.is-out`. */
const TOAST_FADE = 0.4

/** Seconds a toast stays: time to notice it, and then to read it slowly. */
const readingTime = (text: string) => 3 + text.length * 0.06

/** How many times faster it all goes while the player skips ahead. */
const RUSH = 8

/**
 * Milliseconds that each thing is up meanwhile. Lines are light or dark, and
 * may not flash more than three times a second.
 */
const GLIMPSE = { closeup: 450, line: 180, task: 180, title: 700 }

/** Milliseconds it takes to read a short line that goes away by itself. */
const glance = (text: string) => 900 + text.length * 45

/** And big letters across the screen, which come as a surprise. */
const shout = (text: string) => Math.max(1300, text.length * 110)

/** A tap to go on, for those who have to find something to press. */
const ON = `<button class="unseen" type="button" data-on>${t("Gå vidare")}</button>`

export const MARKUP = `
<div class="ladles" data-mode="intro">
  <header class="ladles-top">
    <div class="ladles-date"><small data-date>${t(THURSDAY)}</small><b data-clock>16:00</b></div>
    <div class="ladles-status">
      <span class="ladles-pertti" data-pertti hidden></span>
      <span class="ladles-heat" data-heat role="img" hidden><small>${t("Värme")}</small><i></i><i></i><i></i><i></i><i></i></span>
    </div>
    <button class="ui-button ui-tonal ladles-apron" type="button" data-apron aria-label="${t("Förklädet, {count} saker", { count: 0 })}" title="${t("Förklädet")}">${ICONS.journal}<span data-apron-count>0</span></button>
    <button class="ui-button ui-text ladles-menu" type="button" data-menu aria-label="${t("Meny")}" title="${t("Meny")}">${ICONS.menu}</button>
  </header>
  <p class="ladles-task" data-task></p>
  <main class="ladles-view" data-view>
    <div class="ladles-game" id="ladles-game"></div>
    <div class="ladles-frame" data-frame>
      <div class="ladles-dark" data-dark></div>
      <div class="ladles-bubbles" data-bubbles></div>
      <div class="ladles-captions" data-captions></div>
      <div class="ladles-edge" data-edge hidden></div>
    </div>
    <div class="ladles-touch" data-touch></div>
    <div class="ladles-ear" data-ear hidden></div>
    <div class="ladles-unveiled" data-unveiled hidden></div>
    <div class="ladles-closeup" data-closeup hidden></div>
    <button class="ladles-tip" type="button" data-tip hidden></button>
    <button class="ui-button ui-text ui-small ladles-rush" type="button" data-rush hidden></button>
  </main>
  <div class="ladles-toast" data-toast hidden></div>
  <div class="ladles-ways" role="group" aria-label="${t("I bastun")}" data-ways></div>
  <footer class="ladles-panel" data-panel>
    <div class="dialog" data-dialog hidden>
      <canvas class="dialog-face" aria-hidden="true" data-face></canvas>
      <div class="dialog-body">
        <b class="dialog-name" data-name data-read-back></b>
        <p class="dialog-text" data-text></p>
      </div>
      <small class="dialog-page" data-page hidden></small>
      <span class="dialog-next" aria-hidden="true">▼</span>
      <button class="dialog-back" type="button" data-read-back aria-label="${t("Läs tillbaka")}" title="${t("Läs tillbaka")}">${ICONS.back}</button>
      ${ON}
    </div>
    <div class="choices" role="group" aria-label="${t("Välj")}" tabindex="-1" data-choices></div>
  </footer>
  <div class="ladles-sheet" role="dialog" aria-modal="true" tabindex="-1" data-sheet hidden></div>
  <dialog class="ui-drawer ui-inline-end ui-light ladles-drawer" aria-labelledby="menu-title" closedby="any" data-drawer></dialog>
  <div class="ladles-cutin" data-cutin hidden><div class="cutin-band"><img alt="" data-cut-face><canvas data-cut-act width="24" height="${SHOUT_H}" hidden></canvas></div><b></b></div>
  <div class="ladles-film" data-film hidden>
    <div class="film-frame">
      <div class="film-paper" data-paper hidden></div>
      <p class="film-slug" data-slug></p>
    </div>
    <button class="ui-button ui-text ui-small film-skip" type="button" data-skip-film>${t("Hoppa över")} ▶▶</button>
  </div>
  <div class="ladles-screen" data-screen hidden></div>
  <div class="ladles-report" role="dialog" aria-modal="true" tabindex="-1" data-note hidden></div>
  <div class="unseen" role="log" aria-live="polite" data-aloud></div>
</div>`

/** What belongs together in the menu, under a name of its own. */
const menuGroup = (title: string, rows: string) =>
  `<section class="menu-group"><h3>${title}</h3><div class="menu-card">${rows}</div></section>`

/** Something to do, which `leads` on to somewhere else or is done at once. */
const menuRow = (name: string, label: string, leads = false) =>
  `<button class="menu-row" type="button" data-${name}><span>${label}</span>${leads ? ICONS.next : ""}</button>`

/** Something that is on or off, which is said as well as shown. */
const menuSwitch = (name: string, label: string) =>
  `<button class="menu-row" type="button" data-${name}><span>${label}</span><b></b><i class="menu-switch"></i></button>`

/** What is seldom needed, folded away. */
const menuFold = (label: string, rows: string) =>
  `<details class="menu-fold"><summary class="menu-row"><span>${label}</span>${ICONS.next}</summary>${rows}</details>`

/** One of a few to pick, side by side. */
const menuEither = (label: string, choices: string[]) =>
  `<div class="menu-row"><span>${label}</span><div class="menu-either" role="group" aria-label="${label}">${choices.join("")}</div></div>`

/** Whether it comes from the player, and not from anyone else. */
const isMine = (who: Speaker | null, kind: LineKind) =>
  who === "keeper" || kind === "thought" || kind === "choice"

/** How large the text is in the night, with a sample to go by. */
const textSizeRow = () => {
  const names = {
    large: t("Stor"),
    largest: t("Störst"),
    small: t("Liten"),
  }
  const choices = TEXT_SIZES.map(
    (size) =>
      `<button type="button" data-text-size="${size}">${names[size]}</button>`,
  )
  return `<div>
    ${menuEither(t("Text i spelet"), choices)}
    <p class="menu-sample" aria-hidden="true">${t("Så här ser texten ut.")}</p>
  </div>`
}

/** How fast lines are written out. */
const textSpeedRow = () => {
  const names: Record<TextSpeed, string> = {
    calm: t("Lugn"),
    fast: t("Snabb"),
    instant: t("Direkt"),
    normal: t("Vanlig"),
  }
  const choices = TEXT_SPEEDS.map(
    (speed) =>
      `<button type="button" data-text-speed="${speed}">${names[speed]}</button>`,
  )
  return menuEither(t("Textens fart"), choices)
}

/** Both languages, each named in its own, with this one picked. */
const languageRow = () => {
  const names = { en: "English", sv: "Svenska" }
  const choices = (["sv", "en"] as const).map((id) =>
    id === language
      ? `<button type="button" lang="${id}" aria-pressed="true">${names[id]}</button>`
      : `<button type="button" lang="${id}" aria-pressed="false" data-language>${names[id]}</button>`,
  )
  return menuEither(t("Språk"), choices)
}

/** For those who feel ill, or get a headache, from what flashes and shakes. */
const motionRow = () =>
  menuSwitch(
    "still",
    `${t("Mindre rörelse")}<small>${t("Inget blinkar eller skakar")}</small>`,
  )

/** Has one of a few be picked, and shows which it is. */
const either = (
  box: HTMLElement,
  name: "textSize" | "textSpeed",
  now: () => string,
  set: (value: string) => void,
) => {
  const buttons = [
    ...box.querySelectorAll<HTMLElement>("[data-text-size], [data-text-speed]"),
  ].filter((button) => name in button.dataset)
  const show = () => {
    for (const button of buttons)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset[name] === now()),
      )
  }
  show()
  for (const button of buttons)
    button.addEventListener("click", () => {
      set(button.dataset[name] ?? "")
      show()
    })
}

/** Has something be switched on or off, and says which it is. */
const toggled = (
  box: HTMLElement,
  name: string,
  isOn: () => boolean,
  set: (on: boolean) => void,
) => {
  const button = $(box, `[data-${name}]`)
  const show = () => {
    button.setAttribute("aria-pressed", String(isOn()))
    $(button, "b").textContent = isOn() ? t("på") : t("av")
  }
  show()
  button.addEventListener("click", () => {
    set(!isOn())
    show()
  })
}

/** Writes the sample out again, as fast as a line in the night. */
const sampler = (box: HTMLElement) => {
  const sample = $(box, ".menu-sample")
  const text = sample.textContent ?? ""
  let typing = 0
  return () => {
    clearInterval(typing)
    const { atOnce, tick } = typingAt(textSpeed(), false)
    let index = 0
    const step = () => {
      index = atOnce ? text.length : index + 2
      // What is still to come has its place already, so that nothing moves.
      const rest = document.createElement("span")
      rest.style.visibility = "hidden"
      rest.textContent = text.slice(index)
      sample.replaceChildren(text.slice(0, index), rest)
      if (index >= text.length || !sample.isConnected) clearInterval(typing)
    }
    typing = window.setInterval(step, tick)
    step()
  }
}

/** What makes the game easier to read and look at, wherever it is set. */
const readyComfort = (box: HTMLElement) => {
  const sample = sampler(box)
  either(box, "textSize", textSize, (size) => setTextSize(size as TextSize))
  either(box, "textSpeed", textSpeed, (speed) => {
    setTextSpeed(speed as TextSpeed)
    sample()
  })
  toggled(box, "still", lessMotion, setLessMotion)
}

/** A slider for how loud something is, from nothing to all of it. */
const volumeRow = (name: string, label: string, value: number) =>
  `<div class="ui-field menu-volume">
    <label class="ui-label" for="volume-${name}">${ICONS.soundOn}${ICONS.soundOff}<span>${label}</span></label>
    <span class="ui-field-container"><input id="volume-${name}" type="range" min="0" max="100" step="5" value="${Math.round(value * 100)}" data-volume="${name}" /></span>
    <output for="volume-${name}"></output>
  </div>`

/** What each level is called, and what it changes. */
const LADLES: Record<Level, { ladles: string; name: string; text: string }> = {
  1: {
    ladles: "En skopa",
    name: "Lätt",
    text: "Du väljer bara bland de viktigaste ledtrådarna. Den som ljuger börjar svettas, och du får gissa hur mycket du vill.",
  },
  2: {
    ladles: "Två skopor",
    name: "Lagom",
    text: "Du har hela förklädet att leta i. Gissar du fel får du hjälp, men gissar du fel för ofta tröttnar de andra.",
  },
  3: {
    ladles: "Tre skopor",
    name: "Svårt",
    text: "Du har hela förklädet att leta i, och du får bara hjälp om du ber om den.",
  },
}

/** How hard it is, for the title screen and the menu. */
const levelPicker = () =>
  `<div class="levels" role="group" aria-label="${t("Svårighetsgrad")}">${LEVELS.map(
    (level) =>
      `<button class="ui-button ui-tonal" type="button" data-level="${level}" aria-pressed="false"><b>${t(LADLES[level].ladles)}</b><small>${t(LADLES[level].name)}</small></button>`,
  ).join("")}<p aria-live="polite" data-level-note></p></div>`

/** The title of the game as a sign: one big word, and the rest below it. */
const logo = () => {
  const [first = "", ...rest] = t(GAME_TITLE).split(" ")
  return `<b>${escape(first)}</b> <span>${escape(rest.join(" "))}</span>`
}

/** The way to the other language, small and at the bottom. */
const otherLanguage = () =>
  `<button class="start-aside" type="button" data-language lang="${other.id}">${ICONS.language}<span>${other.name}</span></button>`

/** All sound on or off, for those who would rather not open the menu. */
const soundSwitch = () =>
  `<button class="start-aside start-sound" type="button" data-sound-switch aria-label="${t("Ljud")}">${ICONS.soundOn}${ICONS.soundOff}<span>${t("Ljud")} <b></b></span></button>`

/** The start screens: the title above the sauna, and what to do below it. */
const startCard = (kind: "cover" | "menu", actions: string) =>
  `<div class="title-card start" data-kind="${kind}">
    <header class="start-title">
      <p class="game-logo" role="heading" aria-level="1">${logo()}</p>
      <p>${escape(t("Ett mord på Hornstulls Bad & Bastu"))}</p>
    </header>
    <div class="start-dock">${actions}<div class="start-asides">${soundSwitch()}${otherLanguage()}</div></div>
  </div>`

/** How high each of them speaks, where 1 is the keeper. */
const VOICES: Record<Speaker, number> = {
  agda: 1.18,
  tommy: 0.92,
  elseMarie: 1.42,
  gunde: 0.86,
  kallfors: 0.68,
  keeper: 1,
  kling: 0.8,
  kullberg: 1.08,
  pertti: 0.74,
  vivi: 1.6,
}

/** How much of the music there is in each chapter, once it has begun. */
const DEPTHS: Partial<Record<Chapter, number>> = {
  ch1: 1,
  ch2: 1,
  ch3: 2,
  ch4: 2,
  ch5: 3,
  ch6: 3,
  dawn: 3,
}

/** How many letters a mouth looks ahead to, which is about a syllable. */
const LETTERS = 5

/** The least milliseconds a face is up before the same line changes it. */
const LEAST_WORN = 450

/** What feelings do to a voice. */
const TREMBLE: Record<Feeling, number> = {
  angry: 0.9,
  calm: 1,
  cold: 0.86,
  doubtful: 1.02,
  happy: 1.06,
  sad: 0.92,
  scared: 1.18,
  shy: 1.05,
  sly: 0.98,
  smug: 0.96,
  stern: 0.95,
  surprised: 1.14,
  thoughtful: 0.98,
  tired: 0.92,
  uneasy: 1.08,
  warm: 1.03,
}

type Bubble = { element: HTMLElement; until: number; who: Speaker }
type Caption = { at: Point | null; element: HTMLElement }

export class Story {
  auto = false
  book: EntryId[] = []
  private whereabouts: Whereabouts | null = null
  chapter: Chapter = "prologue"
  flags: Flags = {}
  readonly journal = new Journal()
  readonly moves: Moves
  readonly stats = new Stats(() => ({
    chapter: this.chapter,
    level: this.level,
    waitingFor:
      this.about ||
      (this.startScreen ? "the start screen" : this.moves.question),
  }))
  /** What an open choice is about, when its options do not say. */
  private about = ""
  readonly said = new Said()
  private readonly talk = new Talk()
  name = NOBODY
  observe: Partial<Record<Speaker, Observation[]>> = {}
  speed = 1
  private readonly root: HTMLElement
  private readonly scene: LadlesScene
  private readonly apron = new Apron()
  private readonly aloud: Aloud
  private readonly reach: Reach
  /** Where in the apron the open question sends the player to look. */
  private sought: EntryId | Section["id"] | undefined
  private readonly portrait: Portrait
  private textures: Phaser.Textures.TextureManager | null = null
  private bubbles: Bubble[] = []
  private captions: Caption[] = []
  private faces = new Map<string, string>()
  private typing: number | null = null
  /** How high whoever is talking speaks, if someone is. */
  private voice = 0
  private spoken = delivery("")
  /** The silences of each page. */
  private beats: Map<number, number>[] = []
  /** What whoever speaks feels at each letter. */
  private moods: (letter: number) => Feeling = () => "calm"
  private pages = [""]
  /** Where each page starts in the line. */
  private starts = [0]
  private page = 0
  /** The furthest page of the line that has been shown. */
  private reached = 0
  private boxSize = ""
  /** Takes away the screen that is fading, if one is. */
  private fading: (() => void) | null = null
  private taskSpot: Point | null = null
  private words = 0
  private now = 0
  private pokes = 0
  private looked = new Map<Speaker, number>()
  /** Whether the player is being shown how to look around. */
  private lesson = false
  private drag: { panning: boolean; x: number } | null = null
  private taskLabel = ""
  private taskFocus: Point | null = null
  private toastUntil = 0
  /** What the keeper last made of where each of the others stands. */
  private leanings = sides({}).map(({ title }) => title)
  /** Those who have changed their minds, and have yet to be shown. */
  private swayed: Side[] = []
  /** And what the apron said of them when it was last open. */
  private sidesRead = this.leanings
  /** When the tip at the heat has been up long enough to be read. */
  private tipUntil = 0
  private ear: Ear | null = null
  private caught = false
  private steam: Steam | null = null
  /** How hard it is, which old moves can set back to what it was. */
  level = chosenLevel()
  /** When the player last tapped to go on, by the page's clock. */
  private tappedAt = -Infinity
  /** Whether the story waits for something only the player should do. */
  private byHand = false
  private mood: Mood = "none"
  /** Whether the player skips ahead through what they have seen before. */
  private rushing = false
  /** Whether what is said now has been said to them before. */
  private known = false
  /** What the story does by itself if the player skips ahead. */
  private glimpse: { act: () => void; ms: number } | null = null
  /** Milliseconds that what is up now has been up, for it to go by itself. */
  private rested = 0
  private readonly seen = new Seen()
  /** The scene that is playing, and whether it has come to its end. */
  private showing: { ended: boolean } | null = null
  private readonly clockwork: Clock
  /** Whether the chapter that begins next is one the player had left. */
  private resumed = false

  constructor(root: HTMLElement, scene: LadlesScene) {
    this.root = root
    this.scene = scene
    this.aloud = new Aloud($(root, "[data-aloud]"))
    this.reach = new Reach(root)
    this.portrait = new Portrait($<HTMLCanvasElement>(root, "[data-face]"))
    this.clockwork = new Clock((dt) => {
      this.now += dt
      return scene.advance(dt)
    })
    this.journal.onError = (text) => this.stats.add("error", text)
    this.moves = new Moves(this.clockwork, {
      answered: (kind, prompt, value) => this.count(kind, prompt, value),
      asked: (kind, answer) => this.asked(kind, answer),
      catchingUp: (on) => this.catchingUp(on),
      log: (text) => this.journal.add(text),
      replay: (kind, value) => {
        if (kind === "look") void this.study(value as Speaker)
        else if (kind === "level") this.level = levelOf(value) ?? this.level
        else if (kind === "hear") this.catchSound(value as EntryId)
        else scene.panTo(Number(value))
      },
    })
    $(root, "[data-menu]").addEventListener("click", () => this.menu())
    const touch = $(root, "[data-touch]")
    touch.addEventListener("pointerdown", (event) => {
      this.drag = { panning: false, x: event.clientX }
    })
    touch.addEventListener("pointermove", (event) => {
      const drag = this.drag
      if (
        !drag ||
        this.ear ||
        this.moves.asks("tap") ||
        this.moves.asks("choice")
      )
        return
      const dx = event.clientX - drag.x
      if (!drag.panning && Math.abs(dx) < 10) return
      // Or a mouse let go of outside the scene would still hold on to it.
      if (!drag.panning) touch.setPointerCapture(event.pointerId)
      drag.panning = true
      drag.x = event.clientX
      this.scene.look(-dx / (touch.getBoundingClientRect().width || 1))
    })
    touch.addEventListener("pointerup", (event) => {
      const panned = this.drag?.panning
      this.drag = null
      if (!panned) this.touch(event)
      else if (this.scene.pan !== null && this.moves.atLeisure)
        this.moves.did("pan", `${Math.round(this.scene.pan)}`)
    })
    touch.addEventListener("pointercancel", () => {
      this.drag = null
    })
    $(root, "[data-apron]").addEventListener("click", () => this.sheet())
    $(root, "[data-tip]").addEventListener("click", () => this.dropTip())
    const rush = $(root, "[data-rush]")
    rush.addEventListener("click", () => {
      // Or the next key would press it, and not go on.
      rush.blur()
      this.rush(!this.rushing)
    })
    $(root, "[data-panel]").addEventListener("click", (event) => {
      const target = event.target as HTMLElement
      if (target.closest("[data-read-back]")) this.readBack()
      // Where the panel is empty, the scene behind it is what was tapped.
      else if (target === event.currentTarget) this.touch(event)
      else if (!target.closest("[data-choice]")) this.next()
    })
    new ResizeObserver(() => this.refit()).observe($(root, "[data-dialog]"))
    document.fonts.addEventListener("loadingdone", () => this.refit(true))
    const closeup = $(root, "[data-closeup]")
    let pressed = { x: 0, y: 0 }
    closeup.addEventListener("pointerdown", ({ clientX: x, clientY: y }) => {
      pressed = { x, y }
    })
    closeup.addEventListener("click", ({ clientX: x, clientY: y, target }) => {
      const pushed = (target as HTMLElement).closest("[data-on]")
      // Rubbing at steam that is already gone is not a tap.
      if (pushed || Math.hypot(x - pressed.x, y - pressed.y) < 12) this.next()
    })
    root.addEventListener("click", (event) => {
      const target = event.target as HTMLElement
      if (target.closest("[data-language]")) this.switchLanguage()
      const level = levelOf(
        target.closest<HTMLElement>("[data-level]")?.dataset.level,
      )
      if (level) this.setLevel(level)
      if (target.matches("[data-sheet]") && !target.dataset.picking)
        target.hidden = true
      const button = target.closest<HTMLElement>("[data-copy-log]")
      if (button) void this.copyLog(button)
    })
    document.addEventListener("keydown", (event) => this.key(event))
    // A sheet is heard when it is picked up and when it is put down.
    const sheet = $(root, "[data-sheet]")
    new MutationObserver(() => sfx("paper", sheet.hidden ? 0 : 1)).observe(
      sheet,
      { attributeFilter: ["hidden"], attributes: true },
    )
    const { drawer } = this
    new MutationObserver(() => sfx("paper", drawer.open ? 1 : 0)).observe(
      drawer,
      { attributeFilter: ["open"], attributes: true },
    )
    // What is beside a drawer counts as the drawer. Not every browser closes
    // it for a tap there.
    drawer.addEventListener("click", (event) => {
      if (event.target === drawer && event.offsetX < 0) drawer.close()
    })
  }

  private get drawer() {
    return $<HTMLDialogElement>(this.root, "[data-drawer]")
  }

  /** Everything a tap can do that a keyboard does not do by itself. */
  private key(event: KeyboardEvent) {
    const { key, target } = event
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return
    // The browser sees to the keys in a drawer.
    if (this.drawer.open) return
    const box = $(this.root, "[data-note]")
    const sheet = $(this.root, "[data-sheet]")
    if (key === "Escape") {
      if (!box.hidden) box.hidden = true
      else if (!sheet.hidden)
        sheet.querySelector<HTMLElement>("[data-close], [data-cancel]")?.click()
      else if (this.root.dataset.mode === "play") {
        // Or the same press would close it.
        event.preventDefault()
        this.menu()
      }
      return
    }
    // A button that has the focus is pressed by the browser.
    const button = (target as HTMLElement).closest("button")
    if ((target as HTMLElement).closest("input, textarea, summary")) return
    if (button && (!button.matches("[data-on]") || /^( |Enter)$/.test(key)))
      return
    if (!box.hidden || !sheet.hidden) return
    const choices = $(this.root, "[data-choices]")
    if (choices.classList.contains("is-arriving")) return
    const buttons = [...choices.querySelectorAll<HTMLElement>("button")]
    if (/^[1-9]$/.test(key)) {
      buttons[Number(key) - 1]?.click()
      return
    }
    if (key !== " " && key !== "Enter" && key !== "ArrowRight") return
    event.preventDefault()
    this.reach.letGo()
    if (this.brake()) return
    const screen = $(this.root, "[data-screen]")
    if (this.moves.asks("title"))
      (screen.querySelector<HTMLElement>(".ui-primary") ?? screen).click()
    else if (this.moves.asks("tap") || this.moves.asks("choice")) {
      if (this.moves.asks("choice") && buttons.length === 1) buttons[0]?.click()
      else this.next()
    } else if (buttons.length === 1) buttons[0]?.click()
    else if (this.moves.asks("task") && !this.byHand) this.moves.answer("task")
  }

  /** What the start screen has over the sauna, while it is up. */
  startScreen: { dock: HTMLElement; title: HTMLElement } | null = null

  /** Told when the start screen comes up, changes size or goes away. */
  onStart: (() => void) | null = null
  /** Kept for as long as the night goes on, so that they stay fetched. */
  pictures: HTMLImageElement[] = []

  attach(textures: Phaser.Textures.TextureManager) {
    this.textures = textures
    this.portrait.attach(
      textures.get(FACES).getSourceImage() as HTMLImageElement,
    )
  }

  get frame() {
    return $(this.root, "[data-frame]")
  }

  /** Tells what happens to those who cannot see it. */
  private tell(text: string, who = "") {
    // It would be told long after, if they skip ahead of it.
    if (!this.clockwork.virtual && !this.rushing) this.aloud.say(text, who)
  }

  /** The page that is shown, and who it is from if it is the first. */
  private tellPage() {
    const name = $(this.root, "[data-name]").textContent
    this.tell(this.pages[this.page] ?? "", this.page === 0 ? name : "")
  }

  /** What can be done in the scene now, with a word for each. */
  private ways(): Way[] {
    if (!this.moves.canLook || this.clockwork.virtual) return []
    const ways: Way[] = []
    if (this.taskSpot)
      ways.push({
        act: () => {
          sfx("click")
          this.moves.answer("task")
        },
        label: $(this.root, "[data-task]").textContent,
      })
    for (const id of Object.keys(this.observe) as Speaker[])
      if (this.observe[id]?.length)
        ways.push({
          act: () => void this.study(id),
          label: t("Titta på {who}", { who: PEOPLE[id].name }),
        })
    return ways
  }

  /** Where the story stands, and what it is waiting for the player to do. */
  private snapshot() {
    return {
      book: this.book,
      chapter: this.chapter,
      clock: $(this.root, "[data-clock]").textContent,
      flags: this.flags,
      task: $(this.root, "[data-task]").textContent,
      waitingFor: this.moves.waitingFor,
      words: this.words,
    }
  }

  /** The text as the player reads it, in their language. */
  fill(text: string, values?: Values) {
    return t(text, values)
      .replaceAll("{name}", this.name)
      .replaceAll("{NAME}", this.name.toUpperCase())
  }

  /**
   * Notes something that the rest of the night depends on. With `tell` off,
   * who it has swayed is not shown until the next thing happens.
   */
  happened(what: Happening, tell = true) {
    this.flags = after(this.flags, what)
    if (tell) this.weigh()
  }

  /** Whether it matters yet who is on the keeper's side, and still can change. */
  private get takesSides() {
    const at = CHAPTERS.indexOf(this.chapter)
    return at > 0 && at <= CHAPTERS.indexOf("dawn") && !decided(this.flags)
  }

  /** From here on it matters who is on the keeper's side, and the apron says. */
  takeSides() {
    this.journal.add("takes sides")
    this.weigh()
    // Whoever has changed their mind already says the same, with a face.
    if (this.swayed.length === 0) this.toast("Att hålla reda på", SIDES)
    this.updateCount(true)
  }

  /** Shows whoever has changed their mind about the keeper since last time. */
  weigh() {
    const before = this.leanings
    const now = sides(this.flags)
    this.leanings = now.map(({ title }) => title)
    if (!this.takesSides) return
    for (const [index, side] of now.entries()) {
      if (side.title === before[index]) continue
      this.journal.add(`side: ${side.who.join(" ")} ${side.leaning}`)
      // A night that is being caught up with shows where it ended, in the apron.
      if (!this.clockwork.virtual) this.swayed.push(side)
    }
  }

  has(id: EntryId) {
    return this.book.includes(id)
  }

  private setLevel(level: Level) {
    chooseLevel(level)
    if (level !== this.level) {
      this.level = level
      this.journal.add(`> level: ${level}`)
      this.moves.did("level", `${level}`)
    }
    this.showLevel()
  }

  private showLevel() {
    for (const button of this.root.querySelectorAll<HTMLElement>(
      "[data-level]",
    ))
      button.setAttribute(
        "aria-pressed",
        `${button.dataset.level === `${this.level}`}`,
      )
    for (const note of this.root.querySelectorAll("[data-level-note]"))
      note.textContent = t(LADLES[this.level].text)
  }

  private asked(kind: MoveKind, answer: (value?: string) => void) {
    // It came to its end while the story was catching up.
    if (kind === "tap" && this.showing?.ended) answer()
  }

  /** Whether the player went on so lately that the finger is still there. */
  private get hasty() {
    return (
      !this.auto &&
      !this.clockwork.virtual &&
      performance.now() - this.tappedAt < HASTE
    )
  }

  /**
   * Answers that come up right after a tap are not to be hit by the next one,
   * which was meant for the line. They arrive first, and can be hit then.
   * The same goes for answers that come up where there were none: the panel
   * grows, and they are where the line was when the finger set out for it.
   */
  private settle(box: HTMLElement, fresh: boolean) {
    if (this.auto || this.clockwork.virtual) return
    if (!fresh && !this.hasty) return
    box.classList.add("is-arriving")
    setTimeout(() => box.classList.remove("is-arriving"), ARRIVAL)
  }

  /**
   * Notes that the player meets something, and whether they have before. What
   * is new is what they skip ahead to, so they stop there.
   */
  private meet(what: string) {
    this.known = this.seen.meet(what)
    if (!this.known) this.rush(false)
    else this.showRush()
  }

  /** Starts or stops skipping ahead. */
  private rush(on: boolean) {
    if (on !== this.rushing) this.journal.add(on ? "> skips ahead" : "> stops")
    this.rushing = on
    this.rested = 0
    this.scene.haste = on ? RUSH : 1
    this.showRush()
  }

  /** Stops skipping ahead at a tap, unless it was meant for something else. */
  private brake() {
    if (!this.rushing || this.moves.atLeisure || this.moves.asks("choice"))
      return false
    this.rush(false)
    if (!$(this.root, "[data-dialog]").hidden) this.tellPage()
    return true
  }

  /** The button to skip ahead, where there is something to skip. */
  private showRush() {
    const button = $(this.root, "[data-rush]")
    button.hidden = !this.rushing && !this.known
    button.classList.toggle("is-on", this.rushing)
    button.textContent = this.rushing ? t("Stanna") : `${t("Spola fram")} ▶▶`
  }

  /** Nothing is being said that could be skipped. */
  private unknow() {
    this.known = false
    this.showRush()
  }

  /** Waits for the player, or does it for them while they skip ahead. */
  private async glimpsed<T>(asked: Promise<T>, ms: number, act: () => void) {
    this.rested = 0
    this.glimpse = { act, ms }
    const answer = await asked
    this.glimpse = null
    return answer
  }

  /** Whether the player has something open in front of the story. */
  private get isAway() {
    return (
      this.drawer.open ||
      !$(this.root, "[data-sheet]").hidden ||
      !$(this.root, "[data-note]").hidden
    )
  }

  /** Goes on without a tap, if the player wants it to and has had the time. */
  private goByItself(seconds: number) {
    if (this.auto) return
    // It starts over, for them to find their way back into what it says.
    if (this.isAway) {
      this.rested = 0
      return
    }
    this.rested += seconds * 1000
    if (this.rushing) {
      const { glimpse } = this
      if (glimpse && this.rested >= glimpse.ms) {
        this.glimpse = null
        glimpse.act()
      }
      return
    }
    if (
      turnsItself() &&
      !this.typing &&
      this.moves.asks("tap") &&
      !this.showing &&
      !$(this.root, "[data-dialog]").hidden &&
      $(this.root, "[data-closeup]").hidden &&
      this.rested >= restFor(textSpeed(), this.pages[this.page] ?? "")
    )
      this.leaf()
  }

  private autoplay(act: () => void, ms: number) {
    if (this.auto && !this.clockwork.virtual) setTimeout(act, ms)
  }

  private logText() {
    return this.journal.text(this.snapshot(), this.moves.tape())
  }

  private async copyLog(button: HTMLElement) {
    const text = this.logText()
    if (!(await this.journal.copy(text, button)))
      this.showLog(
        text,
        t("Det gick inte att kopiera loggen. Markera allt och välj Kopiera."),
      )
  }

  /** The log for the player to copy by hand. */
  private showLog(text: string, label: string) {
    this.drawer.close()
    const box = $(this.root, "[data-note]")
    box.innerHTML = `
      <div class="name-card log-card">
        <p id="log-label">${label}</p>
        <pre class="log-text" role="region" aria-labelledby="log-label" tabindex="0"></pre>
        <div class="report-foot">
          <button class="ui-button ui-filled ui-primary" type="button" data-select>${t("Markera allt")}</button>
          <button class="ui-button ui-tonal" type="button" data-drop>${t("Stäng")}</button>
        </div>
      </div>`
    // Plain text and not a field, whose selection an iPhone may not show.
    const log = $(box, ".log-text")
    log.textContent = text
    box.hidden = false
    $(box, "[data-select]").addEventListener("click", () =>
      getSelection()?.selectAllChildren(log),
    )
    $(box, "[data-drop]").addEventListener("click", () => {
      getSelection()?.removeAllRanges()
      box.hidden = true
    })
  }

  /** Lets the player say what is wrong, marked at the moment they asked to. */
  private report(at: number) {
    const box = $(this.root, "[data-note]")
    if (!box.hidden) return
    box.innerHTML = `
      <form class="name-card">
        <div class="ui-field">
          <label class="ui-label" for="wrong-note">${t("Vad är fel här?")}</label>
          <span class="ui-field-container">
            <textarea id="wrong-note" rows="3" maxlength="500" placeholder="${t("En bugg, en rad som inte sitter, något som känns segt …")}" required></textarea>
          </span>
        </div>
        ${isCounted() && !asksNotTo() ? `<p>${t("Det du skriver skickas till den som gör spelet.")}</p>` : ""}
        <div class="report-foot">
          <button class="ui-button ui-filled ui-primary" type="submit" data-save>${t("Spara")}</button>
          <button class="ui-button ui-tonal" type="button" data-drop>${t("Avbryt")}</button>
        </div>
      </form>`
    box.hidden = false
    const input = $<HTMLTextAreaElement>(box, "textarea")
    input.focus()
    $(box, "[data-drop]").addEventListener("click", () => {
      box.hidden = true
    })
    $(box, "form").addEventListener("submit", (event) => {
      event.preventDefault()
      const text = input.value.trim().replace(/\s+/g, " ")
      if (!text) return
      this.moves.did("note", text, at)
      this.journal.add(`** NOTE: ${text}`)
      this.stats.add("note", this.about || this.moves.question, text)
      input.blur()
      box.innerHTML = `
        <div class="name-card">
          <p>${t("Sparat i loggen. Fortsätt spela, eller kopiera loggen och skicka den till den som gör spelet.")}</p>
          <div class="report-foot">
            <button class="ui-button ui-filled ui-primary" type="button" data-drop>${t("Fortsätt spela")}</button>
            <button class="ui-button ui-tonal" type="button" data-copy-log>${t("Kopiera logg")}</button>
          </div>
        </div>`
      $(box, "[data-drop]").addEventListener("click", () => {
        box.hidden = true
      })
    })
  }

  /** Notes what the player did for the statistics, in words. */
  private count(kind: MoveKind, asked: string, value: string) {
    if (kind === "look" || kind === "hear") this.stats.add(kind, "", value)
    if (kind !== "choice" && kind !== "evidence") return
    const prompt = (kind === "choice" && this.about) || asked
    if (value === ASKS) this.stats.answered("help", prompt, "")
    else if (kind === "evidence") {
      const shown = value
        .split("+")
        .map((id) => ENTRIES[id as EntryId]?.title ?? id)
      this.stats.answered(kind, prompt, shown.join(" + "))
    } else if (asked !== LISTENS.join(" | ")) {
      const options = asked.split(" | ")
      // With only one thing to say, nothing was chosen.
      if (options.length > 1)
        this.stats.answered(kind, prompt, options[Number(value)] ?? value)
    }
  }

  private progress(): Run {
    return {
      book: this.book,
      chapter: this.chapter,
      flags: this.flags,
      level: this.level,
      looked: Object.fromEntries(this.looked),
      name: this.name,
      words: this.words,
    }
  }

  mark(at: Crossroad) {
    saves.saveCrossroad(at, this.progress())
  }

  /** Begins a chapter, or picks up the moves of one that was restored. */
  save(chapter: Chapter, from?: string) {
    this.journal.add(`== ${chapter}`)
    this.chapter = chapter
    deepenMusic(DEPTHS[chapter] ?? 0)
    if (isCrossroad(chapter)) this.mark(chapter)
    // Told first, since nothing is counted while old moves are played again.
    if (chapter === "prologue" && !from && !this.resumed) this.stats.add("open")
    else this.stats.chapter(this.resumed)
    this.resumed = false
    this.moves.begin({ ...this.progress(), ...(from ? { from } : {}) })
  }

  private catchingUp(on: boolean) {
    this.rush(false)
    if (!on) {
      this.stopTyping()
      this.moves.remind()
      if (this.moves.asks("tap") || this.moves.asks("choice")) this.tellPage()
      else this.tell($(this.root, "[data-task]").textContent)
      // It goes on as the player wants it now, not as it was when they left.
      if (!this.moves.onStep) this.setLevel(chosenLevel())
    }
    this.scene.frozen = on
    this.journal.quiet = on
    this.stats.quiet = on
    this.root.classList.toggle("is-catching-up", on && !this.moves.onStep)
    hush(on)
  }

  /** Puts a chapter's beginning back. Its moves follow once it is played. */
  restore(saved: Omit<Run, "chapter" | "words"> & { words?: number }) {
    this.book = saved.book.filter((id) => id in ENTRIES)
    this.flags = knownFlags(saved.flags)
    this.leanings = sides(this.flags).map(({ title }) => title)
    this.sidesRead = this.leanings
    this.swayed = []
    this.looked = new Map(
      Object.entries(saved.looked ?? {}) as [Speaker, number][],
    )
    this.said.clear()
    this.name = saved.name
    this.words = saved.words ?? 0
    this.level = saved.moves
      ? (levelOf(saved.level) ?? OLD_LEVEL)
      : chosenLevel()
    // Only a saved night has moves. A crossroads or a test has none.
    this.resumed = saved.moves !== undefined
    this.moves.restore(saved)
    this.updateCount()
    $(this.root, "[data-pertti]").hidden = true
  }

  /** A sprite as a picture for the page. */
  private picture(name: string) {
    const frame = this.textures?.getFrame(ATLAS, name)
    const source = this.textures?.get(ATLAS).getSourceImage()
    const canvas = document.createElement("canvas")
    if (!frame || !source) return ""
    canvas.width = frame.cutWidth
    canvas.height = frame.cutHeight
    canvas
      .getContext("2d")
      ?.drawImage(
        source as HTMLImageElement,
        frame.cutX,
        frame.cutY,
        frame.cutWidth,
        frame.cutHeight,
        0,
        0,
        frame.cutWidth,
        frame.cutHeight,
      )
    return canvas.toDataURL()
  }

  /** A face as a picture, for where it does not have to move. */
  private face(id: Speaker, feeling: Feeling = "calm") {
    const cached = this.faces.get(`${id} ${feeling}`)
    if (cached) return cached
    const { textures } = this
    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")
    if (!textures || !context) return ""
    canvas.width = FACE
    canvas.height = FACE
    const from = (key: string, x: number, y: number) => {
      const source = textures.get(key).getSourceImage() as HTMLImageElement
      context.drawImage(source, x, y, FACE, FACE, 0, 0, FACE, FACE)
    }
    if (id === "gunde") {
      const frame = textures.getFrame(ATLAS, PEOPLE.gunde.frame)
      if (!frame) return ""
      from(ATLAS, frame.cutX + 1, frame.cutY + 1)
    } else {
      const { x, y } = faceAt(id, feeling, "rest")
      from(FACES, x, y)
    }
    const url = canvas.toDataURL()
    this.faces.set(`${id} ${feeling}`, url)
    return url
  }

  /** Called every frame. */
  everyFrame(seconds: number) {
    if (!this.clockwork.virtual) {
      this.now += seconds * this.scene.haste
      this.goByItself(seconds)
      this.ear?.listen(seconds)
      this.portrait.update(seconds)
    }
    this.frameUpdate()
  }

  /**
   * Whether the view may stay where the player moved it. Once the story goes
   * on it is only theirs for as long as they hold on to it, and not when
   * someone speaks, or the story could go on out of view.
   */
  private get looksAround() {
    if (this.moves.atLeisure) return true
    if (this.moves.asks("tap") || this.moves.asks("choice")) return false
    return !!this.drag?.panning
  }

  private frameUpdate() {
    const time = this.now
    const scene = this.scene
    if (!this.looksAround) scene.letGo()
    this.bubbles = this.bubbles.filter((bubble) => {
      const anchor = scene.anchor(bubble.who)
      if (time > bubble.until || !anchor) {
        bubble.element.remove()
        return false
      }
      const point = scene.project(anchor.x, anchor.y)
      bubble.element.style.left = this.within(bubble.element, point.x)
      // Below what is written at the top of the screen.
      bubble.element.style.top = `max(${point.y * 100}%, var(--safe-top, 0px) + 2.6rem)`
      return true
    })
    this.pointTip()
    const toast = $(this.root, "[data-toast]")
    if (!toast.hidden && time > this.toastUntil) {
      toast.classList.add("is-out")
      if (time > this.toastUntil + TOAST_FADE) toast.hidden = true
    }
    // One at a time, when there is no clue, tip, picture or sheet to read.
    if (
      this.swayed.length > 0 &&
      toast.hidden &&
      !this.root.querySelector(
        ":is([data-tip], [data-closeup], [data-sheet], [data-unveiled]):not([hidden])",
      )
    )
      this.sway(this.swayed.shift()!)
    for (const caption of this.captions) {
      if (!caption.at) continue
      const point = scene.project(caption.at.x, caption.at.y)
      caption.element.style.left = this.within(caption.element, point.x)
      caption.element.style.top = `${Math.min(80, Math.max(12, point.y * 100))}%`
    }
    const light = scene.lanternLight
    if (light) {
      const point = scene.project(light.x, light.y)
      const dark = $(this.root, "[data-dark]")
      const unit = dark.clientWidth / scene.viewWidth
      dark.style.setProperty("--unit", `${unit}px`)
      dark.style.setProperty("--lx", `${point.x * 100}%`)
      dark.style.setProperty("--ly", `${point.y * 100}%`)
    }
    this.showFreedom()
    // While something is to be chosen, a tap only leafs through the line.
    $(this.root, "[data-dialog] [data-on]").hidden = !this.moves.asks("tap")
    this.reach.offer(this.ways())
    this.reach.follow()
    const edge = $(this.root, "[data-edge]")
    const spot = this.taskSpot
    const point = spot ? scene.project(spot.x, spot.y - 20) : null
    const off = point && (point.x < 0.04 || point.x > 0.96)
    edge.hidden = !off || this.moves.asks("tap")
    if (point && off) {
      edge.dataset.side = point.x < 0 ? "left" : "right"
      edge.textContent = point.x < 0 ? "◀" : "▶"
    }
  }

  /** Marks someone to look at, but only while that is being taught. */
  private showFreedom() {
    const free = this.moves.canLook
    this.root.classList.toggle("is-free", free)
    this.root.classList.toggle("is-exploring", this.moves.asks("done"))
    const ids = Object.keys(this.observe) as Speaker[]
    // One is enough to show how it is done.
    this.scene.sights =
      free && this.lesson
        ? ids.filter((id) => this.isFresh(id)).slice(0, 1)
        : []
  }

  /** Whether a look at them would tell the keeper something new. */
  private isFresh(id: Speaker) {
    return !!this.observe[id]?.some((look) => !this.has(look.id))
  }

  /** Where to put the middle of something so that all of it is in view. */
  private within({ offsetParent, offsetWidth }: HTMLElement, x: number) {
    const half = (offsetWidth / (offsetParent?.clientWidth || 1)) * 50 + 2
    return `${Math.min(100 - half, Math.max(half, x * 100))}%`
  }

  clock(time: string) {
    $(this.root, "[data-clock]").textContent = time
    this.scene.setBridge(bridgeAt(time))
    this.scene.setHour(time)
  }

  date(text: string) {
    $(this.root, "[data-date]").textContent = t(text)
    // What he says is counted for one night only.
    if (text === NEXT_THURSDAY) $(this.root, "[data-pertti]").hidden = true
  }

  async ticking(from: string, to: string, ms = 1000) {
    const [h, m] = from.split(":").map(Number) as [number, number]
    const [h2, m2] = to.split(":").map(Number) as [number, number]
    for (let minute = h * 60 + m; minute <= h2 * 60 + m2; minute++) {
      this.clock(timeOf(minute))
      if (minute < h2 * 60 + m2) await this.wait(ms)
    }
  }

  mode(mode: string) {
    this.root.dataset.mode = mode
  }

  /** Colors the view like an old picture while something is remembered. */
  past(on: boolean) {
    this.root.dataset.past = `${on}`
  }

  dark(mode: Dark) {
    $(this.root, "[data-dark]").dataset.dark = mode
    this.scene.setDark(mode === "lamp" ? "none" : mode, mode === "lamp")
    if (mode === "blackout") this.music("none")
  }

  /**
   * What is played under it all, and how tense it is, from 0 to 3. The night
   * is uneasy from when the light has been out until the first chapter.
   */
  music(mood: Mood, stakes = 0) {
    const fresh = this.chapter === "prologue" && this.has("d2143")
    this.mood = mood === "night" && fresh ? "uneasy" : mood
    playMusic(this.mood, stakes)
  }

  /** Everything is quiet for a moment, for what comes after it to be heard. */
  async stillness(ms: number) {
    if (this.clockwork.virtual) return this.wait(ms)
    holdBreath(true)
    await this.wait(ms)
    holdBreath(false)
  }

  /** Lets it be felt in the hand, but only what the player is there for. */
  private buzz(pattern: number | number[]) {
    if (!this.auto && !this.clockwork.virtual) buzz(pattern)
  }

  /** `from` is where in the dark it comes from, for those with headphones. */
  sound(name: Sound, amount = 1, from?: Place) {
    // What is high up in the dark is far off, and what is low down is near.
    sfx(
      name,
      amount,
      from ? from[0] * 1.6 - 0.8 : 0,
      true,
      from ? 1 - from[1] : 0,
    )
    if (name === "steam") this.scene.puff(1)
    if (name === "megaSteam") this.scene.puff(2)
  }

  siren(seconds = 6, steady = false) {
    siren(seconds, steady)
  }

  wait(ms: number) {
    const haste = this.clockwork.virtual ? 1 : this.scene.haste
    return this.clockwork.wait(ms / this.speed / haste)
  }

  gain(id: EntryId, quiet = false) {
    if (this.has(id)) return false
    this.book.push(id)
    this.journal.add(`+ ${id}`)
    this.updateCount(true)
    if (quiet || this.whereabouts) return true
    const spec = ENTRIES[id]
    // Its title is enough. All of it would hide the faces, and is in the apron.
    this.toast(KINDS[spec.kind], spec.title)
    sfx(spec.kind === "deduction" ? "star" : "sparkle", 0.5)
    this.buzz(spec.kind === "deduction" ? [20, 60, 30] : 20)
    return true
  }

  /** Has the picture of who was where take the place of the clues. */
  places(whereabouts: Whereabouts | null) {
    this.whereabouts = whereabouts
    this.root.classList.toggle("has-places", !!whereabouts)
    this.updateCount()
  }

  private updateCount(bump = false) {
    const button = $(this.root, "[data-apron]")
    const count = this.book.length
    $(button, "[data-apron-count]").textContent = `${count}`
    button.setAttribute(
      "aria-label",
      t(count === 1 ? "Förklädet, 1 sak" : "Förklädet, {count} saker", {
        count,
      }),
    )
    if (this.whereabouts) button.setAttribute("aria-label", t(WHERE))
    if (!bump) return
    button.classList.remove("is-bump")
    void button.offsetWidth
    button.classList.add("is-bump")
  }

  /** Someone has changed their mind about the keeper. */
  private sway({ leaning, title, who }: Side) {
    const toast = $(this.root, "[data-toast]")
    const shown = this.fill(title)
    const feeling = FELT[leaning]
    toast.innerHTML = `<div>${who.map(() => `<i data-leaning="${leaning}"><img alt=""></i>`).join("")}</div><small>${t(SIDES)}</small><span></span>`
    for (const [index, image] of toast.querySelectorAll("img").entries())
      image.src = this.face(who[index]!, feeling)
    $(toast, "span").textContent = shown
    toast.dataset.leaning = leaning
    toast.hidden = false
    toast.classList.remove("is-in", "is-out")
    void toast.offsetWidth
    toast.classList.add("is-in")
    this.toastUntil = this.now + readingTime(shown)
    this.buzz(leaning === "with" ? 20 : [30, 50, 30])
    this.tell(shown, t(SIDES))
  }

  private toast(label: string, text: string) {
    this.dropTip()
    const toast = $(this.root, "[data-toast]")
    const shown = this.fill(text)
    delete toast.dataset.leaning
    toast.innerHTML = `<small></small><span></span><b>${t("Nytt i förklädet")}</b>`
    $(toast, "small").textContent = t(label)
    $(toast, "span").textContent = shown
    toast.hidden = false
    toast.classList.remove("is-in", "is-out")
    void toast.offsetWidth
    toast.classList.add("is-in")
    this.toastUntil = this.now + readingTime(shown)
    this.tell(shown, t("Nytt i förklädet"))
  }

  heat(level: number | null) {
    const meter = $(this.root, "[data-heat]")
    this.scene.setHeat(level ?? 0)
    const appears = meter.hidden && level !== null
    meter.hidden = level === null
    if (level === null) this.dropTip()
    if (appears && !this.flags.sawHeat) {
      this.happened("sawTheHeat")
      this.tip(
        "Här ser du hur varmt det är i bastun. Ju varmare det är, desto svårare är det att ljuga.",
      )
    }
    const pips = meter.querySelectorAll("i")
    pips.forEach((pip, index) => {
      pip.classList.toggle("is-on", level !== null && index < level)
    })
    if (level === null) return
    const said = t("Värme: {level} av {all}", { all: pips.length, level })
    if (meter.ariaLabel === said) return
    meter.ariaLabel = said
    this.tell(said)
  }

  /** Says what the heat is for, in a box that points at its meter. */
  private tip(text: string) {
    const tip = $(this.root, "[data-tip]")
    const shown = this.fill(text)
    tip.textContent = shown
    tip.hidden = false
    this.tell(shown)
    // They come up in the same place.
    $(this.root, "[data-toast]").hidden = true
    this.tipUntil = this.now + readingTime(shown)
    $(this.root, "[data-heat]").classList.add("is-pointed-at")
    this.pointTip()
  }

  /** The meter moves with the size of the window and of the text. */
  private pointTip() {
    const tip = $(this.root, "[data-tip]")
    if (tip.hidden) return
    // At its last mark, beside the task, which is in the way of the others.
    const mark = $(
      this.root,
      "[data-heat] i:last-of-type",
    ).getBoundingClientRect()
    const box = tip.getBoundingClientRect()
    tip.style.setProperty("--reach", `${Math.round(box.top - mark.bottom)}px`)
    tip.style.setProperty(
      "--at",
      `${Math.round(box.right - (mark.left + mark.right) / 2)}px`,
    )
  }

  /** The player has gone on, so the tip can go once it has been read. */
  private passTip() {
    if (this.now > this.tipUntil) this.dropTip()
  }

  private dropTip() {
    $(this.root, "[data-tip]").hidden = true
    $(this.root, "[data-heat]").classList.remove("is-pointed-at")
  }

  private setTask(label: string, kind = "task", values?: Values) {
    const task = $(this.root, "[data-task]")
    task.textContent = this.fill(label, values)
    task.dataset.kind = kind
    // The number of each statement would come before all that is said in one.
    if (!label.includes("{count}")) this.tell(task.textContent)
    if (kind === "explore" && this.lesson)
      task.insertAdjacentHTML("afterbegin", ICONS.look)
  }

  private icon(about: About) {
    if (about === "dark" || about === "ladder")
      return html(`<span class="book-icon">${ICONS[about]}</span>`)
    const image = document.createElement("img")
    image.alt = ""
    image.className = "book-icon"
    image.src = this.face(about)
    return image
  }

  private showBook(
    card: HTMLElement,
    sought: EntryId | Section["id"] | undefined,
    picked?: EntryId[],
    few?: EntryId[],
  ) {
    const list = $(card, "[data-book]")
    this.apron.render(list, this.book, {
      few,
      // A krona that has been sunk is no longer in the apron.
      fill: (text) =>
        text === ENTRIES.krona.text && this.flags.krona
          ? this.fill(
              "En krona från direktör Kallfors. Du fick den för att hålla pontonen mörk till 21:50. Nu ligger den på botten av vaken.",
            )
          : this.fill(text),
      icon: (about) => this.icon(about),
      opened: () => sfx("click", 0.3),
      picked,
      sought,
    })
    if (picked) this.apron.mark(list, picked)
    list
      .querySelector('[aria-expanded="true"]')
      ?.scrollIntoView({ block: "center" })
  }

  /** Opens a sheet to read, unless one is open. Gives the sheet if it did. */
  private open(title: string, body: string) {
    const sheet = $(this.root, "[data-sheet]")
    if (!sheet.hidden) {
      if (!sheet.dataset.picking) sheet.hidden = true
      return null
    }
    sheet.innerHTML = `
      <div class="sheet-card">
        <header class="sheet-head">
          <h2>${t(title)}</h2>
        </header>
        <div class="sheet-body">${body}</div>
        <footer class="sheet-foot">
          <button class="ui-button ui-tonal" type="button" data-close>${t("Stäng")}</button>
        </footer>
      </div>`
    sheet.hidden = false
    $(sheet, "[data-close]").addEventListener("click", () => {
      sheet.hidden = true
    })
    // Or the next key would press the button that opened it once more.
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur()
    return sheet
  }

  /**
   * Who is on the keeper's side, as the first question in the apron. Closed, it
   * shows their faces. Open, it says what the keeper has seen of each.
   */
  private sidesSection() {
    const count = onMySide(this.flags)
    const titles = sides(this.flags).map(({ title }) => title)
    const box = html(
      `<details class="book-section sides" data-sides data-enough="${enough(this.flags)}">
        <summary><span>${t(SIDES)}</span><b class="book-count">${t("{count} av {all}", { all: BENCH.length, count })}</b><div class="sides-faces"></div></summary>
        <p class="book-why">${t("Minst tre av dem måste säga som jag när polisen kommer.")}</p>
        <ul></ul>
      </details>`,
    ) as HTMLDetailsElement
    for (const { leaning, who, why } of sides(this.flags)) {
      const faces = () =>
        who.map((each) => {
          const face = html(`<i data-leaning="${leaning}"><img alt=""></i>`)
          $<HTMLImageElement>(face, "img").src = this.face(each, FELT[leaning])
          return face
        })
      const row = html(
        `<li data-leaning="${leaning}"><div></div><b>${t(LEANS[leaning])}</b><p></p></li>`,
      )
      $(row, "div").append(...faces())
      $(row, "p").textContent = this.fill(why)
      $(box, "ul").append(row)
      $(box, ".sides-faces").append(...faces())
    }
    // It lies open when there are too few, and has a dot when it has changed.
    const news = titles.some((title, index) => title !== this.sidesRead[index])
    box.open = !enough(this.flags)
    box.classList.toggle("has-new", news)
    this.sidesRead = titles
    $(box, "summary").addEventListener("click", () => {
      sfx("click", 0.3)
      for (const each of box.parentElement?.children ?? [])
        if (each !== box && each instanceof HTMLDetailsElement)
          each.open = false
    })
    return box
  }

  private sheet() {
    if (this.whereabouts) {
      const sheet = this.open(WHERE, "<div data-places></div>")
      if (!sheet) return
      $(sheet, ".sheet-card").classList.add("is-dark", "is-where")
      this.drawPlaces($(sheet, "[data-places]"), this.whereabouts)
      this.journal.add("> looks at who was where")
      return
    }
    const sheet = this.open("Förklädet", "<div data-book></div>")
    if (!sheet) return
    this.showBook(sheet, this.sought)
    if (this.takesSides) $(sheet, "[data-book]").prepend(this.sidesSection())
    if (this.has("d2143")) {
      const back = html(
        `<button class="ui-button ui-tonal" type="button" data-dark-again>${t("Tillbaka till mörkret")}</button>`,
      )
      back.addEventListener("click", () => {
        sheet.hidden = true
        this.darkAgain()
      })
      $(sheet, ".sheet-foot").prepend(back)
    }
    this.journal.add("> opens the apron")
  }

  private menu() {
    const at = performance.now()
    const { drawer } = this
    drawer.innerHTML = `
      <div class="ui-header">
        <h2 id="menu-title">${t("Meny")}</h2>
        <button class="ui-button ui-text" type="button" data-close aria-label="${t("Stäng")}" title="${t("Stäng")}">${ICONS.close}</button>
      </div>
      <div class="ui-content menu-rows">
        ${menuGroup(
          t("I kväll"),
          menuRow(
            "lines",
            `${t("Läs tillbaka")}<small>${t("Se vad som har sagts")}</small>`,
            true,
          ) +
            menuRow(
              "leave",
              `${t("Till startsidan")}<small>${t("Natten sparas där du är")}</small>`,
              true,
            ) +
            menuRow("restart", t("Börja från början")),
        )}
        ${menuGroup(t("Svårighetsgrad"), levelPicker())}
        ${menuGroup(
          t("Ljud och musik"),
          volumeRow("sound", t("Ljud"), soundVolume()) +
            volumeRow("music", t("Musik"), musicLevel()),
        )}
        ${menuGroup(
          t("Text och språk"),
          textSizeRow() +
            textSpeedRow() +
            menuSwitch(
              "turns",
              `${t("Bläddra av sig själv")}<small>${t("Nästa replik kommer när du har hunnit läsa")}</small>`,
            ) +
            languageRow(),
        )}
        ${menuGroup(
          t("Övrigt"),
          motionRow() +
            menuFold(
              t("Felsökning"),
              menuRow("wrong", t("Något är fel här")) +
                menuRow("copy-log", t("Kopiera logg")) +
                menuRow("show-log", t("Visa logg")),
            ) +
            menuFold(
              t("Statistik"),
              `<p>${t(COUNTED)}</p>${asksNotTo() ? `<p>${t(DECLINED)}</p>` : ""}${menuSwitch("counted", t("Dela hur det går"))}`,
            ),
        )}
      </div>`
    // Or the next key would press the button that opened it once more.
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur()
    drawer.showModal()
    $(drawer, "[data-close]").addEventListener("click", () => drawer.close())
    this.showLevel()
    for (const [name, set] of [
      ["sound", setSoundVolume],
      ["music", setMusicVolume],
    ] as const) {
      const range = $(drawer, `[data-volume="${name}"]`) as HTMLInputElement
      const field = range.closest<HTMLElement>(".menu-volume")!
      const tell = () => {
        const percent = Number(range.value)
        range.setAttribute("aria-valuetext", `${percent} %`)
        $(field, "output").textContent = `${percent} %`
        field.classList.toggle("is-off", percent === 0)
      }
      tell()
      range.addEventListener("input", () => {
        set(Number(range.value) / 100)
        tell()
      })
      // Once it is let go of, how loud that is can be heard.
      if (name === "sound")
        range.addEventListener("change", () => sfx("plink", 0.6))
    }
    readyComfort(drawer)
    toggled(drawer, "turns", turnsItself, setTurnsItself)
    // Nothing is sent then, so the switch has nothing to turn on.
    if (asksNotTo()) $(drawer, "[data-counted]").setAttribute("disabled", "")
    toggled(
      drawer,
      "counted",
      () => isCounted() && !asksNotTo(),
      (on) => {
        setCounted(on)
        if (!isCounted()) this.stats.drop()
      },
    )
    $(drawer, "[data-leave]").addEventListener("click", () => {
      this.openAgain()
    })
    $(drawer, "[data-restart]").addEventListener("click", () => {
      drawer.close()
      this.askRestart(() => this.startOver())
    })
    $(drawer, "[data-lines]").addEventListener("click", () => {
      drawer.close()
      this.readBack()
    })
    // A browser may say that it copied when it did not.
    $(drawer, "[data-show-log]").addEventListener("click", () =>
      this.showLog(
        this.logText(),
        t("Markera det du vill ha och välj Kopiera."),
      ),
    )
    $(drawer, "[data-wrong]").addEventListener("click", () => {
      drawer.close()
      this.report(at)
    })
  }

  /** Forgets the night, and opens the page again as if there had been none. */
  private startOver() {
    saves.forget()
    this.openAgain()
  }

  private openAgain() {
    this.stats.handOver()
    location.href = location.pathname
  }

  /** Shows what has been said lately, with the latest at the bottom. */
  private readBack() {
    const sheet = this.open("Det här har sagts", `<div class="said"></div>`)
    if (!sheet) return
    this.journal.add("> reads back")
    const list = $(sheet, ".said")
    for (const { kind, text, who } of this.said.lines) {
      const row = document.createElement("p")
      row.dataset.kind = kind
      row.classList.toggle("is-mine", isMine(who, kind))
      const name = this.nameOf(who, kind)
      if (name) {
        const label = document.createElement("b")
        label.textContent = name
        if (who) label.style.setProperty("--who", PEOPLE[who].color)
        row.append(label)
      }
      row.append(text)
      list.append(row)
    }
    if (!list.childElementCount)
      list.textContent = t("Ingen har sagt något än.")
    const body = $(sheet, ".sheet-body")
    body.scrollTop = body.scrollHeight
  }

  /** Opens the page again in the other language, at the same spot. */
  private switchLanguage() {
    chooseLanguage(other.id)
    if (this.root.dataset.mode === "play") saves.resumeAtOnce()
    this.openAgain()
  }

  private nameOf(who: Speaker | null, kind: LineKind) {
    if (who === "keeper")
      return mistakable(this.name)
        ? t("{name} (du)").replace("{name}", this.name)
        : this.name
    if (who) return t(PEOPLE[who].name)
    return kind === "radio"
      ? t("Radiotjänst")
      : kind === "thought"
        ? t("Du tänker")
        : kind === "choice"
          ? t("Du valde")
          : ""
  }

  /** Has the player pick from the apron, or ask for help with it. */
  private async present(
    prompt: string,
    count: 1 | 2,
    { expected, kept, lit, ruledOut, step }: Asking,
    note?: string,
    shownPrompt = this.fill(prompt),
  ): Promise<EntryId[] | "help" | "skip"> {
    const sheet = $(this.root, "[data-sheet]")
    sheet.dataset.picking = "true"
    this.journal.add(`evidence (${count}): ${prompt}`)
    sheet.innerHTML = `
      <div class="sheet-card is-picking">
        <header class="sheet-head">
          <small class="sheet-step">${t(count === 1 ? "Visa en ledtråd" : "Lägg ihop två ledtrådar")}</small>
          <h2 data-prompt></h2>
          <div class="sheet-held" data-held-row></div>
        </header>
        <div class="sheet-body">
          <p class="sheet-hint" data-hint hidden></p>
          <div data-book></div>
        </div>
        <footer class="sheet-foot sheet-actions">
          <button class="ui-button ui-filled ui-primary" type="button" data-show disabled></button>
          <button class="ui-button ui-tonal" type="button" data-cancel>${t("Inte än")}</button>
          <button class="ui-button ui-tonal ui-small think" type="button" data-think>${ICONS.help}<span>${t(step ? HELPS[step] : HELP)}</span></button>
        </footer>
      </div>`
    $(sheet, "[data-prompt]").textContent = shownPrompt
    const show = $<HTMLButtonElement>(sheet, "[data-show]")
    const answer = expected.slice(0, count)
    const picked = step === "answer" ? [...answer] : kept ? [kept] : []
    const held = $(sheet, "[data-held-row]")
    const ready = () => {
      show.disabled = picked.length !== count
      show.textContent = t(count === 1 ? "Visa" : "Lägg ihop")
      hold(held, picked, count, {
        fill: (text) => this.fill(text),
        icon: (about) => this.icon(about),
      })
    }
    ready()
    if (step && note) {
      const hint = $(sheet, "[data-hint]")
      hint.textContent = this.fill(note)
      hint.hidden = false
    }
    const think = $(sheet, "[data-think]")
    think.classList.toggle("is-lit", lit)
    think.hidden = step === "answer"
    const opened = performance.now()
    think.addEventListener("click", () => {
      if (step && performance.now() - opened < HELPED_MS) return
      this.moves.answer("evidence", ASKS)
    })
    const few = step === "few" || step === "answer"
    const missing = answer.find((id) => !picked.includes(id))
    this.showBook(
      sheet,
      // A hint opens the right section, but does not say which clue it is.
      step === "hint" && missing ? sectionOf(this.book, missing) : undefined,
      picked,
      few
        ? handful(this.book, answer, prompt).filter((id) => !ruledOut?.has(id))
        : undefined,
    )
    sheet.hidden = false
    const book = $(sheet, "[data-book]")
    book
      .querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: "center" })
    const toggle = (id: EntryId) => {
      const at = picked.indexOf(id)
      if (at >= 0) picked.splice(at, 1)
      // Once every place is taken, the last one is given to the new clue.
      else picked.splice(Math.min(picked.length, count - 1), 1, id)
      this.apron.mark(book, picked)
      ready()
      // What it says is unfolded, and may end up below the edge.
      if (at < 0)
        $(book, `[data-entry="${id}"]`).scrollIntoView({ block: "nearest" })
      sfx("click", 0.4)
    }
    sheet.querySelector(".sheet-card")!.addEventListener("click", (event) => {
      const chosen =
        (event.target as HTMLElement).closest<HTMLElement>(
          "[data-entry], [data-held]",
        )?.dataset ?? {}
      const id = chosen.entry ?? chosen.held
      if (id) toggle(id as EntryId)
    })
    this.autoplay(() => {
      picked.splice(0, picked.length, ...answer)
      ready()
      show.click()
    }, 120)
    show.addEventListener("click", () =>
      this.moves.answer("evidence", picked.join("+")),
    )
    $(sheet, "[data-cancel]").addEventListener("click", () =>
      this.moves.answer("evidence"),
    )
    const shown = await this.moves.ask("evidence", prompt)
    sheet.hidden = true
    delete sheet.dataset.picking
    if (shown === ASKS) {
      this.journal.add("> thinks it over")
      return "help"
    }
    if (shown === SKIPS) {
      this.journal.add("> skips it")
      return "skip"
    }
    const result = shown.split("+").filter(Boolean) as EntryId[]
    this.journal.add(`> shows ${result.join(" + ") || "nothing"}`)
    return result
  }

  /** Big letters over everything, and the face of whoever it is about. */
  async cutIn(
    text = LIAR,
    kind = "objection",
    who?: Speaker,
    feeling: Feeling = "scared",
  ) {
    const cut = $(this.root, "[data-cutin]")
    cut.dataset.kind = kind
    const face = $<HTMLImageElement>(cut, "[data-cut-face]")
    const acts = kind !== "objection"
    face.parentElement!.hidden = !who
    face.hidden = acts
    $(cut, "[data-cut-act]").hidden = !acts
    if (who) {
      face.src = this.face(who, feeling)
      cut.style.setProperty("--who", PEOPLE[who].color)
    }
    const shown = this.fill(text)
    $(cut, "b").textContent = shown
    this.tell(shown, who && acts ? this.nameOf(who, "line") : "")
    const ms = shout(shown)
    cut.style.setProperty("--shown", `${Math.round(ms)}ms`)
    cut.hidden = false
    cut.classList.remove("is-in")
    void cut.offsetWidth
    cut.classList.add("is-in")
    this.root.classList.remove("is-shaking")
    void this.root.offsetWidth
    this.root.classList.add("is-shaking")
    slam()
    this.buzz([35, 40, 90])
    // It is timed to the face, so it is not hurried even for who skips ahead.
    await this.clockwork.wait(ms / this.speed)
    cut.hidden = true
  }

  /**
   * Someone forgets how they usually speak, and shouts. It goes by itself, so
   * it is not a move, and a night that was saved before it still fits.
   */
  async outburst(who: Shouter, text: string, kind = "outburst") {
    this.journal.add(`${who} shouts: ${text}`)
    this.meet(`${who}: ${text}`)
    this.said.add({ kind: "line", text: this.fill(text), who })
    if (who === "pertti") this.countWords(this.fill(text))
    // Whatever was said before it is forgotten, by everyone.
    this.closeLine()
    const still = this.actOut(who)
    await this.cutIn(text, kind, who)
    still()
  }

  /**
   * Someone turns out to be someone else, as large as the screen. It stays up
   * behind what is said, until `veil`.
   */
  async unveil(who: Unveiled) {
    this.journal.add(`unveils ${who}`)
    this.closeLine()
    this.dropTip()
    const box = $(this.root, "[data-unveiled]")
    box.dataset.unveiled = who
    box.innerHTML = unveiledPicture(who)
    box.hidden = false
    slam()
    this.buzz([35, 40, 90])
    await this.wait(UNVEILING)
  }

  /** Goes back to the scene, while the story goes on. */
  veil() {
    const box = $(this.root, "[data-unveiled]")
    box.dataset.unveiled = ""
    void this.clockwork.wait(VEILING).then(() => {
      if (!box.dataset.unveiled) box.hidden = true
    })
  }

  /** Runs a face that shouts, until it is told to stop. */
  private actOut(who: Shouter) {
    const canvas = $<HTMLCanvasElement>(this.root, "[data-cut-act]")
    const context = canvas.getContext("2d")
    const textures = this.textures
    if (this.clockwork.virtual || !context || !textures) return () => {}
    const source = textures.get(ATLAS).getSourceImage() as HTMLImageElement
    // Tall hats and bare heads fill the strip alike, from the crown down.
    const { y } = headAt(textures.getFrame(ATLAS, shoutFrame(who, 0))!)
    canvas.style.setProperty("--crown", `${y}`)
    canvas.style.setProperty("--rows", `${SHOUT_CHIN - y}`)
    const draw = (at: number) => {
      const frame = textures.getFrame(ATLAS, shoutFrame(who, at))
      if (!frame) return
      const { cutHeight: h, cutWidth: w, cutX, cutY } = frame
      context.clearRect(0, 0, w, h)
      context.drawImage(source, cutX, cutY, w, h, 0, 0, w, h)
    }
    if (lessMotion()) {
      draw(INTRO)
      return () => {}
    }
    let at = 0
    draw(at)
    const running = window.setInterval(() => draw(++at), FRAME_MS)
    return () => clearInterval(running)
  }

  async testimony(
    title: string,
    statements: Statement[],
    hits: Hit[],
    options: {
      hint: () => Promise<void>
      lost: () => Promise<void>
      need?: number
      /** What is said each time they start over. The last one is kept to. */
      over: Remark[]
      /** Whether water can be thrown while they talk. */
      warm?: boolean
    },
  ) {
    for (const hit of hits.filter((item) => item.final))
      await this.remember(hit.evidence)
    this.rush(false)
    const testimony = new Testimony(statements.length, hits, options.need)
    const warm = !!options.warm
    const textOf = (at: number) => statements[at]?.text ?? ""
    /** How many times they have been through it, and what has been asked of. */
    let rounds = 0
    const pressed = new Set<number>()
    const follow = async (aftermath: Aftermath) => {
      for (const next of aftermath) {
        if (next.kind === "again") {
          if (warm) this.heat(next.heat)
          const { over } = options
          const said = over[Math.min(rounds++, over.length - 1)]
          if (said) await this.say(said.who, said.text, said.feeling)
        } else if (next.kind === "hint") await options.hint()
        else {
          const known = next.evidence.find((id) => this.has(id))
          const lie = textOf(next.at)
          await (known
            ? this.thought(
                "Det här stämmer inte: ”{lie}” Tänk på det här: {clue}",
                { clue: ENTRIES[known].text, lie },
              )
            : this.thought(WRONG, { lie }))
        }
      }
    }
    const think = async () => {
      const help = testimony.think()
      if (!help) return
      const { hit, step } = help
      await (step === "hint"
        ? this.thought(hit.hint ?? "")
        : this.thought(WRONG, { lie: textOf(hit.at) }))
    }
    const finish = (won: boolean) => {
      this.about = ""
      this.setTask("")
      this.sweat(false)
      this.music("night")
      if (warm) this.heat(1)
      return won
    }
    const lose = async () => {
      this.stats.missed("lost")
      this.happened("lostTestimony")
      this.setTask("")
      await this.thought("Nu har de slutat lyssna på mig.")
      await options.lost()
      return finish(false)
    }
    /** For those who would rather be told. */
    const skip = async () => {
      this.about = ""
      for (const hit of testimony.standing) await hit.run()
      return finish(true)
    }
    const warn = async () => {
      if (this.flags.warned) return
      this.happened("warnedOfMisses")
      await this.thought(
        "De börjar tröttna på mig. Har jag fel tre gånger slutar de lyssna.",
      )
    }
    if (warm) this.heat(1)
    this.setTask("Vittnesmål: {title}", "testimony", { title })
    if (!this.flags.taught) {
      this.happened("taughtTestimony")
      await this.narrate(TAUGHT[this.level])
    }
    while (!testimony.won) {
      const turn = testimony.turn(this.level)
      const { at, lie } = turn
      this.music("trial", turn.tension)
      const statement = statements[at]
      if (!statement) break
      const { text, who } = statement
      const disprove = place(DISPROVE, { lie: text })
      this.about = disprove
      const left = "●".repeat(PATIENCE - turn.misses) + "○".repeat(turn.misses)
      this.setTask(
        turn.spent
          ? "Vittnesmål: {title} · {count} · redan bemött"
          : "Vittnesmål: {title} · {count}",
        "testimony",
        {
          count: `${at + 1}/${statements.length}${turn.counts ? ` ${left}` : ""}`,
          title,
        },
      )
      this.journal.add(
        `testimony ${at + 1}/${statements.length} ${who}: ${text}`,
      )
      // Nobody's face tells who lies, so whoever speaks for long is as cross
      // about what is true.
      this.showLine(
        who,
        this.fill(rounds > 0 ? statement.again : text),
        "testimony",
        turn.sweats
          ? "uneasy"
          : who === "kallfors" && rounds > 0
            ? "angry"
            : statement.feeling,
      )
      this.sweat(turn.sweats)
      if (turn.sweats) this.bubble(who, SLIPS[who] ?? "Puh!")
      const { mutters } = statement
      if (mutters && !turn.picking && !pressed.has(at)) {
        this.faceWhom(mutters.who, mutters.text, who)
        this.bubble(mutters.who, mutters.text)
      }
      this.faceWhom(who, text, "keeper")
      leadMusic(who)
      this.scene.speaker = who
      this.lookCloser(who)
      if (warm && !this.flags.usedHeat) {
        this.happened("couldUseTheHeat")
        this.tip(
          "Tryck på ”Kasta på” för att höja värmen. Vid tre streck börjar den som ljuger svettas, men vid fyra går alla ut.",
        )
      }
      if (!turn.picking) {
        const pick = await this.choose(LISTENS, {
          auto: lie ? 1 : 0,
          keepLine: true,
          lit: turn.lit,
          more: pressed.has(at) ? "asked" : "open",
          warm,
        })
        if (pick === "more") {
          pressed.add(at)
          this.about = ""
          for (const said of statement.more)
            await this.say(said.who, said.text, said.feeling)
          continue
        }
        if (pick === 0) {
          await follow(testimony.next())
          continue
        }
        if (pick === "help") {
          await think()
          continue
        }
        if (pick === "skip") return skip()
        if (pick === "heat") {
          const { heat, kind } = testimony.water(
            await this.throwWater("steam", true),
          )
          if (kind === "warm" || kind === "tells") {
            this.heat(heat)
            if (kind === "tells")
              await this.thought(
                "Nu är det lagom varmt. Den som ljuger börjar svettas på ett annat sätt.",
              )
            continue
          }
          this.stats.add("wrong", disprove, "too hot")
          await this.tooHot(who)
          if (kind === "lost") return lose()
          if (turn.counts) await warn()
          continue
        }
      }
      const asking = testimony.ask(this.level, this.book)
      if (!asking) {
        await this.thought(
          "Det där kan jag inte motbevisa. Jag får lyssna vidare.",
        )
        continue
      }
      const shown = await this.present(
        disprove,
        1,
        asking,
        lie?.hint,
        this.fill(DISPROVE, { lie: text }),
      )
      if (shown === "help") {
        await think()
        continue
      }
      if (shown === "skip") return skip()
      const [id] = shown
      if (!id) continue
      const outcome = testimony.show(id, this.level, ENTRIES[id].about === who)
      this.about = ""
      if (outcome.kind === "proof") {
        await this.cutIn(LIAR, "objection", who)
        await caught(this.scene, who)
        await outcome.hit.run(id)
      } else if (outcome.kind === "dent") {
        sfx("tell", 0.6)
        stung(this.scene, who)
        await outcome.hit.run(id)
        if (!this.flags.dented) {
          this.happened("dented")
          await this.thought(
            "Det räckte inte. Jag behöver något som de inte kan bortförklara. Vi hör på resten.",
          )
        }
      } else if (outcome.kind === "beside") {
        this.stats.missed("near")
        await outcome.hit.run(id)
      } else if (outcome.kind === "miss" || outcome.kind === "lost") {
        this.stats.missed()
        sfx("womp", 0.5)
        this.wince()
        await this.say(
          who,
          rebuff(who, outcome.misses),
          outcome.misses > 1 ? "angry" : "doubtful",
        )
        if (outcome.kind === "lost") return lose()
        if (outcome.heard) await this.thought(MISSES[outcome.heard])
        if (turn.counts) await warn()
      } else {
        this.stats.missed("near")
        await this.thought(NEARLY[outcome.kind], { who: PEOPLE[who].name })
      }
      await follow(outcome.after)
    }
    return finish(true)
  }

  /** Too much water: they all have to go out and cool off. */
  private async tooHot(who: Speaker) {
    this.heat(5)
    this.sound("megaSteam")
    const cast = who === "gunde" ? null : who
    const seat = cast && this.scene.position(cast)
    if (cast && seat) void this.walk(cast, SPOT.saunaDoor)
    await this.narrate(
      "Det blev för varmt. Alla reser sig och går ut på däcket för att svalka sig.",
      "everyone",
    )
    this.heat(1)
    if (cast && seat) await this.walk(cast, seat, "sit")
    await this.narrate(
      "När de har satt sig igen är de tysta och trötta på dig.",
      "everyone",
    )
  }

  /** A question for the player to work out, and how many guesses are left. */
  private wonder(prompt: string) {
    // What is said of a guess is there to be read.
    this.rush(false)
    const used = (this.flags.guesses ?? 0) % GUESSES
    this.about = prompt
    this.setTask(prompt, "testimony")
    if (!counts(this.level)) return
    $(this.root, "[data-task]").append(
      ` ${"●".repeat(GUESSES - used)}${"○".repeat(used)}`,
    )
  }

  /** Shows at a glance that something was wrong, before it is said. */
  private wince() {
    const panel = $(this.root, "[data-panel]")
    panel.classList.remove("is-wrong")
    void panel.offsetWidth
    panel.classList.add("is-wrong")
    this.buzz([30, 50, 30])
  }

  /** A wrong guess. The others notice when there are too many. */
  private async guessed(text: string, values?: Values, picture?: string) {
    this.stats.missed()
    sfx("womp", 0.5)
    this.wince()
    if (counts(this.level)) this.happened("guessed")
    await (picture ? this.closeup(picture, text) : this.thought(text, values))
    if (!counts(this.level)) return
    const { guesses = 0 } = this.flags
    if (guesses === 1)
      await this.thought(
        "Jag borde inte gissa. Var tredje gång jag gissar fel tappar någon tron på mig.",
      )
    if (guesses % GUESSES === 0)
      await this.thought(
        "Nu har jag gissat fel tre gånger, och det har märkts.",
      )
  }

  /** The keeper knows something new. */
  private async concluded(gives: EntryId, told = ENTRIES[gives].text) {
    this.about = ""
    this.setTask("")
    this.gain(gives, true)
    sfx("star", 0.5)
    await this.thought(told)
  }

  /** Has the player point someone out. */
  async who(
    prompt: string,
    among: Speaker[],
    answer: Speaker,
    gives: EntryId,
    hint: string,
    trace?: Trace,
  ) {
    const lineup = new Lineup(among, answer)
    const keep = () => {
      if (trace) this.showLine(null, this.fill(trace.kept), "narration")
    }
    if (trace) await this.closeup(trace.picture, trace.text)
    keep()
    for (;;) {
      this.wonder(prompt)
      const { lit, people } = lineup
      const pick = await this.choose(
        people.map((id) => PEOPLE[id].name),
        {
          auto: people.indexOf(answer),
          faces: [...people],
          lit,
          step: lineup.step,
        },
      )
      if (pick === "skip") break
      if (pick === "help") {
        if (lineup.think()) await this.thought(hint)
        continue
      }
      const who = typeof pick === "number" ? people[pick] : undefined
      if (lineup.point(who)) break
      const why = who && trace?.not[who]
      await (why
        ? this.guessed(why, undefined, trace.picture)
        : this.guessed("Nej, det går inte ihop med det jag vet."))
      if (lineup.forgive(this.level)) await this.thought(hint)
      else keep()
    }
    await this.concluded(gives)
  }

  /** Has the player pick someone. Nobody is a wrong guess. */
  async pick<Id extends Speaker>(prompt: string, among: Id[]) {
    this.setTask(prompt, "hint")
    this.about = prompt
    const pick = await this.choose(
      among.map((id) => PEOPLE[id].name),
      { faces: [...among] },
    )
    this.about = ""
    this.setTask("")
    return among[typeof pick === "number" ? pick : 0]!
  }

  /** The places on the map, with whoever is there. A tap opens one. */
  private drawPlaces(
    box: HTMLElement,
    whereabouts: Whereabouts,
    picked?: { lit?: PlaceId | undefined; tapped: (place: PlaceId) => void },
  ) {
    box.className = "places"
    box.innerHTML = `
      ${placesRow(TOP)}
      <div class="places-map"><img alt="" src="${mapAddress()}"><img alt="" src="${mapAddress()}" data-light hidden></div>
      ${placesRow(BOTTOM)}
      <div class="place-told" aria-live="polite"><p>${t("Tryck på en plats för att se vad du hörde där.")}</p></div>`
    const light = $<HTMLElement>(box, "[data-light]")
    const show = (id: PlaceId) => {
      for (const each of box.querySelectorAll<HTMLElement>("[data-place]"))
        each.setAttribute("aria-pressed", `${each.dataset.place === id}`)
      const { h, w, x, y } = PLACES[id].at
      light.style.clipPath = `inset(${portion(y, MAP.height)} ${portion(MAP.width - x - w, MAP.width)} ${portion(MAP.height - y - h, MAP.height)} ${portion(x, MAP.width)})`
      light.hidden = false
      const told = $(box, ".place-told")
      told.replaceChildren(
        ...whereabouts.at(id).flatMap(({ says, who }) => {
          if (!says) return []
          const line = html(`<p class="place-says"><b></b> <span></span></p>`)
          $(line, "b").textContent = `${this.calls(who)}:`
          $(line, "span").textContent = this.fill(says)
          return [line]
        }),
        ...(whereabouts.notes.get(id) ?? []).map((note) => {
          const line = document.createElement("p")
          line.textContent = this.fill(note)
          return line
        }),
      )
      told.scrollIntoView({ block: "nearest" })
    }
    for (const button of box.querySelectorAll<HTMLElement>("[data-place]")) {
      const id = button.dataset.place as PlaceId
      const people = whereabouts.at(id)
      button.classList.toggle("is-lit", picked?.lit === id)
      $(button, "span").append(
        ...people.map(({ sure, who }) => {
          const face = html(`<i data-sure="${sure}"></i>`)
          face.append(this.icon(who))
          face.title = this.calls(who)
          return face
        }),
        // Someone was there with Tommy, and nobody has said who.
        ...(id === "ladder" ? [html(`<i class="place-nobody">?</i>`)] : []),
      )
      button.setAttribute(
        "aria-label",
        [
          t(PLACES[id].name),
          ...people.map(({ who }) => this.calls(who)),
          ...(id === "ladder" ? [t("någon till")] : []),
        ].join(", "),
      )
      button.addEventListener("click", () => {
        sfx("click", 0.4)
        show(id)
        picked?.tapped(id)
      })
    }
    return show
  }

  /**
   * Has the player point out the place that does not add up. Whatever they
   * pick is worth asking about, and help comes by itself.
   */
  async where(
    prompt: string,
    { answer, hint }: { answer: PlaceId; hint: string },
  ): Promise<PlaceId> {
    const { whereabouts } = this
    if (!whereabouts) return answer
    this.rush(false)
    this.closeLine()
    this.about = prompt
    const sheet = $(this.root, "[data-sheet]")
    let pointed: PlaceId | undefined
    while (!pointed) {
      const { help } = whereabouts
      sheet.dataset.picking = "true"
      sheet.innerHTML = `
        <div class="sheet-card is-picking is-dark is-where">
          <header class="sheet-head"><h2>${t(prompt)}</h2>${help ? `<p>${t(hint)}</p>` : ""}</header>
          <div class="sheet-body"><div data-places></div></div>
          <footer class="sheet-foot"><div class="moment-actions">
            <button class="ui-button ui-filled ui-primary" type="button" data-show disabled>${t("Det stämmer inte!")}</button>
            ${help === "place" ? "" : this.aside(false, help && "few")}
          </div></footer>
        </div>`
      const said = $<HTMLButtonElement>(sheet, "[data-show]")
      let at: PlaceId | undefined
      this.drawPlaces($(sheet, "[data-places]"), whereabouts, {
        lit: help === "place" ? answer : undefined,
        tapped: (id) => {
          at = id
          said.disabled = whereabouts.asked.has(id)
        },
      })
      said.addEventListener("click", () => this.moves.answer("evidence", at))
      sheet
        .querySelector("[data-aside]")
        ?.addEventListener("click", () => this.moves.answer("evidence", ASKS))
      sheet.hidden = false
      this.autoplay(() => this.moves.answer("evidence", answer), 150)
      const picked = await this.moves.ask("evidence", prompt)
      this.journal.add(`> points at ${picked}`)
      if (picked === ASKS) whereabouts.think()
      else pointed = picked === SKIPS ? answer : (picked as PlaceId)
    }
    sheet.hidden = true
    delete sheet.dataset.picking
    this.about = ""
    whereabouts.ask(pointed)
    return pointed
  }

  /** Shows the picture as it is now, once something in it has changed. */
  async wherever(text: string, at: PlaceId) {
    const { whereabouts } = this
    if (!whereabouts) return
    this.closeLine()
    const sheet = $(this.root, "[data-sheet]")
    sheet.dataset.picking = "true"
    sheet.innerHTML = `
      <div class="sheet-card is-picking is-dark is-where">
        <header class="sheet-head"><h2>${t(text)}</h2></header>
        <div class="sheet-body"><div data-places></div></div>
        <footer class="sheet-foot"><button class="ui-button ui-filled ui-primary" type="button" data-show>${t("Gå vidare")}</button></footer>
      </div>`
    this.drawPlaces($(sheet, "[data-places]"), whereabouts)(at)
    $(sheet, "[data-show]").addEventListener("click", () =>
      this.moves.answer("evidence"),
    )
    sheet.hidden = false
    sfx("star", 0.5)
    this.tell(t(text))
    this.autoplay(() => this.moves.answer("evidence"), 150)
    await this.moves.ask("evidence", text)
    sheet.hidden = true
    delete sheet.dataset.picking
  }

  /** Whom the keeper believes it was, when nobody can know yet. */
  async suspect(prompt: string) {
    this.setTask(prompt, "hint")
    this.about = prompt
    const pick = await this.choose(
      SUSPECTS.map((id) => PEOPLE[id].name),
      { faces: [...SUSPECTS] },
    )
    this.about = ""
    this.setTask("")
    if (typeof pick === "number") this.flags = suspecting(this.flags, pick)
  }

  /** Has the player set the clock to when something happened. */
  async setHands(
    prompt: string,
    answer: string,
    /** Where it says what the time was. */
    clue: EntryId,
    gives: EntryId,
    hint: string,
  ) {
    this.closeLine()
    const box = $(this.root, "[data-choices]")
    const hands = new Hands(answer)
    this.sought = sectionOf(this.book, clue)
    let helped: Step | undefined
    for (;;) {
      this.wonder(prompt)
      this.journal.add(`clock: ${prompt}`)
      box.dataset.count = ""
      box.dataset.kind = "hands"
      box.innerHTML = `
        <div class="hands">
          ${[-5, -1].map((by) => `<button class="ui-button ui-tonal" type="button" data-turn="${by}" aria-label="${t("{count} min tidigare", { count: -by })}">−${-by}</button>`).join("")}
          <output data-hands></output>
          ${[1, 5].map((by) => `<button class="ui-button ui-tonal" type="button" data-turn="${by}" aria-label="${t("{count} min senare", { count: by })}">+${by}</button>`).join("")}
        </div>
        <button class="ui-button ui-filled ui-primary" type="button" data-set>${t("Det var då")}</button>
        ${helped === "answer" ? "" : this.aside(false)}`
      const show = () => ($(box, "[data-hands]").textContent = hands.time)
      show()
      for (const button of box.querySelectorAll<HTMLElement>("[data-turn]"))
        button.addEventListener("click", () => {
          hands.turn(Number(button.dataset.turn))
          sfx("click", 0.5)
          show()
        })
      $(box, "[data-set]").addEventListener("click", () =>
        this.moves.answer("evidence", hands.time),
      )
      const aside = box.querySelector<HTMLElement>("[data-aside]")
      aside?.addEventListener("click", () =>
        this.moves.answer("evidence", aside.dataset.aside),
      )
      this.autoplay(() => this.moves.answer("evidence", answer), 120)
      const set = await this.moves.ask("evidence", prompt)
      this.journal.add(`> sets ${set}`)
      box.innerHTML = ""
      if (set === SKIPS) break
      const tell = async (step?: Step) => {
        this.sought = clue
        if (step === "hint") await this.thought(hint)
        if (step === "few") await this.thought(ENTRIES[clue].text)
      }
      if (set === ASKS) {
        helped = hands.think()
        await tell(helped)
      } else {
        const result = hands.set(set)
        if (result === "right") break
        await this.guessed(
          result === "dark"
            ? "Nej, då var det redan mörkt. Han måste ha skrivit det tidigare."
            : "Nej, det stämmer inte med det jag såg.",
        )
        const step = hands.forgive(this.level)
        if (step) await tell(step)
      }
      this.closeLine()
    }
    this.sought = undefined
    await this.concluded(gives)
  }

  /** The button that helps. */
  private aside(lit: boolean, step?: Step) {
    return `<button class="ui-button ui-tonal think${lit ? " is-lit" : ""}" type="button" data-aside="${ASKS}">${ICONS.help}<span>${t(step ? HELPS[step] : HELP)}</span></button>`
  }

  /** Plays what was heard at a moment in the dark once more. */
  private async echo({ from, id }: Moment) {
    const rhythm = { d2131: "..-", d2136: "-.--" }[id as string]
    if (rhythm)
      for (const sign of rhythm) {
        this.sound("schhh", sign === "-" ? 1 : 0.4, from)
        await new Promise((resolve) =>
          setTimeout(resolve, sign === "-" ? 700 : 320),
        )
      }
    else if (id === "d2134" || id === "d2142")
      for (let step = 0; step < 4; step++) {
        this.sound("click", 0.5, from)
        await new Promise((resolve) => setTimeout(resolve, 380))
      }
    else
      this.sound(
        id === "d2132"
          ? "creak"
          : id === "faintPaper"
            ? "scratch"
            : id === "sawFolding"
              ? "snap"
              : id === "yourPart"
                ? "thud"
                : "pop",
        1,
        from,
      )
  }

  /** The rows of the dark: what was heard, and who it was. */
  private darkRows(
    list: HTMLElement,
    all: Moment[],
    who: (moment: Moment) => { id?: Who | undefined; open: boolean },
  ) {
    list.replaceChildren(
      ...all.map((moment) => {
        const { id, open } = who(moment)
        const row = html(
          `<div class="moment"><button class="moment-heard" type="button"></button><button class="moment-who" type="button"></button></div>`,
        )
        const text = ROWS[moment.id] ?? ENTRIES[moment.id].title
        row.dataset.moment = moment.id
        row.classList.toggle("is-placed", !open && !!id)
        const [, at, heard] =
          /^(?:(\d\d:\d\d) )?(.*)$/.exec(this.fill(text)) ?? []
        $(row, ".moment-heard").append(
          ...(at ? [html(`<time>${at}</time>`), " "] : []),
          Object.assign(document.createElement("span"), { textContent: heard }),
        )
        $(row, ".moment-heard").addEventListener(
          "click",
          () => void this.echo(moment),
        )
        const slot = $<HTMLButtonElement>(row, ".moment-who")
        slot.disabled = !open
        slot.textContent = id ? this.calls(id) : t("Vem?")
        if (id) slot.prepend(this.icon(id))
        return row
      }),
    )
  }

  /** Lets the player hear the dark again, as far as they have understood it. */
  private darkAgain() {
    const sheet = this.open("I mörkret", `<div class="moments"></div>`)
    if (!sheet) return
    this.journal.add("> returns to the dark")
    $(sheet, ".sheet-card").classList.add("is-dark")
    // Nights from before Agda had a sitting of her own were through at two.
    const known = this.has("yourPart")
      ? LAST
      : (Math.min(LAST, this.flags.placed ?? 0) as 0 | Part)
    this.darkRows(
      $(sheet, ".moments"),
      moments(this.book, known),
      (moment) => ({
        id: moment.part <= known ? moment.who : undefined,
        open: false,
      }),
    )
  }

  /** Has the player put someone behind every sound they can account for. */
  async darkness(part: Part) {
    const prompt = WHOSE
    const timeline = new Timeline(moments(this.book, part), part)
    const sheet = $(this.root, "[data-sheet]")
    this.sought = part === 1 ? "alibi" : part === 2 ? "dark" : "known"
    this.closeLine()
    let skipped = false
    while (timeline.open.length > 0) {
      this.wonder(prompt)
      this.journal.add(`dark ${part}: ${timeline.open.map(({ id }) => id)}`)
      const { open } = timeline
      const picked: (Who | undefined)[] = open.map(() => undefined)
      let at = 0
      sheet.dataset.picking = "true"
      sheet.innerHTML = `
        <div class="sheet-card is-picking is-dark">
          <header class="sheet-head"><h2>${t(prompt)}</h2></header>
          <div class="sheet-body"><div class="moments"></div></div>
          <footer class="sheet-foot">
            <div class="people">${EVERYONE.map((id) => `<button type="button" data-person="${id}"><span></span></button>`).join("")}</div>
            <div class="moment-actions">
              <button class="ui-button ui-filled ui-primary" type="button" data-show>${t("Så var det")}</button>
              <button class="ui-button ui-tonal" type="button" data-cancel>${t("Inte än")}</button>
              ${this.aside(false)}
            </div>
          </footer>
        </div>`
      const list = $(sheet, ".moments")
      const show = $<HTMLButtonElement>(sheet, "[data-show]")
      const draw = () => {
        this.darkRows(list, timeline.moments, (moment) => {
          const index = open.indexOf(moment)
          return index < 0
            ? { id: timeline.placed.get(moment.id), open: false }
            : { id: picked[index], open: true }
        })
        for (const [index, { id }] of open.entries()) {
          const row = $(list, `[data-moment="${id}"]`)
          row.classList.toggle("is-next", index === at)
          $(row, ".moment-who").addEventListener("click", () => {
            at = index
            draw()
          })
        }
        show.disabled = picked.includes(undefined)
        list.querySelector(".is-next")?.scrollIntoView({ block: "nearest" })
      }
      for (const button of sheet.querySelectorAll<HTMLElement>(
        "[data-person]",
      )) {
        const id = button.dataset.person as Who
        button.prepend(this.icon(id))
        $(button, "span").textContent = this.calls(id)
        button.addEventListener("click", () => {
          picked[at] = id
          sfx("click", 0.4)
          const next = picked.indexOf(undefined)
          if (next >= 0) at = next
          draw()
        })
      }
      show.addEventListener("click", () =>
        this.moves.answer("evidence", picked.join("+")),
      )
      $(sheet, "[data-cancel]").addEventListener("click", () =>
        this.moves.answer("evidence"),
      )
      const aside = $(sheet, "[data-aside]")
      aside.addEventListener("click", () =>
        this.moves.answer("evidence", aside.dataset.aside),
      )
      sheet.hidden = false
      draw()
      this.autoplay(
        () =>
          this.moves.answer("evidence", open.map(({ who }) => who).join("+")),
        150,
      )
      const answer = await this.moves.ask("evidence", `dark ${part}`)
      this.journal.add(`> places ${answer || "nobody"}`)
      sheet.hidden = true
      delete sheet.dataset.picking
      if (answer === SKIPS) {
        skipped = true
        break
      }
      if (answer === ASKS) timeline.think()
      else if (!answer) {
        await this.freeLook({
          button: "Tillbaka till mörkret",
          label: "Titta i förklädet, och gå tillbaka när du vet.",
        })
      } else {
        const wrong = timeline.place(answer.split("+") as Who[])
        if (wrong > 0) {
          await this.guessed(
            wrong === 1
              ? "Det är nästan rätt. Men en av dem kan inte ha varit där."
              : "Nej. Flera av dem kan inte ha varit där.",
          )
          this.closeLine()
          timeline.forgive(this.level)
        }
      }
    }
    this.sought = undefined
    this.about = ""
    this.happened("placedPeople")
    this.setTask("")
    if (part === LAST && !skipped) await this.relive(timeline.moments)
  }

  /**
   * The dark once more, from first to last, now that there is someone behind
   * every sound in it. Each is heard from where it came.
   */
  private async relive(all: Moment[]) {
    const dark = $(this.root, "[data-dark]").dataset.dark as Dark | undefined
    // Only what the clock and the date say goes back, not the night itself.
    const clock = $(this.root, "[data-clock]")
    const date = $(this.root, "[data-date]")
    const now = { clock: clock.textContent, date: date.textContent }
    this.journal.add("the dark, as it was")
    this.dark("black")
    date.textContent = t(THURSDAY)
    await this.wait(500)
    for (const moment of all) {
      const heard = this.fill(ROWS[moment.id] ?? ENTRIES[moment.id].title)
      const [time] = /^\d\d:\d\d/.exec(heard) ?? []
      if (time) clock.textContent = time
      // A night that is being caught up with has no time to listen.
      if (!this.clockwork.virtual) void this.echo(moment)
      this.journal.add(`dark: ${moment.id} was ${moment.who}`)
      this.meet(`dark: ${moment.id}`)
      await this.captioned(
        `${heard} · ${this.nameOf(moment.who, "line")}`,
        null,
        1500,
        "sound",
      )
    }
    await this.wait(400)
    clock.textContent = now.clock
    date.textContent = now.date
    this.dark(dark ?? "none")
  }

  /** What the keeper calls people when placing them in the dark. */
  private calls(id: Who) {
    return id === "keeper" ? t("Jag") : this.shortName(id)
  }

  private shortName(id: Speaker) {
    return (
      t(PEOPLE[id].name)
        .split(" ")
        .at(id === "vivi" ? 0 : -1) ?? ""
    )
  }

  async deduce(
    prompt: string,
    first: EntryId | EntryId[],
    second: EntryId | EntryId[],
    gives: EntryId,
    hint: string,
    /** Good ideas that prove nothing yet, and what to say of them. */
    hunches: Partial<Record<EntryId, string>> = {},
    /** How the keeper says it to themselves, when not as the apron does. */
    told?: string,
  ) {
    const deduction = new Deduction(
      first,
      second,
      Object.keys(hunches) as EntryId[],
    )
    for (const half of deduction.halves) await this.remember(half)
    for (;;) {
      this.wonder(prompt)
      const asking = deduction.ask(this.level, this.book)
      const picked = await this.present(prompt, 2, asking, hint)
      if (picked === "help") {
        deduction.think()
        continue
      }
      if (picked === "skip") break
      const result = deduction.join(picked)
      if (result.kind === "right") break
      if (result.kind === "none") {
        await this.thought("Jag ska välja två saker som hör ihop.")
        continue
      }
      if (result.kind === "hunch") {
        this.stats.missed("near")
        await this.thought(hunches[result.id] ?? "")
        continue
      }
      await (result.right
        ? this.guessed(
            "”{clue}” har med saken att göra, men den andra har inte det.",
            { clue: ENTRIES[result.right].title },
          )
        : this.guessed(UNFIT[result.kind]))
      if (result.hint) await this.thought(hint)
    }
    await this.concluded(gives, told)
  }

  private async remember(ids: EntryId[]) {
    const [id] = ids
    if (!id || ids.some((each) => this.has(each))) return
    this.gain(id, true)
    await this.thought("Du minns: {clue}", { clue: ENTRIES[id].text })
  }

  private showLine(
    who: Faced | null,
    text: string,
    kind: LineKind,
    feelings: Feelings = "calm",
  ) {
    const dialog = $(this.root, "[data-dialog]")
    const face = $(dialog, "[data-face]")
    dialog.hidden = false
    dialog.dataset.kind = kind
    dialog.classList.toggle("is-mine", isMine(who, kind))
    this.spoken = delivery(text)
    this.moods = moodsOf(text, feelings)
    this.said.add({ kind, text: this.spoken.text, who })
    // The count of his words goes when someone else speaks.
    if (who !== "pertti") $(this.root, "[data-pertti]").hidden = true
    $(dialog, "[data-name]").textContent = this.nameOf(who, kind)
    face.hidden = !who
    if (who) face.style.setProperty("--who", PEOPLE[who].color)
    this.portrait.show(who, this.moods(0))
    this.voice =
      who && (kind === "line" || kind === "testimony") ? VOICES[who] : 0
    // Whoever sweated is done talking. Their light box would hide a narration.
    dialog.classList.remove("is-asking")
    this.sweat(false)
    this.split()
    this.reached = 0
    this.turnTo(0)
    this.tellPage()
  }

  /** Splits the line into pages that fit in the box as it is now. */
  private split() {
    const dialog = $(this.root, "[data-dialog]")
    const target = $(dialog, "[data-text]")
    const room = target.clientHeight
    this.boxSize = `${dialog.clientWidth}x${dialog.clientHeight}`
    // Letters may reach a little below the last line without being cut off.
    const fits = (part: string) => {
      target.textContent = part
      return target.scrollHeight <= room + 4
    }
    const { text } = this.spoken
    this.pages = room ? paginate(text, fits) : [text]
    this.beats = beatsOf(this.spoken, this.pages)
    this.starts = startsOf(text, this.pages)
  }

  private sweat(on: boolean) {
    $(this.root, "[data-dialog]").classList.toggle("is-sweating", on)
    this.portrait.shivers = on
  }

  /** What someone feels once they have come to a letter of a page. */
  private moodAt(page: number, letter: number) {
    return this.moods((this.starts[page] ?? 0) + letter)
  }

  private feel(page: number, letter: number) {
    const feeling = this.moodAt(page, letter)
    this.portrait.turn(feeling)
    const { dataset } = $(this.root, "[data-dialog]")
    if (dataset.feeling !== feeling) dataset.feeling = feeling
    return feeling
  }

  /** Splits the line again if the box or font changed, at the same words. */
  private refit(always = false) {
    const dialog = $(this.root, "[data-dialog]")
    const { clientHeight, clientWidth } = dialog
    if (!clientHeight) return
    if (!always && this.boxSize === `${clientWidth}x${clientHeight}`) return
    const { page, pages, reached } = this
    this.split()
    if (this.pages.join("\n") === pages.join("\n")) {
      if (!this.typing) this.stopTyping()
      return
    }
    const now = (old: number) => {
      const before = pages.slice(0, old).join(" ").length
      let end = 0
      const at = this.pages.findIndex((part) => {
        end += part.length + 1
        return end > before + 1
      })
      return at < 0 ? this.pages.length - 1 : at
    }
    const done = reached === pages.length - 1 && !this.moves.asks("tap")
    this.reached = done ? this.pages.length - 1 : now(reached)
    this.turnTo(page === pages.length - 1 && done ? this.reached : now(page))
    this.stopTyping()
  }

  private turnTo(page: number) {
    const dialog = $(this.root, "[data-dialog]")
    const target = $(dialog, "[data-text]")
    const count = this.pages.length
    const text = this.pages[page] ?? ""
    const number = $(dialog, "[data-page]")
    this.page = page
    this.rested = 0
    this.reached = Math.max(this.reached, page)
    number.hidden = count < 2
    number.textContent = `${page + 1}/${count}`
    target.textContent = ""
    let index = 0
    if (this.typing) clearInterval(this.typing)
    dialog.classList.add("is-typing")
    // All of it is there from the start, so that no word changes rows.
    const shown = document.createTextNode("")
    const rest = document.createElement("span")
    rest.className = "is-untyped"
    rest.textContent = text
    target.append(shown, rest)
    let pause = 0
    let silent = false
    let ticks = 0
    const beats = [...(this.beats[page] ?? [])]
    const { atOnce, tick, voiced } = typingAt(textSpeed(), this.spoken.slow)
    // What comes at once has the face that it ends with from the start.
    const first = atOnce ? (beats[0]?.[0] ?? text.length) - 1 : 0
    let face = this.feel(page, first)
    /** Steps since the face changed. */
    let worn = 0
    if (this.clockwork.virtual || this.rushing) {
      this.stopTyping()
      return
    }
    this.scene.talking = true
    this.typing = window.setInterval(() => {
      worn++
      if (pause-- > 0) {
        this.portrait.breathe(silent)
        return
      }
      const from = index
      index += atOnce ? text.length : 2
      // A breath after a sentence, and a shorter one after a comma.
      const stop = !atOnce && /[,.!?…](?=\s)/.exec(text.slice(from, index + 1))
      if (stop) {
        index = from + stop.index + 1
        pause = stop[0] === "," ? 3 : 7
        // A face that is gone at once is only a flicker.
        if (this.moodAt(page, index + 1) !== face)
          pause = Math.max(pause, Math.ceil(LEAST_WORN / tick) - worn)
      }
      const beat = beats.find(([at]) => at > from && at <= index)
      if (beat) {
        index = beat[0]
        pause = Math.round((beat[1] * BEAT_MS) / tick)
      }
      silent = pause * tick >= SILENCE
      shown.data = text.slice(0, index)
      const feeling = this.feel(page, index - 1)
      if (feeling !== face) {
        face = feeling
        worn = 0
      }
      this.portrait.say(text.slice(from, from + LETTERS))
      if (
        ticks++ % voiced === 0 &&
        this.voice &&
        /\p{L}/u.test(text[from] ?? "")
      )
        sfx("voice", this.voice * TREMBLE[feeling])
      rest.textContent = text.slice(index)
      if (index >= text.length) this.stopTyping()
    }, tick)
  }

  /** Turns to a page and shows all of it at once. */
  private showPage(page: number) {
    this.turnTo(page)
    this.stopTyping()
  }

  private stopTyping() {
    if (this.typing) clearInterval(this.typing)
    if (this.typing) this.rested = 0
    this.typing = null
    this.scene.talking = false
    const text = this.pages[this.page] ?? ""
    $(this.root, "[data-text]").textContent = text
    $(this.root, "[data-dialog]").classList.remove("is-typing")
    this.feel(this.page, text.length - 1)
    this.portrait.quiet()
  }

  private next() {
    if (this.brake() || this.steam?.covers) return
    this.tappedAt = performance.now()
    // With the answers up, a tap leafs through the line they are about.
    if (this.moves.asks("choice")) {
      if (this.pages.length > 1) {
        this.showPage((this.page + 1) % this.pages.length)
        this.tellPage()
      }
      return
    }
    if (this.typing) {
      this.stopTyping()
      return
    }
    this.leaf()
  }

  /** Turns to the next page of a line, or goes on to what comes after it. */
  private leaf() {
    const more = this.page < this.pages.length - 1
    const reading = $(this.root, "[data-closeup]").hidden
    if (more && reading && this.moves.asks("tap")) {
      this.turnTo(this.page + 1)
      this.tellPage()
    } else this.moves.answer("tap")
  }

  private async line(
    who: Faced | null,
    text: string,
    kind: LineKind,
    about?: Sight,
    values: Values = {},
    feelings: Feelings = "calm",
  ) {
    const said = plain(place(text, values))
    this.journal.add(`${who ?? kind}: ${said}`)
    this.meet(`${who ?? kind}: ${said}`)
    this.showLine(who, this.fill(text, values), kind, feelings)
    if (who) leadMusic(who)
    this.scene.speaker = who
    this.lookCloser(about ?? who)
    if (who === "pertti") this.countWords(this.spoken.text)
    this.autoplay(() => {
      this.showPage(this.pages.length - 1)
      this.next()
    }, 80)
    await this.glimpsed(
      this.moves.ask("tap", `${who ?? kind}: ${said}`),
      GLIMPSE.line,
      () => {
        this.showPage(this.pages.length - 1)
        this.moves.answer("tap")
      },
    )
    this.passTip()
    this.scene.speaker = null
  }

  /**
   * Moves in on whoever speaks, and stays there while it is told or thought
   * about. The keeper is heard, not looked at.
   */
  private lookCloser(at: Sight | null) {
    if (!at || at === "keeper") return
    this.scene.closeUp = at === "gunde" || at === "everyone" ? null : at
  }

  /** Turns whoever speaks towards whom they speak to, and the keeper back. */
  private faceWhom(who: Speaker, text: string, to?: Listener) {
    if (who === "gunde") return
    for (const { id, way } of this.talk.say(who, text, this.scene.people(), to))
      this.scene.turn(way, id)
  }

  /**
   * The face is not left out, so that nobody says anything without one. Whom it
   * is said to is only given where `Talk` would get it wrong.
   */
  say(who: Faced, text: string, feelings: Feelings, to?: Listener) {
    this.faceWhom(who, text, to)
    sfx("pop", 0.4)
    return this.line(who, text, "line", undefined, {}, feelings)
  }

  /**
   * The view stays on whoever spoke last, unless this is `about` someone else,
   * or about what can only be seen from further away.
   */
  narrate(text: string, about?: Sight) {
    return this.line(null, text, "narration", about)
  }

  thought(text: string, values?: Values) {
    return this.line(null, text, "thought", undefined, values)
  }

  /** What the wireless says. On the hour it gives the time first, in pips. */
  async radio(text: string, onTheHour = false) {
    sfx("needle", 0.4)
    tuneWireless(true, onTheHour)
    try {
      await this.line(null, text, "radio")
    } finally {
      tuneWireless(false)
    }
  }

  closeLine() {
    this.unknow()
    $(this.root, "[data-dialog]").hidden = true
    this.scene.speaker = null
    this.scene.closeUp = null
    this.scene.focus(this.taskFocus)
  }

  async choose(options: string[]): Promise<number>
  async choose(
    options: string[],
    how: Choosing,
  ): Promise<number | "heat" | "help" | "more" | "skip">
  async choose(
    options: string[],
    {
      auto = 0,
      faces,
      keepLine = false,
      lit,
      more,
      step,
      warm = false,
    }: Choosing = {},
  ) {
    this.unknow()
    this.talk.answer()
    if (!keepLine) this.journal.add(`choice: ${options.join(" | ")}`)
    if (keepLine) this.stopTyping()
    else this.showPage(this.pages.length - 1)
    $(this.root, "[data-dialog]").classList.add("is-asking")
    const box = $(this.root, "[data-choices]")
    const fresh = !box.hasChildNodes()
    box.innerHTML = options
      .map(
        (option, index) =>
          `<button class="ui-button ${index === 0 && (keepLine || options.length === 1) ? "ui-filled ui-primary" : "ui-tonal"}" type="button" data-choice="${index}">${escape(this.fill(option))}</button>`,
      )
      .join("")
    for (const [index, id] of (faces ?? []).entries())
      $(box, `[data-choice="${index}"]`).prepend(this.icon(id as Who))
    if (more)
      box.insertAdjacentHTML(
        "beforeend",
        `<button class="ui-button ui-tonal more" type="button" data-choice="${PRESSES}"${more === "asked" ? " disabled" : ""}>${t(MORE)}</button>`,
      )
    if (warm)
      box.insertAdjacentHTML(
        "beforeend",
        `<button class="ui-button ui-tonal warm" type="button" data-choice="${HEATS}">${t("Kasta på")}</button>`,
      )
    // Once it has given the answer away, there is nothing more it can do.
    if (lit !== undefined && step !== "answer")
      box.insertAdjacentHTML(
        "beforeend",
        this.aside(lit, step).replace("data-aside", "data-choice"),
      )
    box.dataset.count = `${options.length}`
    box.dataset.kind = keepLine ? "testimony" : faces ? "people" : ""
    this.settle(box, fresh)
    // Answers that are new are heard. A testimony's are always the same.
    if (!keepLine) {
      sfx("pop", 0.25)
      this.tell(
        options.map((option) => this.fill(option)).join(" / "),
        t("Välj"),
      )
    }
    this.autoplay(() => {
      this.showPage(this.pages.length - 1)
      $(box, `[data-choice="${auto}"]`).click()
    }, 120)
    for (const button of box.querySelectorAll<HTMLElement>("[data-choice]"))
      button.addEventListener("click", () => {
        const { choice } = button.dataset
        // "Next" shows the rest of a statement before it goes on.
        if (
          keepLine &&
          choice === "0" &&
          this.reached < this.pages.length - 1
        ) {
          this.showPage(this.reached + 1)
          this.tellPage()
        } else this.moves.answer("choice", choice)
      })
    const answer = await this.moves.ask("choice", options.join(" | "))
    if (answer === HEATS) this.dropTip()
    else this.passTip()
    sfx("click")
    this.buzz(8)
    box.innerHTML = ""
    if (answer === ASKS) {
      this.journal.add("> thinks it over")
      return "help"
    }
    if (answer === PRESSES) {
      this.journal.add("> asks for more")
      return "more"
    }
    if (answer === SKIPS || answer === HEATS) {
      this.journal.add(answer === HEATS ? "> throws water" : "> skips it")
      return answer === HEATS ? "heat" : "skip"
    }
    const picked = Number(answer)
    this.journal.add(`> picks ${options[picked]}`)
    if (!keepLine) {
      this.said.add({
        kind: "choice",
        text: this.fill(options[picked] ?? ""),
        who: null,
      })
      this.closeLine()
    }
    return picked
  }

  private countWords(text: string) {
    const words = text
      .split(/\s+/)
      .filter((word) => /[\p{L}\d]/u.test(word)).length
    this.words += words
    // A word or two is all he ever says. The count is for when he says more in
    // one go than he usually does in a day.
    if (words > PERTTIS_DAY) this.showWords()
    else $(this.root, "[data-pertti]").hidden = true
  }

  private showWords() {
    const badge = $(this.root, "[data-pertti]")
    badge.hidden = false
    badge.textContent = t("Pertti: {count} ord i kväll", {
      count: this.words,
    })
    badge.classList.remove("is-bump")
    void badge.offsetWidth
    badge.classList.add("is-bump")
  }

  /**
   * Waits for the player to do something that can only be done in one way. It
   * is done for them if they skip ahead, but not past someone to look at.
   */
  private chored(label: string, act: () => void) {
    const met = this.seen.meet(`task: ${label}`)
    if (!met) this.rush(false)
    const asked = this.moves.ask("task", label)
    const looks = Object.keys(this.observe).some((id) =>
      this.isFresh(id as Speaker),
    )
    return looks ? asked : this.glimpsed(asked, GLIMPSE.task, act)
  }

  walk(who: Cast, to: Point, pose: Pose = "stand", flip?: boolean) {
    return this.scene.walk(who, to, pose, flip)
  }

  async task(
    label: string,
    at: Point,
    options: { act?: Chore; flip?: boolean; ms?: number; pose?: Pose } = {},
  ) {
    this.closeLine()
    this.taskLabel = label
    this.setTask(label)
    this.journal.add(`task: ${label}`)
    this.taskSpot = at
    this.scene.setHotspot(at)
    const keeper = this.scene.position("keeper")
    const width = this.scene.viewWidth
    const gap = keeper ? keeper.x - at.x : 0
    this.taskFocus =
      Math.abs(gap) > width * 0.4
        ? {
            x:
              Math.abs(gap) > width * 0.75
                ? at.x + Math.sign(gap) * width * 0.3
                : at.x + gap / 2,
            y: 122,
          }
        : null
    this.scene.focus(this.taskFocus)
    this.autoplay(() => this.moves.answer("task"), 200)
    await this.chored(label, () => this.moves.answer("task"))
    this.journal.add("> does the task")
    this.taskSpot = null
    this.taskFocus = null
    this.scene.setHotspot(null)
    this.scene.focus(null)
    this.setTask("")
    await this.scene.walk(
      "keeper",
      { x: at.x, y: Math.max(at.y, SPOT.deck.y) },
      options.pose ?? (options.act ? "stand" : "work"),
      options.flip,
    )
    if (options.act) await chore(this.scene, options.act)
    else if (options.pose !== "stand") await this.wait(options.ms ?? 700)
    this.scene.setPose("keeper", "stand")
    this.talk.answer()
  }

  /**
   * Lets the player look around until they go on. It is taught once, in the
   * `lesson`. After that the quiet and the button are enough to know it by.
   */
  async freeLook({
    button,
    label = "",
    lesson = false,
  }: {
    button: string
    label?: string
    lesson?: boolean
  }) {
    this.closeLine()
    this.lesson = lesson
    this.taskLabel = label
    this.setTask(label, "explore")
    this.journal.add(`free look: ${label}`)
    const box = $(this.root, "[data-choices]")
    const fresh = !box.hasChildNodes()
    box.dataset.count = ""
    box.dataset.kind = "explore"
    box.innerHTML = `<button class="ui-button ui-tonal" type="button" data-done><span></span>${ICONS.next}</button>`
    $(box, "[data-done] span").textContent = this.fill(button)
    this.settle(box, fresh)
    $(box, "[data-done]").addEventListener("click", () =>
      this.moves.answer("done"),
    )
    this.autoplay(() => $(box, "[data-done]").click(), 150)
    await this.moves.ask("done", label)
    this.journal.add(`> ${button}`)
    this.lesson = false
    box.innerHTML = ""
    this.setTask("")
  }

  /** Pokes the swan. It is only for fun, so it is not one of the moves. */
  private poke() {
    const squawk = SQUAWKS[this.pokes++ % SQUAWKS.length] ?? ""
    this.journal.add("> pokes the swan")
    this.bubbles = this.bubbles.filter((bubble) => {
      if (bubble.who === "gunde") bubble.element.remove()
      return bubble.who !== "gunde"
    })
    this.scene.flap()
    if (squawk === "HSSSS!") sfx("hiss")
    else sfx("quack", squawk.split(" ").length)
    this.bubble("gunde", squawk, 1300)
  }

  private touch(event: MouseEvent) {
    const game = this.root.querySelector("#ladles-game canvas")
    if (!game) return
    const rect = game.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    const poked = !this.ear && this.scene.onSwan(x, y)
    if (poked) this.poke()
    if (this.brake()) return
    if (this.moves.asks("choice")) {
      this.journal.add("> taps the scene, but a choice is open")
      return
    }
    if (this.moves.asks("tap") || this.typing) {
      this.next()
      return
    }
    if (this.ear) return
    if (!this.moves.canLook) {
      this.journal.add("> taps the scene, but the story is busy")
      return
    }
    const pick = this.scene.pick(x, y)
    const hit = pick?.kind === "hotspot" ? "the hotspot" : pick?.id
    this.journal.add(
      `> taps ${hit ?? "nothing"} at ${Math.round(x * 100)}%,${Math.round(y * 100)}%`,
    )
    if (!pick) return
    if (pick.kind === "hotspot") {
      sfx("click")
      this.moves.answer("task")
      return
    }
    // Once there is no more to learn about him, he can be poked in peace.
    if (poked && !this.isFresh(pick.id)) return
    void this.study(pick.id)
  }

  private async study(id: Speaker) {
    const looks = this.observe[id]
    if (!looks?.length) return
    // What is new comes first.
    const seen = this.looked.get(id) ?? 0
    const turns = looks.map((_, turn) => (seen + turn) % looks.length)
    const index =
      turns.find((turn) => !this.has(looks[turn]!.id)) ?? turns[0] ?? 0
    const look = looks[index]
    if (!look) return
    this.moves.did("look", id)
    this.looked.set(id, index + 1)
    const choices = $(this.root, "[data-choices]")
    choices.hidden = true
    if (look.steamy) await this.closeup(look.steamy, look.text, true)
    else await this.line(null, look.text, "narration", id)
    if (!this.gain(look.id)) sfx("click", 0.4)
    choices.hidden = false
    this.closeLine()
    // Now they know, and need not be told again.
    if (this.lesson) this.taskLabel = ""
    this.lesson = false
    this.setTask(this.taskLabel, this.moves.asks("done") ? "explore" : "task")
  }

  bubble(who: Speaker, text: string, ms = 2400) {
    const element = html(`<div class="bubble" data-kind="${who}"></div>`)
    element.textContent = this.fill(text)
    $(this.root, "[data-bubbles]").append(element)
    this.tell(element.textContent, this.nameOf(who, "line"))
    this.bubbles.push({ element, until: this.now + ms / 1000, who })
  }

  async caption(text: string, at: Point | null, ms = 2400, kind = "sound") {
    this.journal.add(`${kind}: ${text}`)
    this.meet(`${kind}: ${text}`)
    await this.captioned(this.fill(text), at, ms, kind)
  }

  /** A caption whose words are in the player's language already. */
  private async captioned(
    shown: string,
    at: Point | null,
    ms: number,
    kind: string,
  ) {
    this.said.add({ kind: "sound", text: shown, who: null })
    this.tell(shown)
    for (const old of this.captions) old.element.classList.add("is-gone")
    const element = html(`<div class="caption" data-kind="${kind}"></div>`)
    element.textContent = shown
    element.style.setProperty("--letters", `${element.textContent.length}`)
    if (!at) {
      element.style.left = "50%"
      element.style.top = "45%"
    }
    $(this.root, "[data-captions]").append(element)
    const caption = { at, element }
    this.captions.push(caption)
    this.frameUpdate()
    await this.wait(Math.max(ms, glance(shown)))
    element.classList.add("is-gone")
    void this.clockwork.wait(600).then(() => {
      element.remove()
      this.captions = this.captions.filter((item) => item !== caption)
    })
  }

  /** A picture to look at. A `steamy` one has to be wiped before it is read. */
  async closeup(svg: string, text: string, steamy = false) {
    this.journal.add(`closeup: ${text}`)
    if (steamy) this.closeLine()
    this.meet(`closeup: ${text}`)
    const box = $(this.root, "[data-closeup]")
    box.innerHTML = `<div class="closeup-card">${svg}<p></p><span class="dialog-next" aria-hidden="true">▼</span>${ON}</div>`
    $(box, "p").textContent = this.fill(text)
    this.said.add({ kind: "narration", text: this.fill(text), who: null })
    box.hidden = false
    sfx("chime")
    if (steamy) this.cover(box)
    this.tell(steamy ? t("Gnugga bort imman") : this.fill(text))
    // A toast is behind the picture, so it waits until it can be read.
    const left = this.toastUntil - this.now
    this.toastUntil = Infinity
    this.autoplay(() => {
      this.steam?.clear(0)
      this.next()
    }, 150)
    await this.glimpsed(
      this.moves.ask("tap", `closeup: ${text}`),
      GLIMPSE.closeup,
      () => {
        this.steam?.clear(0)
        this.moves.answer("tap")
      },
    )
    this.steam = null
    this.toastUntil = this.now + left
    box.hidden = true
  }

  private cover(box: HTMLElement) {
    const card = $(box, ".closeup-card")
    const picture = $<SVGSVGElement>(card, "svg")
    const { height, width } = picture.viewBox.baseVal
    card.classList.add("is-steamy")
    const bare = () => {
      card.classList.remove("is-steamy")
      this.tell($(card, "p").textContent)
    }
    const steam = new Steam(height / width, () => {
      bare()
      sfx("sparkle", 0.4)
    })
    this.steam = steam
    const pane = document.createElement("div")
    pane.className = "steam-pane"
    pane.style.setProperty("--picture-ratio", String(width / height))
    picture.replaceWith(pane)
    pane.append(picture, steam.canvas)
    const wipe = html(
      `<div class="steam-wipe"><span>${t("Gnugga bort imman")}</span><button class="ui-button ui-tonal" type="button">${t("Torka av")}</button></div>`,
    )
    wipe.addEventListener("click", (event) => {
      event.stopPropagation()
      if (!(event.target as HTMLElement).closest("button")) return
      steam.clear()
      bare()
    })
    card.append(wipe)
  }

  /** Has the player throw a ladle of water on the stones. */
  async throwWater(
    sound: "megaSteam" | "steam" = "steam",
    /** Whether it matters how much, so that the player has to say. */
    measured = false,
  ) {
    this.closeLine()
    this.setTask(
      measured
        ? "Svep kort för lite vatten, långt för mycket"
        : "Svep uppåt för att kasta på",
    )
    this.journal.add("throw water")
    const box = $(this.root, "[data-choices]")
    box.dataset.count = ""
    box.dataset.kind = ""
    const fresh = !box.hasChildNodes()
    box.innerHTML = measured
      ? `<button class="ui-button ui-tonal" type="button" data-throw="1">${t("Lite vatten")}</button><button class="ui-button ui-tonal" type="button" data-throw="2">${t("Mycket vatten")}</button>`
      : `<button class="ui-button ui-filled ui-primary" type="button" data-throw="1">${t("Kasta på")}</button>`
    this.settle(box, fresh)
    const toss = (force = 1) => {
      this.buzz(force > 1 ? 30 : 15)
      this.moves.answer("task", `${force}`)
    }
    for (const button of box.querySelectorAll<HTMLElement>("[data-throw]"))
      button.addEventListener("click", () => toss(Number(button.dataset.throw)))
    const ladle = new Ladle(
      $(this.root, "[data-view]"),
      this.picture("ladle"),
      toss,
    )
    this.autoplay(toss, 200)
    // On the way to the bucket already, so that the throw comes at once.
    const ready = this.scene.walk("keeper", SPOT.bucket, "stand", true)
    this.byHand = measured
    const thrown = await (measured
      ? this.moves.ask("task", "throw water")
      : this.chored("throw water", toss))
    const force = Number(thrown) || 1
    this.byHand = false
    this.journal.add(`> throws ${force}`)
    ladle.close()
    box.innerHTML = ""
    this.setTask("")
    await ready
    await throwLadle(this.scene, force)
    this.sound(sound, force > 1 ? 1.3 : 1)
    if (force > 1) this.scene.puff(2)
    await this.wait(700)
    this.scene.hold("keeper", null)
    this.scene.setPose("keeper", "stand")
    return force
  }

  /** Begins or stops listening in the dark. */
  listen(on: boolean) {
    this.ear?.close()
    this.ear = null
    // Listening is something to do, but it can be skipped once more.
    if (on) this.rush(false)
    if (!on) {
      this.setTask("")
      return
    }
    this.setTask(
      "Dra genom mörkret för att höra bättre. Med hörlurar hör du var det kommer ifrån.",
      "hint",
    )
    this.ear = new Ear(
      $(this.root, "[data-ear]"),
      $(this.root, "[data-touch]"),
      ({ id }) => {
        if (this.clockwork.virtual || this.caught) return
        this.moves.did("hear", id)
        this.catchSound(id)
      },
    )
  }

  private catchSound(id: EntryId) {
    this.caught = true
    this.ear?.catch(id)
    sfx("sparkle", 0.3)
    const text = this.fill(ENTRIES[id].text)
    this.said.add({ kind: "sound", text, who: null })
    this.tell(text)
    this.gain(id, true)
  }

  /**
   * Something heard in the dark. It comes through in the end even to those who
   * listen somewhere else. Of what is `faint`, only one can be caught.
   */
  async hear(
    text: string,
    at: Place,
    {
      faint = [],
      kind = "sound",
      ms = 3000,
    }: {
      faint?: Faint[]
      kind?: string
      ms?: number
    } = {},
  ) {
    this.journal.add(`${kind}: ${text}`)
    this.caught = false
    this.meet(`${kind}: ${text}`)
    this.ear?.begin(at, this.fill(text), kind, faint)
    this.tell(this.fill(text))
    await this.wait(ms * 0.55)
    this.ear?.clear()
    this.said.add({ kind: "sound", text: this.fill(text), who: null })
    await this.wait(ms * 0.45)
    if (this.caught) await this.wait(1800)
    this.ear?.hushed()
  }

  async title(lines: string[], tap = "Tryck för att fortsätta", kind = "") {
    this.journal.add(`title: ${lines.join(" / ")}`)
    const screen = this.openScreen()
    screen.innerHTML =
      kind === "cover"
        ? startCard(
            "cover",
            `${levelPicker()}<button class="ui-button ui-filled ui-primary" type="button">${escape(t(tap))}</button>`,
          )
        : `<div class="title-card" data-kind="${kind}">${lines
            .map((line) =>
              line === GAME_TITLE
                ? `<p class="game-logo">${logo()}</p>`
                : `<p>${escape(this.fill(line))}</p>`,
            )
            .join(
              "",
            )}<small><button type="button" data-on>${escape(t(tap))}</button></small></div>`
    this.showLevel()
    this.tell(lines.map((line) => this.fill(line)).join(". "))
    // A title that came up under a tapping finger stays to be read.
    const hasty = this.hasty
    const shownAt = performance.now()
    // The cover has a button to begin with. Any other card is tapped away.
    const button = screen.querySelector<HTMLElement>(".ui-primary") ?? screen
    const go = (event: Event) => {
      if (hasty && event.isTrusted && performance.now() - shownAt < ARRIVAL)
        return
      this.tappedAt = performance.now()
      this.moves.answer("title")
    }
    button.addEventListener("click", go)
    const rest = kind === "cover" ? this.simmer(screen) : null
    this.autoplay(() => button.click(), 150)
    if (kind !== "cover") this.meet(`title: ${lines.join(" / ")}`)
    await this.glimpsed(
      this.moves.ask("title", lines.join(" / ")),
      GLIMPSE.title,
      () => this.moves.answer("title"),
    )
    button.removeEventListener("click", go)
    if (kind === "cover") {
      // The night has been waiting behind the cover until now.
      this.stats.chapter(false)
      if (!this.auto && !this.clockwork.virtual && this.isNewcomer())
        await this.setUp(screen)
    }
    this.fadeScreen(rest)
  }

  private openScreen() {
    const screen = $(this.root, "[data-screen]")
    this.fading?.()
    screen.hidden = false
    return screen
  }

  /** Lets what comes next show through, rather than cutting to it. */
  private fadeScreen(rest: (() => void) | null) {
    const screen = $(this.root, "[data-screen]")
    const gone = () => {
      if (this.fading !== gone) return
      this.fading = null
      rest?.()
      screen.classList.remove("is-leaving")
      screen.hidden = true
    }
    this.fading = gone
    // The view goes back to following the story before the next set opens.
    this.startScreen = null
    this.onStart?.()
    if (this.auto || this.clockwork.virtual) {
      gone()
      return
    }
    screen.classList.add("is-leaving")
    setTimeout(gone, SCREEN_FADE)
  }

  /** Lets the sauna be seen behind the screen, with steam now and then. */
  private simmer(screen: HTMLElement) {
    screen.dataset.open = ""
    const title = $(screen, ".start-title")
    const dock = $(screen, ".start-dock")
    this.readySound($(screen, "[data-sound-switch]"))
    this.startScreen = { dock, title }
    // How tall they are depends on the language, the font and the level.
    const watch = new ResizeObserver(() => this.onStart?.())
    watch.observe(title)
    watch.observe(dock)
    this.onStart?.()
    this.scene.puff(1)
    const steam = window.setInterval(() => this.scene.puff(1), 3200)
    return () => {
      clearInterval(steam)
      watch.disconnect()
      delete screen.dataset.open
    }
  }

  private readySound(button: HTMLElement) {
    const show = () => {
      const on = soundVolume() > 0
      button.setAttribute("aria-pressed", String(on))
      $(button, "b").textContent = on ? t("på") : t("av")
    }
    show()
    button.addEventListener("click", () => {
      switchSound(soundVolume() === 0)
      show()
      sfx("plink", 0.6)
    })
  }

  chapterCard(name: string, title: string, time: string) {
    this.talk.end()
    return this.title([name, title, time], "Tryck för att börja", "chapter")
  }

  async startMenu(chapterName: string, before: string[]) {
    const screen = this.openScreen()
    const name = escape(chapterName)
    screen.innerHTML = startCard(
      "menu",
      `<button class="ui-button ui-filled ui-primary" type="button" data-go="continue" aria-label="${t("Fortsätt: {chapter}", { chapter: name })}"><b>${t("Fortsätt")}</b><small>${name}</small></button>
      <button class="ui-button ui-tonal" type="button" data-go="restart">${t("Börja från början")}</button>`,
    )
    this.autoplay(() => $(screen, '[data-go="continue"]').click(), 150)
    const rest = this.simmer(screen)
    // Listened for on the screen itself. The night goes on before a tap is
    // done, and what comes up on the screen next would be tapped away by it.
    const choice = await new Promise<string>((resolve) =>
      screen.addEventListener("click", (event) => {
        const { go } =
          (event.target as HTMLElement).closest<HTMLElement>("[data-go]")
            ?.dataset ?? {}
        if (go === "continue") resolve(go)
        else if (go === "restart") this.askRestart(() => resolve(go))
      }),
    )
    if (choice === "continue" && before.length > 0 && !this.auto)
      await this.tellBefore(screen, before)
    this.fadeScreen(rest)
    return choice
  }

  /** Reminds the player of what has happened, before the night goes on. */
  private async tellBefore(screen: HTMLElement, before: string[]) {
    const lines = before.map((line) => `<p>${escape(t(line))}</p>`).join("")
    const sheet = this.open(
      "Det här har hänt",
      `<div class="said">${lines}</div>`,
    )
    if (sheet) await this.putDown(screen, sheet)
  }

  /** Waits at something laid over the start screen, which leads on from it. */
  private async putDown(screen: HTMLElement, sheet: HTMLElement) {
    // What was chosen on it is chosen, so it does not come back below.
    $(screen, ".start-dock").classList.add("is-done")
    const go = $(sheet, "[data-close]")
    go.textContent = t("Fortsätt")
    go.classList.replace("ui-tonal", "ui-filled")
    go.classList.add("ui-primary")
    go.focus()
    // It can be put down in more ways than with its button.
    await new Promise<void>((resolve) => {
      const watch = new MutationObserver(() => {
        if (!sheet.hidden) return
        watch.disconnect()
        resolve()
      })
      watch.observe(sheet, { attributeFilter: ["hidden"], attributes: true })
    })
  }

  /** Whether nothing of the night has been seen in this browser. */
  private isNewcomer() {
    return (
      this.seen.isEmpty &&
      !saves.hasEnding() &&
      Object.keys(saves.crossroads()).length === 0
    )
  }

  /** Lets a new player see to it that they can read, before there is a lot to. */
  private async setUp(screen: HTMLElement) {
    const sheet = this.open(
      "Innan vi börjar",
      `<p>${t("Ställ in spelet som du vill ha det, eller fortsätt direkt. Du kan ändra dig i menyn om det behövs.")}</p>
      <div class="menu-card">${textSizeRow()}${textSpeedRow()}${motionRow()}</div>`,
    )
    if (!sheet) return
    this.journal.add("> sets up the game")
    this.about = "the first settings"
    $(sheet, ".sheet-card").classList.add("is-setup")
    readyComfort(sheet)
    await this.putDown(screen, sheet)
    this.about = ""
  }

  /** A night that is under way is not thrown away by a stray tap. */
  private askRestart(restart: () => void) {
    const box = $(this.root, "[data-note]")
    box.innerHTML = `
      <div class="name-card">
        <p>${t("Vill du börja från början? Natten du spelar försvinner.")}</p>
        <div class="report-foot">
          <button class="ui-button ui-filled ui-primary" type="button" data-sure>${t("Börja om")}</button>
          <button class="ui-button ui-tonal" type="button" data-drop>${t("Avbryt")}</button>
        </div>
      </div>`
    box.hidden = false
    $(box, "[data-sure]").addEventListener("click", () => {
      box.hidden = true
      restart()
    })
    $(box, "[data-drop]").addEventListener("click", () => {
      box.hidden = true
    })
  }

  async askName() {
    const screen = this.openScreen()
    screen.innerHTML = `
      <form class="name-card">
        <p>${t("Du är badmästare, och det är aldrig någon som frågar vad du heter.")}</p>
        <p>${t("Men i natt kommer någon att dö här, med ditt namn på läpparna.")}</p>
        <div class="ui-field">
          <label class="ui-label" for="keeper-name">${t("Vad heter du?")}</label>
          <span class="ui-field-container">
            <input id="keeper-name" maxlength="14" autocomplete="off" autocapitalize="words" autocorrect="off" enterkeyhint="done" spellcheck="false" placeholder="${t("Ditt namn")}" required>
          </span>
        </div>
        <button class="ui-button ui-filled ui-primary" type="submit">${t("Det är jag")}</button>
      </form>`
    const form = $<HTMLFormElement>(screen, "form")
    const input = $<HTMLInputElement>(screen, "input")
    input.focus()
    if (this.auto) input.value = "Saga"
    this.autoplay(() => form.requestSubmit(), 100)
    form.addEventListener("submit", (event) => {
      event.preventDefault()
      const value = input.value.trim()
      if (value) this.moves.answer("name", value)
    })
    const name = await this.moves.ask("name", "name")
    input.blur()
    this.fadeScreen(null)
    this.name = name
    return name
  }

  /** Plays scenes that run by themselves. A tap goes on to the next one. */
  async film(shots: Shot[]) {
    this.rush(false)
    this.closeLine()
    this.setTask("")
    this.mode("film")
    // What is already playing goes on, and the night's if nothing is.
    if (this.mood === "none") this.music("night")
    this.scene.film(true)
    const film = $(this.root, "[data-film]")
    const leave = (event: Event) => {
      const skips = (event.target as HTMLElement).closest("[data-skip-film]")
      this.moves.answer("tap", skips ? LEAVES : "")
    }
    film.classList.add("is-cut")
    film.hidden = false
    film.addEventListener("click", leave)
    for (const shot of shots) if (await this.show(shot, film)) break
    film.removeEventListener("click", leave)
    film.hidden = true
    this.scene.film(false)
    this.mode("play")
  }

  /** Plays one scene. True if the player wants to go past the rest. */
  private async show(
    { past = false, run, set, slug }: Shot,
    film: HTMLElement,
  ) {
    this.journal.add(`film: ${slug}`)
    const showing = { ended: false }
    const paper = $(film, "[data-paper]")
    let over = false
    // Once the scene is cut off, what it waits for never comes.
    const live = <T>(wait: Promise<T>) =>
      new Promise<T>((resolve) => {
        void wait.then((value) => {
          if (!over) resolve(value)
        })
      })
    const wait = (ms: number) => live(this.wait(ms))
    const titled = (text: string) => {
      $(film, "[data-slug]").textContent = this.fill(text)
      this.tell(this.fill(text))
    }
    const reel: Reel = {
      cut: async (change, next) => {
        film.classList.add("is-cut")
        await wait(FILM_CUT)
        this.clearBubbles()
        change()
        titled(next)
        film.classList.remove("is-cut")
      },
      paper: async (lines) => {
        paper.innerHTML = "<p></p>".repeat(lines.length)
        paper.hidden = false
        await wait(500)
        for (const [index, line] of lines.entries()) {
          const row = paper.children[index]
          sfx("scratch", 0.4)
          this.tell(this.fill(line))
          for (const letter of this.fill(line)) {
            if (row) row.textContent += letter
            await wait(55)
          }
          await wait(350)
        }
        await wait(1700)
      },
      say: async (who, text) => {
        const shown = this.fill(text)
        const ms = 1300 + shown.length * 45
        sfx("pop", 0.3)
        this.clearBubbles()
        this.bubble(who, text, ms)
        await wait(ms + 300)
      },
      wait,
      walk: (who, to, pose, flip) => live(this.walk(who, to, pose, flip)),
    }
    this.scene.goTo(null)
    this.scene.setSnow(false)
    set()
    this.scene.snapCamera()
    film.dataset.past = `${past}`
    paper.hidden = true
    titled(slug)
    this.showing = showing
    const tapped = this.moves.ask("tap", `film: ${slug}`)
    film.classList.remove("is-cut")
    this.autoplay(() => this.moves.answer("tap"), 80)
    void run(reel).then(() => {
      if (over) return
      showing.ended = true
      if (!this.clockwork.virtual) this.moves.answer("tap")
    })
    const answer = await tapped
    over = true
    this.showing = null
    film.classList.add("is-cut")
    if (answer === LEAVES) this.journal.add("> skips the rest")
    await this.wait(FILM_CUT)
    this.clearBubbles()
    this.scene.closeUp = null
    return answer === LEAVES
  }

  private clearBubbles() {
    for (const { element } of this.bubbles) element.remove()
    this.bubbles = []
  }

  /** The last thing that was seen, as a picture for the end card. */
  private portray() {
    try {
      this.scene.game.renderer.snapshot((shot) => {
        const picture =
          this.root.querySelector<HTMLImageElement>("[data-picture]")
        if (!picture || !(shot instanceof HTMLImageElement)) return
        picture.src = shot.src
        picture.hidden = false
      })
    } catch {
      // Without it the card is as it was.
    }
  }

  end(result: Ending, lines: string[]) {
    this.journal.add(`end: ${result}`)
    this.rush(false)
    this.stats.end(result)
    this.portray()
    const suspect = suspected(this.flags)
    const seen = saves.see(result)
    const marks = saves.crossroads()
    const screen = this.openScreen()
    screen.innerHTML = `
      <div class="end-card">
        <header class="sheet-head">
          <h1 tabindex="-1" data-heading></h1>
        </header>
        <div class="sheet-body">
          <img class="end-picture" data-picture alt="" hidden />
          <p class="end-seen" data-seen></p>
          <div class="end-lines" data-lines></div>
          <h2>${t("Vägskälen")}</h2>
          <p data-more>${t("Gå tillbaka till ett vägskäl och välj annorlunda, så slutar natten kanske på ett annat sätt.")}</p>
          <div class="end-roads" data-roads></div>
          <h2>${t("Förklädet")} <small data-count></small></h2>
          <div data-book></div>
        </div>
        <footer class="sheet-foot end-foot">
          <button class="ui-button ui-tonal" type="button" data-again>${t("Börja om från början")}</button>
        </footer>
      </div>`
    $(screen, "[data-heading]").textContent = t(ENDINGS[result])
    $(screen, "[data-seen]").textContent = t(
      "Du har sett {seen} av {all} slut.",
      { all: Object.keys(ENDINGS).length, seen: seen.length },
    )
    for (const line of [...lines, ...(suspect ? [RECALL[suspect]] : [])]) {
      const p = document.createElement("p")
      p.textContent = this.fill(line)
      $(screen, "[data-lines]").append(p)
    }
    $(screen, "[data-count]").textContent = t("{count} av {all}", {
      all: Object.keys(ENTRIES).length,
      count: this.book.length,
    })
    $(screen, "[data-more]").hidden =
      seen.length === Object.keys(ENDINGS).length
    this.showBook(screen, undefined)
    $(screen, "[data-again]").addEventListener("click", () => this.startOver())
    return new Promise<Crossroad>((resolve) => {
      for (const at of CROSSROADS) {
        const row = document.createElement("p")
        row.textContent = t(crossroadText(at, this.flags))
        const mark = marks[at]
        if (mark) {
          const button = document.createElement("button")
          button.className = "ui-button ui-filled ui-primary"
          button.dataset.back = at
          button.type = "button"
          button.textContent = t("Gå tillbaka hit")
          button.addEventListener("click", () => {
            screen.hidden = true
            screen.innerHTML = ""
            this.restore(mark)
            resolve(at)
          })
          row.append(button)
        }
        $(screen, "[data-roads]").append(row)
      }
    })
  }
}
