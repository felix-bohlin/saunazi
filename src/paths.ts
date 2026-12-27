/** Whom the keeper can suspect at eleven, in the order that saves count them. */
export const SUSPECTS = [
  "kallfors",
  "kullberg",
  "pertti",
  "vivi",
  "agda",
] as const

/** What the night remembers. Saves hold these, so a name cannot change. */
const FLAGS = [
  "dented",
  "doubt",
  "exposed",
  "guesses",
  "hold",
  "elseMarieFree",
  "elseMarieIn",
  "krona",
  "lost",
  "objected",
  "placed",
  "proved",
  "released",
  "sawHeat",
  "suspect",
  "taught",
  "usedHeat",
  "voice",
  "warned",
] as const

export type Flags = Readonly<Partial<Record<(typeof FLAGS)[number], number>>>

/** Keeps the flags the night knows, from a save or the address. */
export const knownFlags = (from: Record<string, number>): Flags =>
  Object.fromEntries(
    FLAGS.filter((flag) => flag in from).map((flag) => [flag, from[flag]]),
  )

/**
 * In "swallow", Agda is told on. It is from when she was called the Swallow,
 * and the endings that players have seen are kept under these names.
 */
export type Ending = "accident" | "all" | "empty" | "swallow" | "three"

export const VOICES = 3

export const ENDINGS: Record<Ending, string> = {
  accident: "En olycka",
  all: "Alla kastar på",
  empty: "Tom lave",
  swallow: "Kungsfiskaren flyger",
  three: "Tre röster",
}

export const CROSSROADS = ["dark", "ch2", "ch4", "ch5", "dawn"] as const

export type Crossroad = (typeof CROSSROADS)[number]

export const isCrossroad = (value: string): value is Crossroad =>
  CROSSROADS.includes(value as Crossroad)

/** So much doubt that Bullberg no longer stands with the keeper. */
const DOUBTED = 2

/**
 * So much that Vivi does not either, and then there are too few left. What the
 * keeper chooses to do never adds up to it, only guessing does.
 */
const MISTRUSTED = 4

/** So much that not even Pertti does. */
const ALONE = 5

/** How long before that they waver: Bullberg from 1, Vivi from 2, Pertti from 4. */
const WAVERING: Record<number, number> = {
  [DOUBTED]: 2,
  [MISTRUSTED]: 3,
  [ALONE]: 2,
}

const doubt = (flags: Flags) => flags.doubt ?? 0

export const doubted = (flags: Flags) => doubt(flags) >= DOUBTED

/** Whether so many have stopped believing the keeper that it is over. */
export const mistrusted = (flags: Flags) => doubt(flags) >= MISTRUSTED

const EVENTS = {
  /** Kallfors tells everyone that the keeper was out during the drill. */
  caughtOutside: (flags) => ({ doubt: doubt(flags) + 1 }),
  exposedAgda: () => ({ exposed: 1 }),
  freedElseMarie: (flags) => ({ doubt: doubt(flags) + 1, elseMarieFree: 1 }),
  /** The last testimony. With nothing proved, nobody has anything to stand on. */
  lostTheDawn: (flags) => ({
    doubt: Math.max(DOUBTED, doubt(flags)),
    lost: 1,
  }),
  objected: () => ({ objected: 1 }),
  releasedViviAndPertti: () => ({ released: 1 }),
  /** The meter that shows how hot it is has come up. */
  sawTheHeat: () => ({ sawHeat: 1 }),
  sankTheKrona: () => ({ krona: 1 }),
  threatenedViviAndPertti: () => ({ hold: 1 }),
  tookElseMarieIn: () => ({ elseMarieIn: 1 }),
  /** Else-Marie's story makes Vivi believe the keeper. */
  viviBelievesElseMarie: (flags) => ({ doubt: Math.max(0, doubt(flags) - 1) }),
  wentToTheVoice: () => ({ voice: 1 }),
  /** The keeper has seen that guessing costs something. */
  warned: () => ({ warned: 1 }),
  /** Every lie Kallfors told at dawn is proved, which wins some trust back. */
  wonTheDawn: (flags) => ({ doubt: Math.max(0, doubt(flags) - 1), proved: 1 }),
} satisfies Record<string, (flags: Flags) => Flags>

export type Suspect = (typeof SUSPECTS)[number]

/** Something that happened that the rest of the night depends on. */
export type Happening = keyof typeof EVENTS

export const after = (flags: Flags, what: Happening): Flags => ({
  ...flags,
  ...EVENTS[what](flags),
})

