import type { Remark } from "./story.ts"

/** Everyone and everything in the story that a keeper can be named after. */
const NAMES = {
  agda: ["agda", "wallin"],
  tommy: ["tommy", "empsson"],
  eisvogel: ["eisvogel"],
  elseMarie: ["elsemarie", "bakke"],
  gunde: ["gunde"],
  kallfors: ["kallfors"],
  kaltfuss: ["kaltfuss"],
  kling: ["kling"],
  kullberg: ["kullberg"],
  pertti: ["pertti", "makela"],
  vivi: ["vivi", "stern"],
}

export type Namesake = keyof typeof NAMES

/** As it sounds, however it was typed: "Mäkelä" and "MAKELA" are the same. */
const plain = (word: string) =>
  word
    .toLowerCase()
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/[^\p{L}]/gu, "")

/** Whether any of the names is the keeper's, or a part of it. */
const answersTo = (name: string) => {
  const words = [plain(name), ...name.split(/\s+/).map(plain)]
  return (names: string[]) => names.some((each) => words.includes(each))
}

/** Whom the keeper shares a name with, if anyone. */
export const namesake = (name: string): Namesake | undefined => {
  const goesBy = answersTo(name)
  return (Object.keys(NAMES) as Namesake[]).find((id) => goesBy(NAMES[id]))
}

const MINE_TOO = "Det är mitt namn. Men det är någon annans också."
const MISSED = "Ingen har sagt det namnet högt här inne på en hel vecka."
const YOURS = "Det låter mycket bättre när det är ditt."

/**
 * What is said of it, and when. Only Tommy knows the keeper's name, so the
 * others say nothing of it until the night is over. Nothing here may give
 * away what the keeper does not know yet.
 */
const REMARKS = {
  /** The last Thursday, when Agda says it. */
  agdaSaysIt: {
    agda: "Hon smakar på det. Det är länge sedan hon hade någon att dela det med.",
    tommy: MISSED,
    kallfors: YOURS,
  },
  /** When it is said for the first time by the one who has it too. */
  introduced: {
    eisvogel:
      "Det är ju jag som heter så. Men jag är ganska säker på att det inte är mig de letar efter.",
    elseMarie:
      "Vi heter likadant, men det är nog inte rätt läge att säga det nu.",
    kaltfuss: "Det är vad jag heter också. Jag tror att jag byter.",
    kling: "Han heter som jag. Men en badmästare ser allt och säger inget.",
  },
  /** Tommy says good evening, as he has every Thursday. */
  greeting: {
    agda: "Vet Agda om att ni heter likadant? Säg inget, för då vill hon säkert att du ska bada också.",
    tommy:
      "Tommy och Tommy. Efter sex år tycker jag fortfarande att det är lite roligt.",
    gunde:
      "Den andra Gunde väste åt mig på landgången. Du är mycket trevligare.",
    kallfors:
      "Vet direktörn om att ni heter likadant? Säg inget, för då skriver han upp det.",
    kullberg:
      "Vet Kullberg om att ni heter likadant? Säg inget, för då försöker han sälja något till dig.",
    pertti:
      "Pertti heter ju också så. Men det har jag bara hört honom säga en gång.",
    vivi: "Det är ett så fint namn. Jag vet, det säger jag varje torsdag.",
  },
  /** The keeper has called for Tommy at the ladder. */
  called: {
    tommy: "Det är mitt namn också. Nu är det bara jag som svarar på det.",
  },
  /** The last Thursday, when Pertti says it. */
  perttiSaysIt: {
    tommy: MISSED,
    kallfors: YOURS,
    pertti: "Han menar dig, inte sig själv.",
  },
  /** Someone shouts it in the dark. */
  shout: {
    agda: MINE_TOO,
    tommy: MINE_TOO,
    gunde:
      "Det är mitt namn. Svanen heter också så, men honom är det ingen som ropar på.",
    kallfors: MINE_TOO,
    kullberg: MINE_TOO,
    pertti: MINE_TOO,
    vivi: MINE_TOO,
  },
  /** Kling reads it where the keeper has signed. */
  signed: {
    tommy: "Jaså, ni heter också så.",
    kallfors: "Ni är väl inte släkt?",
    kling: "Kling? Det är ju jag som heter Kling.",
  },
} satisfies Record<string, Partial<Record<Namesake, string>>>

/** What a shared name gives rise to at a moment, if it is that name. */
export const remark = (
  at: keyof typeof REMARKS,
  name: string,
): string | undefined => {
  const id = namesake(name)
  const said: Partial<Record<Namesake, string>> = REMARKS[at]
  return id && said[id]
}

/** What is said only if the name is the one that was just mentioned. */
export const introduced = (id: Namesake, name: string) =>
  namesake(name) === id ? remark("introduced", name) : undefined

/** The guests, whose names stand beside the keeper's own. */
const LISTED = new Set<Namesake | undefined>([
  "agda",
  "tommy",
  "elseMarie",
  "gunde",
  "kallfors",
  "kling",
  "kullberg",
  "pertti",
  "vivi",
])

