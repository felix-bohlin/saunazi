/** Everyone and everything in the story that a keeper can be named after. */
const NAMES = {
  agda: ["agda", "wallin"],
  attila: ["attila", "empsson"],
  elseMarie: ["elsemarie", "bakke"],
  gunde: ["gunde"],
  kallfors: ["kallfors"],
  kaltfuss: ["kaltfuss"],
  kling: ["kling"],
  kullberg: ["kullberg"],
  pertti: ["pertti", "makela"],
  schwalbe: ["schwalbe"],
  tesla: ["tesla"],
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

/** Whom the keeper shares a name with, if anyone. */
export const namesake = (name: string): Namesake | undefined => {
  const words = [plain(name), ...name.split(/\s+/).map(plain)]
  return (Object.keys(NAMES) as Namesake[]).find((id) =>
    NAMES[id].some((each) => words.includes(each)),
  )
}

const MINE_TOO = "Det är mitt namn. Men det är någon annans också."
const MISSED = "Ingen har sagt det namnet högt här inne på en hel vecka."
const YOURS = "Det låter mycket bättre när det är ditt."

/**
 * What is said of it, and when. Only Attila knows the keeper's name, so the
 * others say nothing of it until the night is over. Nothing here may give
 * away what the keeper does not know yet.
 */
const REMARKS = {
  /** The last Thursday, when Agda says it. */
  agdaSaysIt: {
    agda: "Hon smakar på det. Det är länge sedan hon hade någon att dela det med.",
    attila: MISSED,
    kallfors: YOURS,
  },
  /** When it is said for the first time by the one who has it too. */
  introduced: {
    elseMarie:
      "Vi heter likadant, men det är nog inte rätt läge att säga det nu.",
    kaltfuss: "Det är vad jag heter också. Jag tror att jag byter.",
    kling: "Han heter som jag. Men en badmästare ser allt och säger inget.",
    schwalbe:
      "Det är ju jag som heter så. Men jag är ganska säker på att det inte är mig de letar efter.",
  },
  /** Attila says good evening, as he has every Thursday. */
  greeting: {
    agda: "Vet Agda om att ni heter likadant? Säg inget, för då vill hon säkert att du ska bada också.",
    attila:
      "Attila och Attila. Efter sex år tycker jag fortfarande att det är lite roligt.",
    gunde:
      "Den andra Gunde väste åt mig på landgången. Du är mycket trevligare.",
    kallfors:
      "Vet direktörn om att ni heter likadant? Säg inget, för då skriver han upp det.",
    kullberg:
      "Vet Kullberg om att ni heter likadant? Säg inget, för då försöker han sälja något till dig.",
    pertti:
      "Pertti heter ju också så. Men det har jag bara hört honom säga en gång.",
    tesla: "Du heter som bilen. Det är nog därför jag litar på den.",
    vivi: "Det är ett så fint namn. Jag vet, det säger jag varje torsdag.",
  },
  /** The keeper has called for Attila at the ladder. */
  called: {
    attila: "Det är mitt namn också. Nu är det bara jag som svarar på det.",
  },
  /** The last Thursday, when Pertti says it. */
  perttiSaysIt: {
    attila: MISSED,
    kallfors: YOURS,
    pertti: "Han menar dig, inte sig själv.",
  },
  /** Someone shouts it in the dark. */
  shout: {
    agda: MINE_TOO,
    attila: MINE_TOO,
    gunde:
      "Det är mitt namn. Svanen heter också så, men honom är det ingen som ropar på.",
    kallfors: MINE_TOO,
    kullberg: MINE_TOO,
    pertti: MINE_TOO,
    vivi: MINE_TOO,
  },
  /** Kling reads it where the keeper has signed. */
  signed: {
    attila: "Jaså, ni heter också så.",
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
  "attila",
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
