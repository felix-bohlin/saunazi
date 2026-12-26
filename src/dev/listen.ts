import { measure, type Measure } from "../audio/measure.ts"
import { LEADS, type Mood } from "../audio/music.ts"
import type { Place } from "../audio/rooms.ts"
import { play, TAKES } from "../audio/samples.ts"
import { OF_THE_GAME, SFX, type SfxName } from "../audio/sfx.ts"
import type { Synth } from "../audio/synth.ts"
import {
  bandIsHere,
  bareSound,
  calmAir,
  crackle,
  deepenMusic,
  emptyHall,
  leadMusic,
  playMusic,
  sendBandAway,
  setSoundVolume,
  sfx,
  shelter,
  siren,
  slam,
  soundVolume,
  startSound,
  theBand,
  theRecordings,
  tuneWireless,
  tryRecording,
} from "../sound.ts"
import { button, choice, el, quiet } from "./elements.ts"

const NAMES = (Object.keys(SFX) as SfxName[]).toSorted()

const PLACES: [string, string][] = [
  ["sauna", "In the sauna"],
  ["ice", "Out on the ice"],
  ["", "Nowhere"],
]
const AWAY: [string, string][] = [
  ["0", "Here"],
  ["0.34", "A little off"],
  ["0.67", "Further off"],
  ["1", "Far off"],
]
const AMOUNTS: [string, string][] = [
  ["0.4", "A little"],
  ["0.6", "Some"],
  ["1", "All"],
]
const MOODS: [Mood, string][] = [
  ["none", "None"],
  ["night", "Night"],
  ["uneasy", "Night, after the murder"],
  ["trial", "Trial"],
  ["poem", "Poem"],
  ["ice", "Ice"],
  ["dawn", "Dawn"],
  ["finale", "Finale"],
]
const STEPS: [string, string][] = ["0", "1", "2", "3"].map((step) => [
  step,
  step,
])

/** What is said in long and short, as the story plays it. */
const RHYTHMS: [label: string, name: SfxName, signs: string][] = [
  ["Throws: short, short, long", "schhh", "..-"],
  ["Throws: long, short, long, long", "schhh", "-.--"],
  ["Knocks: long, short, long, long", "rap", "-.--"],
]

const told = ({ loud, peak, seconds }: Measure) =>
  peak < 0.003 ? "silent" : `${Math.round(loud)} dB · ${seconds.toFixed(1)} s`

const rhythm = async (name: SfxName, signs: string) => {
  for (const sign of signs) {
    sfx(name, sign === "-" ? 1 : 0.4)
    await new Promise((resolve) =>
      setTimeout(resolve, sign === "-" ? 700 : 320),
    )
  }
}

const flip = (input: HTMLElement, label: string) =>
  el(
    "label",
    { class: "ui-switch ui-spread" },
    input,
    el("span", { class: "ui-label" }, label),
  )

let started = false

/**
 * Every sound and all the music, one at a time, with how loud and how long
 * each one is. A recording can be tried in the place of a sound that is made.
 */
