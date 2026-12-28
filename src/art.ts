import { asset } from "./asset.ts"
import { escape } from "./escape.ts"
import { language, t } from "./language.ts"
import { measure, runs, write, type Hand } from "./pen.ts"
import { print } from "./type.ts"
import { LAYERS, UNVEILED, unveiledAddress } from "./unveiled.ts"

/** Neat and quick, and the same on the bun paper as in the poem. */
const TOMMY: Hand = { lean: 0.36, nib: [0.75, 1.3], wide: 1 }
/** Upright and narrow, by someone who keeps to the lines. */
const KALLFORS: Hand = { lean: 0.08, nib: [0.8, 1.2], wide: 0.86 }

const INK = { blue: "#2b2a4c", black: "#2a2118", red: "#a83226" }

const path = (d: string, color: string, opacity = 1) =>
  d &&
  `<path d="${d}" fill="${color}"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`

const PICTURES = [
  "bun",
  "channel",
  "clogs",
  "deck",
  "glasses",
  "hands",
  "ledger",
  "map",
  "poem",
  "prints",
  "scarf",
  "sole",
] as const

type Picture = (typeof PICTURES)[number]

const address = (name: Picture) => asset(`closeup-${name}.png`)

/** The pontoon from end to end, for the picture of who was where. */
export const mapAddress = () => address("map")

/** Fetches the pictures ahead of time, so that none comes up empty. */
export const fetchPictures = () =>
  [
    ...PICTURES.map(address),
    ...UNVEILED.flatMap((who) =>
      LAYERS.map((layer) => unveiledAddress(who, layer)),
    ),
  ].map((src) => {
    const image = new Image()
    image.src = src
    return image
  })

/** A picture from `scripts/art/closeups.ts`, with what is written on it. */
const card = (
  name: Picture,
  [width, height]: readonly [number, number],
  label: string,
  written = "",
) => `
<svg viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges" role="img" aria-label="${label}">
  <image href="${address(name)}" width="${width}" height="${height}"/>${written}
</svg>`

const printed = (
  text: string,
  x: number,
  y: number,
  color: string,
  { align = 0, gap = 1 } = {},
) => {
  const { path: d, width } = print(text, gap)
  return `<g transform="translate(${Math.round(x - width * align)} ${y})">${path(d, color)}</g>`
}

/** Writes by hand, or in italics if the pen does not know a letter. */
const byHand = (
  text: string,
  x: number,
  y: number,
  size: number,
  hand: Hand,
  color: string = INK.blue,
) => {
  const written = write(text, x, y, size, hand)
  return written
    ? path(written.trace, color, 0.45) + path(written.ink, color)
    : `<text x="${x}" y="${y}" font-size="${size * 2}" font-family="Literata, serif" font-style="italic" fill="${color}">${escape(text)}</text>`
}

/** Letters that the pen does not know are about as wide as this. */
const widthOf = (text: string, size: number, hand: Hand) =>
  measure(text, size, hand) ?? text.length * size * 1.1

/** As large as `size`, or as large as there is room for. */
const fitted = (text: string, size: number, room: number, hand: Hand) =>
  Math.min(size, (size * room) / widthOf(text, size, hand))

const large = (hand: Hand): Hand => ({ ...hand, nib: [1, 2.5] })

export const bun = (name: string) => {
  const hand = large(TOMMY)
  const size = fitted(name, 11, 106, hand)
  const x = Math.round(88 - widthOf(name, size, hand) / 2 - size * 0.3)
  return card(
    "bun",
    [176, 118],
    t("En kanelbulle i papper från bageriet med ditt namn på"),
    printed(t("HORNSTULLS BAGERI"), 38, 59, "#7d4a2a") +
      byHand(name, x, 100, size, hand),
  )
}

/** On two lines if there is no room for it on one. */
const sign = (text: string) =>
  text
    .split(" ")
    .map((word, index, words) =>
      printed(word, 19, 113 - (words.length - 1 - index) * 10, "#d6e8f2", {
        align: 0.5,
      }),
    )
    .join("")