/** A wrong guess that costs. Someone is a step further from the keeper. */
export const guessing = (flags: Flags): Flags => ({
  ...flags,
  doubt: doubt(flags) + 1,
  guesses: (flags.guesses ?? 0) + 1,
})

export const suspecting = (flags: Flags, index: number): Flags => ({
  ...flags,
  suspect: index + 1,
})

export const elseMarieLocked = (flags: Flags) =>
  !!flags.elseMarieIn && !flags.elseMarieFree

/** Whom the keeper suspected at eleven, if they have said. */
export const suspected = ({ suspect }: Flags) =>
  suspect ? SUSPECTS[suspect - 1] : undefined

/** Pertti and Vivi are still held to their promise by a threat. */
export const forced = (flags: Flags) => !!flags.hold && !flags.released

/**
 * Who speaks up for the keeper when the police are on their way. Nobody does
 * for a keeper who could not prove at dawn that Kallfors lied.
 */
export const standing = (flags: Flags) => {
  // A threat makes up for what they think of the keeper, but not for that they
  // do not believe a word of it.
  const willing = !flags.lost && (forced(flags) || !flags.exposed)
  return {
    agda: !flags.lost && !flags.exposed && !elseMarieLocked(flags),
    kullberg: !flags.lost && !doubted(flags),
    pertti: willing && doubt(flags) < ALONE,
    vivi: willing && !mistrusted(flags),
  }
}

export const voices = (flags: Flags) =>
  Object.values(standing(flags)).filter(Boolean).length

/** The guests who can speak up for the keeper, from the stove and outwards. */
export const BENCH = ["agda", "kullberg", "pertti", "vivi"] as const

export type Guest = (typeof BENCH)[number]

/**
 * Where someone stands, as far as the keeper can tell: with them, with them
 * but only just, with them because of a threat, or not with them.
 */
export type Leaning = "held" | "silent" | "unsure" | "with"

/** Those who make up their minds together, and what the keeper makes of it. */
export type Side = {
  leaning: Leaning
  /** A few words for when it changes. */
  title: string
  who: readonly Guest[]
  /** What the keeper has seen that says so. */
  why: string
}

/** The dawn is over, and those who were going to speak have spoken. */
export const decided = (flags: Flags) => !!flags.proved || !!flags.lost

/**
 * Where someone stands who has had enough at `limit`. Each doubt changes
 * one of them, so that the player can see what it cost.
 */
const believing = (flags: Flags, limit: number) => {
  // Proving at dawn that Kallfors lied takes one doubt away.
  const left = limit + (decided(flags) ? 0 : 1) - doubt(flags)
  if (left <= 0) return "silent"
  return left <= WAVERING[limit]! && !decided(flags) ? "unsure" : "with"
}

const kullbergsSide = (flags: Flags): Omit<Side, "who"> =>
  (
    ({
      silent: {
        leaning: "silent",
        title: "Bullberg är inte på min sida",
        why: "Bullberg tror inte att jag vet vad jag gör. Han tänker tiga när polisen kommer.",
      },
      unsure: {
        leaning: "unsure",
        title: "Bullberg tvekar",
        why: "Bullberg har börjat titta bort när jag pratar, men än lyssnar han.",
      },
      with: {
        leaning: "with",
        title: "Bullberg är på min sida",
        why: "Bullberg lyssnar på mig. Han vill att någon annan ska reda ut det här.",
      },
    }) as const
  )[believing(flags, DOUBTED)]

const agdasSide = (flags: Flags): Omit<Side, "who"> =>
  flags.exposed
    ? {
        leaning: "silent",
        title: "Agda är inte på min sida",
        why: "Jag sa till direktören att Agda är Eisvogel. Hon säger ingenting för min skull efter det.",
      }
    : elseMarieLocked(flags)
      ? {
          leaning: "silent",
          title: "Agda är inte på min sida",
          why: "När direktören låste in Else-Marie tittade Agda på mig och inte på dörren. Så länge den är låst säger hon inte som jag.",
        }
      : {
          leaning: "with",
          title: "Agda är på min sida",
          why: "Agda har suttit på översta bänken längre än jag har arbetat här. Hon litar på mig.",
        }