export const listening = () => {
  if (!started) {
    started = true
    startSound()
    calmAir(true)
    shelter(true)
  }
  let amount = 1
  let far = 0
  let place: Place | null = "sauna"
  /** What a recording that is tried for a sound was read as. */
  const tried = new Map<SfxName, AudioBuffer>()
  let turn = 0

  const row = (name: SfxName) => {
    const value = el("span", { class: "value" })
    const made = button(name, () => sfx(name, amount, 0, false, far))
    const recorded = button("Recording", () => sfx(name, amount, 0, true, far))
    const file = el("input", { accept: "audio/*", hidden: "", type: "file" })
    const pick = el(
      "label",
      { class: "ui-button ui-text ui-small" },
      "Try a recording",
      file,
    )
    const drop = button(
      "Remove",
      async () => {
        await tryRecording(name, null)
        tried.delete(name)
        show()
        void gauge()
      },
      "ui-text ui-small",
    )
    const line = el(
      "div",
      { class: "sound", "data-sound": name },
      made,
      value,
      recorded,
      pick,
      drop,
    )
    const show = () => {
      // One that came with the game can be heard next to what the synth makes.
      recorded.hidden = !tried.has(name) && !TAKES[name]
      drop.hidden = !tried.has(name)
      pick.hidden = tried.has(name)
    }
    file.addEventListener("change", async () => {
      const bytes = await file.files?.[0]?.arrayBuffer()
      file.value = ""
      if (!bytes) return
      // Reading it uses the bytes up, so each reader gets its own.
      const read = await new OfflineAudioContext(2, 1, 44_100)
        .decodeAudioData(bytes.slice(0))
        .catch(() => null)
      if (!read || !(await tryRecording(name, bytes))) {
        value.textContent = "not a sound that can be read"
        return
      }
      tried.set(name, read)
      show()
      void gauge()
    })
    /** Measures what is played, which is the recording if one is tried. */
    const gauge = async () => {
      const buffer = tried.get(name)
      const cut = buffer
        ? { buffer, gain: 1 }
        : theRecordings().pick(name, amount)
      const found = await measure(
        (synth: Synth) =>
          cut ? play(synth, cut, 0.05, 0) : SFX[name](synth, 0.05, amount, 0),
        OF_THE_GAME.has(name) ? null : place,
        theBand(),
        OF_THE_GAME.has(name) ? 0 : far,
      )
      line.dataset["loud"] = found.loud.toFixed(1)
      line.dataset["peak"] = found.peak.toFixed(3)
      line.dataset["seconds"] = found.seconds.toFixed(2)
      value.textContent = `${cut ? "recording, " : ""}${told(found)}`
    }
    show()
    return { gauge, line }
  }

  const rows = NAMES.map(row)
  const list = (ofTheGame: boolean) =>
    el(
      "div",
      { class: "sounds" },
      ...rows
        .filter((_, index) => OF_THE_GAME.has(NAMES[index]!) === ofTheGame)
        .map(({ line }) => line),
    )
  const status = el("p", { class: "quiet", role: "status" })
  /** Measures them all again, a few at a time so that the page stays awake. */
  const gaugeAll = async () => {
    const mine = ++turn
    status.textContent = "Measuring …"
    for (const { gauge } of rows) {
      if (mine !== turn) return
      await gauge()
    }
    status.textContent = "Measured as they are on the way to the speaker."
  }

  const off = el("p", { role: "status" })
  const tellOff = () => {
    off.replaceChildren(
      ...(soundVolume() > 0
        ? []
        : [
            "The sound is switched off in the game on this address. ",
            button("Switch it on", () => {
              setSoundVolume(1)
              tellOff()
            }),
          ]),
    )
  }
  tellOff()

  const players = el("input", { role: "switch", type: "checkbox" })
  players.checked = true
  const arrived = el("p", { class: "quiet", role: "status" })
  const tellArrived = () => {
    arrived.textContent = bandIsHere()
      ? "The band is here."
      : players.checked
        ? "The band has not arrived, so the synth plays."
        : "The band is sent away, so the synth plays."
  }
  players.addEventListener("change", () => {
    sendBandAway(!players.checked)
    tellArrived()
    void gaugeAll()
  })
  // It is on its way from the moment the page is opened.
  const waiting = setInterval(() => {
    tellArrived()
    const here = bandIsHere() && theRecordings().ready
    // What is played is measured in the place of what the synth made.
    if (here) void gaugeAll()
    if (here || !arrived.isConnected) clearInterval(waiting)
  }, 300)
  tellArrived()
  const room = el("input", { role: "switch", type: "checkbox" })
  room.checked = true
  room.addEventListener("change", () => emptyHall(!room.checked))
  const stove = el("input", { role: "switch", type: "checkbox" })
  const air = el("input", { role: "switch", type: "checkbox" })
  const airs = () => {
    calmAir(!air.checked)
    crackle(stove.checked)
  }
  stove.addEventListener("change", airs)
  air.addEventListener("change", airs)
  void gaugeAll()
  return [
    el(
      "section",
      {},
      el("h2", {}, "Sounds"),
      quiet(
        "Tap a sound to hear it as the game makes it. The figures say how loud its loudest moment is, where 0 dB is as loud as a speaker goes, and for how long it is heard.",
      ),
      off,
      choice("Heard", PLACES, place, (to) => {
        place = (to || null) as Place | null
        bareSound(!place)
        if (place) shelter(place === "sauna")
        void gaugeAll()
      }),
      choice("From", AWAY, `${far}`, (to) => {
        far = Number(to)
        void gaugeAll()
      }),
      choice("How much", AMOUNTS, `${amount}`, (to) => {
        amount = Number(to)
        void gaugeAll()
      }),
      status,
      el("h3", {}, "In the night"),
      quiet(
        "These are heard in the place that is chosen above, and from as far off. In the dark, what is further off is fainter and duller.",
      ),
      list(false),
      el(
        "div",
        { class: "row" },
        button("Siren", () => siren(4)),
        button("Slam", () => slam()),
        button("Wireless", () => tuneWireless(true)),
        button("Wireless, on the hour", () => tuneWireless(true, true)),
        button("Wireless off", () => tuneWireless(false)),
      ),
      el("h3", {}, "Of the game itself"),
      quiet("These are heard as they are, wherever the story is."),
      list(true),
    ),
    el(
      "section",
      {},
      el("h2", {}, "Long and short"),
      quiet(
        "What is said with the ladle and the knuckles, at the pace of the story. A long one and a short one must be told apart by ear alone.",
      ),
      el(
        "div",
        { class: "row" },
        ...RHYTHMS.map(([label, name, signs]) =>
          button(label, () => rhythm(name, signs)),
        ),
      ),
    ),
    el(
      "section",
      {},
      el("h2", {}, "Music"),
      quiet(
        "The band is recordings of instruments, one note at a time. Without it the synth makes every note, as it does until the band has arrived and where a browser cannot read the recordings. Each of them has a seat in a hall, a little to one side and so far back, and without the hall they are heard from their seats with nothing around them. The stake is how tense a trial is. The depth is how much of the band plays, which grows as the truth gets closer. A tune of someone's own comes in when there is room for it.",
      ),
      flip(players, "Played by the band"),
      arrived,
      flip(room, "In the hall"),
      choice("Music", MOODS, "none", (to) => playMusic(to as Mood)),
      el("h3", {}, "Stake"),
      choice("Stake", STEPS, "0", (to) => {
        const mood =
          document.querySelector<HTMLInputElement>("input[name=music]:checked")
            ?.value ?? "none"
        playMusic(mood as Mood, Number(to))
      }),
      el("h3", {}, "Depth"),
      choice("Depth", STEPS, "0", (to) => deepenMusic(Number(to))),
      el("h3", {}, "Whose tune"),
      choice(
        "Tune",
        LEADS.map((who) => [who, who]),
        "",
        leadMusic,
      ),
    ),
    el(
      "section",
      {},
      el("h2", {}, "The air"),
      quiet(
        "What is heard when nothing happens. The wind is fainter in the sauna than out on the ice, which is chosen at the top.",
      ),
      flip(air, "Wind"),
      flip(stove, "The stove is lit"),
    ),
  ]
}