export const prints = card(
  "prints",
  [176, 124],
  t("Frusna fotspår på däcket fram till stegen"),
  sign(t("stegen")),
)

const LEDGER_LINES = [
  ["19:00", t("Empsson. Tre skopor. Dyr cykel.")],
  ["19:20", t("Bullberg. Två skopor. Pratar.")],
  ["19:40", t("Mäkelä. Fyra skopor. Tiger.")],
  ["20:00", t("Stern. Inga skopor.")],
  ["21:00", t("Empsson. Tre.")],
  ["21:45", t("Övning genomförd. Allt i ordning.")],
] as const

/** How far each word is off its line. The last line is perfectly straight. */
const UNEVEN = [0, -1, 0, 1, 0, -1, -1, 0, 1]

const ledgerLine = (time: string, text: string, index: number) => {
  const y = 52 + index * 17
  const last = index === LEDGER_LINES.length - 1
  const color = last ? "#1c2a6a" : INK.black
  const size = fitted(text, 5.5, 156, KALLFORS)
  let x = 55
  const words = text.split(" ").map((word, at) => {
    const off = last ? 0 : (UNEVEN[(at * 2 + index * 3) % UNEVEN.length] ?? 0)
    const shown = byHand(word, x, y + off, size, KALLFORS, color)
    x += widthOf(`${word} `, size, KALLFORS)
    return shown
  })
  return byHand(time, 15, y, 5.5, KALLFORS, color) + words.join("")
}

export const ledger = () =>
  card(
    "ledger",
    [232, 164],
    t("En sida ur sällskapets loggbok"),
    printed(t("HORNSTULLS BADSÄLLSKAP · LOGGBOK"), 115, 13, "#f1e7cf", {
      align: 0.5,
    }) +
      byHand(
        t("Torsdagen den 25 november 1943"),
        55,
        35,
        5,
        KALLFORS,
        "#7a6a50",
      ) +
      LEDGER_LINES.map(([time, text], index) =>
        ledgerLine(time, text, index),
      ).join("") +
      byHand("S. K.", 150, 153, 5.5, KALLFORS, "#1c2a6a"),
  )

const POEM_LINES = [
  t("När du sjunger på klubben"),
  t("slutar jag räkna."),
  t("Jag, som räknar allt:"),
  t("öl, ören, torsdagar."),
  t("Hundrafyrtiotre torsdagar"),
  t("har jag inte vågat."),
  t("Den hundrafyrtiofjärde"),
  t("tar jag tre skopor"),
  t("och tänker på dig."),
]

export const poem = () =>
  card(
    "poem",
    [232, 206],
    t("En dikt i prydlig handstil"),
    byHand(t("Till fröken S."), 20, 32, 7.2, { ...TOMMY, nib: [0.8, 1.7] }) +
      POEM_LINES.map((line, index) =>
        byHand(line, 28, 52 + index * 16.5, 6, TOMMY),
      ).join(""),
  )

/** Lines in red pencil that show how much a word leans, and how evenly. */
const guides = (x: number, y: number, size: number, width: number) => {
  const pixels = new Set<string>()
  const { lean } = TOMMY
  for (let from = 0; from <= width; from += 12)
    for (let up = -12; up <= 26; up++)
      if (up % 4 !== 3)
        pixels.add(`${Math.round(x + from + up * lean)} ${y - up}`)
  for (const up of [-1, Math.round(size)])
    for (let at = -5; at < width + 10; at++)
      if (at % 5 !== 4) pixels.add(`${Math.round(x + at)} ${y - up}`)
  return path(
    runs((px, py) => pixels.has(`${px} ${py}`), 0, 0, 232, 126),
    INK.red,
    0.6,
  )
}