/** Vivi and Pertti, for as long as neither of them doubts the keeper. */
const theirSide = (flags: Flags): Omit<Side, "who"> => {
  if (forced(flags))
    return {
      leaning: "held",
      title: "Vivi och Pertti gör som jag säger",
      why: flags.exposed
        ? "Jag hotade Vivi och Pertti, och sedan lämnade jag ut Agda. De säger som jag bara så länge de måste."
        : "Jag hotade Vivi och Pertti. De säger som jag för att de måste, och inte för min skull.",
    }
  if (flags.exposed)
    return {
      leaning: "silent",
      title: "Vivi och Pertti är inte på min sida",
      why: "Jag lämnade ut Agda till direktören. Vivi och Pertti litar inte på mig efter det.",
    }
  return {
    leaning: "with",
    title: "Vivi och Pertti är på min sida",
    why: flags.hold
      ? "Jag hotade Vivi och Pertti, men jag tog tillbaka det. Nu gör de som de själva vill, och de vill detsamma som jag."
      : "Vivi och Pertti vet att jag kan tiga. De litar på mig.",
  }
}

const vivisDoubt = {
  silent: {
    leaning: "silent",
    title: "Vivi är inte på min sida",
    who: ["vivi"],
    why: "Vivi tror att jag bara gissar. Hon tänker tiga när polisen kommer.",
  },
  unsure: {
    leaning: "unsure",
    title: "Vivi tvekar",
    who: ["vivi"],
    why: "Vivi höjer på ögonbrynen varje gång jag säger något.",
  },
} as const

const perttisDoubt = {
  silent: {
    leaning: "silent",
    title: "Pertti är inte på min sida",
    who: ["pertti"],
    why: "Pertti tror att jag bara gissar. Han tänker tiga när polisen kommer. Det är han bra på.",
  },
  unsure: {
    leaning: "unsure",
    title: "Pertti tvekar",
    who: ["pertti"],
    why: "Pertti har slutat svara mig. Han svarade knappt förut heller, men nu är det med flit.",
  },
} as const

/** Pertti, when it is only Vivi who doubts the keeper. */
const perttisSide = (flags: Flags): Side =>
  forced(flags)
    ? {
        leaning: "held",
        title: "Pertti gör som jag säger",
        who: ["pertti"],
        why: "Jag hotade Pertti. Han säger som jag för att han måste, och inte för min skull.",
      }
    : {
        leaning: "with",
        title: "Pertti är på min sida",
        who: ["pertti"],
        why: "Pertti vet att jag kan tiga. Han litar på mig.",
      }

/** They make up their minds together, until one of them doubts the keeper. */
const theirSides = (flags: Flags): Side[] => {
  const vivi = believing(flags, MISTRUSTED)
  const pertti = believing(flags, ALONE)
  if (vivi === "with" || (flags.exposed && !forced(flags)))
    return [{ ...theirSide(flags), who: ["pertti", "vivi"] }]
  return [
    pertti === "with" ? perttisSide(flags) : perttisDoubt[pertti],
    vivisDoubt[vivi],
  ]
}

/**
 * Who would speak up for a keeper who proves at dawn that Kallfors lied. It
 * goes by `standing`, which is what happens when the police come.
 */
export const sides = (flags: Flags): Side[] => [
  { ...agdasSide(flags), who: ["agda"] },
  { ...kullbergsSide(flags), who: ["kullberg"] },
  ...theirSides(flags),
]

/** How many of the four that is. */
export const onMySide = (flags: Flags) =>
  sides(flags)
    .filter(({ leaning }) => leaning !== "silent")
    .reduce((sum, { who }) => sum + who.length, 0)

export const ending = (flags: Flags): Ending => {
  if (voices(flags) < VOICES) return flags.exposed ? "swallow" : "accident"
  if (forced(flags)) return "empty"
  const { agda, kullberg } = standing(flags)
  return agda && kullberg ? "all" : "three"
}

export const crossroadText = (at: Crossroad, flags: Flags) =>
  ({
    ch2: flags.hold
      ? flags.released
        ? "00:00 · Du hotade Vivi och Pertti, men lät dem slippa sedan."
        : "00:00 · Du hotade Vivi och Pertti."
      : "00:00 · Du lovade att glömma det du hörde i mörkret.",
    ch4: flags.elseMarieIn
      ? flags.elseMarieFree
        ? "02:00 · Du tog in Else-Marie som vittne, men släppte ut henne sedan."
        : "02:00 · Du tog in Else-Marie som vittne."
      : "02:00 · Du gömde Else-Marie.",
    ch5: flags.exposed
      ? "03:00 · Du avslöjade Agda."
      : "03:00 · Du avslöjade inte Agda.",
    dawn: flags.proved
      ? "06:00 · Du bevisade att Kallfors ljög."
      : "06:00 · Du kunde inte bevisa att Kallfors ljög.",
    dark: flags.voice
      ? "21:40 · Du gick ut mot rösten."
      : "21:40 · Du stannade där du var.",
  })[at]

/** Whether that is as many as the police will listen to. */
export const enough = (flags: Flags) => onMySide(flags) >= VOICES