/** Whether the keeper could be taken for someone else in a list of names. */
export const mistakable = (name: string) => LISTED.has(namesake(name))

/**
 * Regulars who are not in the story, and what those on the deck say when they
 * come at seven. Only Tommy knows their names, so the others never say them.
 */
const REGULARS: { lines: Remark[]; names: string[] }[] = [
  {
    lines: [
      {
        feeling: ["thoughtful", "sad"],
        text: "Jag hörde att du har köpt en Tesla. Jag beklagar.",
        who: "tommy",
      },
      { feeling: "doubtful", text: "Med flit, lilla vän?", who: "agda" },
      {
        feeling: "stern",
        text: "Den får inte stå vid min ponton.",
        who: "kallfors",
      },
    ],
    names: ["andreas"],
  },
  {
    lines: [
      {
        feeling: "happy",
        text: "Vilken stilig karl du är gift med! Bra valt.",
        who: "tommy",
      },
      {
        feeling: "sly",
        text: "En sådan ser man inte varje torsdag, lilla vän.",
        who: "agda",
      },
      {
        feeling: ["thoughtful", "smug"],
        text: "Mycket stilig. Det är antecknat.",
        who: "kallfors",
      },
    ],
    names: ["ida"],
  },
  {
    lines: [
      {
        feeling: ["warm", "sad"],
        text: "Hur mår din hund? Är den fortfarande deprimerad?",
        who: "tommy",
      },
      {
        feeling: ["sad", "warm"],
        text: "Stackars liten. Klappa den från mig.",
        who: "agda",
      },
      {
        feeling: ["stern", "warm"],
        text: "Hundar får inte vara på pontonen. Men den kan få ett undantag.",
        who: "kallfors",
      },
    ],
    names: ["julia"],
  },
  {
    lines: [
      {
        feeling: "uneasy",
        text: "Snälla, ge oss inga fler gnissliga leksaker.",
        who: "tommy",
      },
      {
        feeling: "tired",
        text: "Den förra gnisslar än, lilla vän.",
        who: "agda",
      },
      {
        feeling: ["angry", "stern"],
        text: "Hundra elva gnissel bara i går. Jag räknade.",
        who: "kallfors",
      },
    ],
    names: ["ulf"],
  },
  {
    lines: [
      { feeling: "happy", text: "Grattis på trettioårsdagen!", who: "tommy" },
      {
        feeling: "sly",
        text: "Bara trettio, lilla vän? Jag har stickor som är äldre.",
        who: "agda",
      },
      {
        feeling: ["stern", "happy"],
        text: "Ett fyrfaldigt leve! Ett, två, tre, fyra.",
        who: "kallfors",
      },
    ],
    names: ["amar"],
  },
  {
    lines: [
      {
        feeling: ["surprised", "tired"],
        text: "Där är du ju! Jag har ringt dig hela veckan.",
        who: "tommy",
      },
      {
        feeling: "sly",
        text: "Det är lättare att få tag på kungen, lilla vän.",
        who: "agda",
      },
      {
        feeling: ["stern", "angry"],
        text: "Nitton brev har jag skickat. Inte ett svar.",
        who: "kallfors",
      },
    ],
    names: ["kris"],
  },
  {
    lines: [
      {
        feeling: ["surprised", "happy"],
        text: "Vilken form du är i! Du kunde ha blivit fallskärmsjägare.",
        who: "tommy",
      },
      {
        feeling: "sly",
        text: "Hoppa inte från taket bara, lilla vän.",
        who: "agda",
      },
      {
        feeling: "thoughtful",
        text: "Imponerande. Hur många armhävningar blir det?",
        who: "kallfors",
      },
    ],
    names: ["filip"],
  },
  {
    lines: [
      {
        feeling: ["surprised", "happy"],
        text: "Det är ju du! Du som spelar i Skuggorna!",
        who: "tommy",
      },
      {
        feeling: "shy",
        text: "Kan du skriva din autograf på stickningen, lilla vän?",
        who: "agda",
      },
      {
        feeling: ["smug", "shy"],
        text: "Jag har alla era skivor. Två av varje.",
        who: "kallfors",
      },
    ],
    names: ["jokke"],
  },
  {
    // In Serbian, whatever language the night is told in.
    lines: [
      {
        feeling: "happy",
        text: "Dobro veče! Baš mi je drago što te vidim!",
        who: "tommy",
      },
      { feeling: "warm", text: "Dobro nam došla, zvijezdo naša!", who: "agda" },
      {
        feeling: ["stern", "happy"],
        text: "Jedan, dva, tri … Živjeli!",
        who: "kallfors",
      },
    ],
    names: ["zvjezda", "zvjezdana", "zvezda", "zvezdana"],
  },
]

/** How a regular is greeted, if the keeper has the name of one. */
export const welcome = (name: string): Remark[] => {
  const goesBy = answersTo(name)
  return REGULARS.find(({ names }) => goesBy(names))?.lines ?? []
}