export const hands = (name: string) => {
  const hand = large(TOMMY)
  const other = t("fröken S.")
  const sample = (text: string, middle: number) => {
    const size = fitted(text, 9, 82, hand)
    const width = widthOf(text, size, hand)
    const x = Math.round(middle - width / 2 - size * 0.3)
    return guides(x, 63, size, width) + byHand(text, x, 63, size, hand)
  }
  return card(
    "hands",
    [232, 126],
    t("Två handstilar sida vid sida"),
    printed(t("BULLPAPPRET"), 59, 14, "#6b4424", { align: 0.5 }) +
      printed(t("DIKTEN"), 173, 14, "#8a7650", { align: 0.5 }) +
      sample(name, 59) +
      sample(other, 173) +
      printed(t("samma lutning · samma öglor"), 116, 111, INK.black, {
        align: 0.5,
      }),
  )
}

const MORSE = [
  { code: "·−−−−", letter: "1" },
  { code: "·−−−−", letter: "1" },
  language === "sv"
    ? { code: "−−−·", letter: "Ö" }
    : { code: "−−−", letter: "O" },
  { code: "···−", letter: "V" },
  { code: "·", letter: "E" },
  { code: "·−·", letter: "R" },
]

/** A picture drawn in whole pixels, one string for each row. */
const pixels = (rows: string[], colors: Record<string, string>) =>
  rows
    .flatMap((row, y) =>
      [...row.matchAll(/([^.])\1*/g)].map(
        ({ 0: run, 1: key, index }) =>
          `<rect x="${index}" y="${y}" width="${run.length}" height="1" fill="${colors[key ?? ""]}"/>`,
      ),
    )
    .join("")

/** A knit stitch in white wool, and a row of purl in blue. */
const SHORT = pixels(["ww...ss", "www.sss", ".wwwss.", "..wws..", "kkkkkkk"], {
  k: "#3f3350",
  s: "#cfc4b4",
  w: "#fdf8ea",
})
const LONG = pixels(
  [
    ".aaa..aaa..aaa.",
    "abbbbabbbbabbbb",
    "bbbbcbbbbcbbbbc",
    ".ccc..ccc..ccc.",
    "kkkkkkkkkkkkkkk",
  ],
  { a: "#8fb4ee", b: "#4a76c8", c: "#2c4a90", k: "#3f3350" },
)

/** The scarf, with as many of its letters written down as have been read. */
export const scarf = (shown: number) =>
  card(
    "scarf",
    [176, 106],
    t("Agdas halsduk, läst som morse"),
    MORSE.map(({ code, letter }, index) => {
      const x = 11 + index * 25 + (index >= 2 ? 4 : 0)
      const marks = [...code]
        .map((mark, at) => {
          const [shape, left] = mark === "·" ? [SHORT, 7] : [LONG, 3]
          return `<g transform="translate(${x + left} ${10 + at * 11})">${shape}</g>`
        })
        .join("")
      const read = index < shown
      return (
        marks +
        printed(read ? letter : "?", x + 11, 76, read ? INK.red : "#b8a67e", {
          align: 0.5,
        })
      )
    }).join("") +
      printed(t("rät = kort · avig = lång"), 88, 96, "#e8dcc0", { align: 0.5 }),
  )

export const clogs = card(
  "clogs",
  [176, 116],
  t("Ett par träskor med is i sulorna, storlek 46"),
)

/** The clog that Gunde took, from below. */
export const clogSole = card(
  "sole",
  [132, 96],
  t("Undersidan av en träsko, storlek 46"),
)

/** What is behind the steam on Tommy's glasses. */
export const glasses = card(
  "glasses",
  [132, 72],
  t("Tommys runda glasögon, nära"),
)

/** The bay at midnight, with an open channel where someone has rowed. */
export const channel = card(
  "channel",
  [176, 112],
  t("Isen på fjärden, med en mörk ränna av öppet vatten"),
)

/** The deck by the ladder, where something white is lying. */
export const deckWindow = card(
  "deck",
  [176, 112],
  t("Däcket genom rutan. Något vitt ligger vid stegen"),
)
