import type { Chapter } from "./chapters.ts"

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
  "accused",
  "dented",
  "doubt",
  "exposed",
  "guessed",
  "guesses",
  "hold",
  "elseMarieFree",
  "elseMarieIn",
  "krona",
  "lost",
  "named",
  "objected",
  "placed",
  "poem",
  "proved",
  "refusedKullberg",
  "refusedPertti",
  "released",
  "sawHeat",
  "suspect",
  "taught",
  "told",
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

export const CROSSROADS = ["dark", "ch2", "ch4", "ch5", "ch6", "dawn"] as const

export type Crossroad = (typeof CROSSROADS)[number]

/** Where in the night someone can begin: a chapter, or as it gets dark. */
export type Spot = Chapter | Crossroad

/** So much doubt that Bullberg no longer stands with the keeper. */
const DOUBTED = 2

const doubt = (flags: Flags) => flags.doubt ?? 0

export const doubted = (flags: Flags) => doubt(flags) >= DOUBTED

const EVENTS = {
  /** What the keeper answered when Vivi asked at nine if she should be afraid. */
  calledItAnAdmirer: () => ({ poem: 2 }),
  calledItAThreat: () => ({ poem: 1 }),
  /** Kallfors tells everyone that the keeper was out during the drill. */
  caughtOutside: (flags) => ({ doubt: doubt(flags) + 1 }),
  exposedAgda: () => ({ exposed: 1 }),
  freedElseMarie: (flags) => ({ doubt: doubt(flags) + 1, elseMarieFree: 1 }),
  /** Whether Tommy was told about the krona. He could hear it anyway. */
  hidItFromTommy: () => ({ told: 2 }),
  /** The last testimony. With nothing proved, nobody has anything to stand on. */
  lostTheDawn: (flags) => ({
    doubt: Math.max(DOUBTED, doubt(flags)),
    lost: 1,
  }),
  /** The keeper knows who it was. Until then he is one of the others. */
  namedKallfors: () => ({ named: 1 }),
  objected: () => ({ objected: 1 }),
  refusedBullberg: () => ({ refusedKullberg: 1 }),
  refusedPertti: () => ({ refusedPertti: 1 }),
  releasedViviAndPertti: () => ({ released: 1 }),
  /** The meter that shows how hot it is has come up. */
  sawTheHeat: () => ({ sawHeat: 1 }),
  sankTheKrona: () => ({ krona: 1 }),
  threatenedViviAndPertti: () => ({ hold: 1 }),
  toldTommy: () => ({ told: 1 }),
  tookElseMarieIn: () => ({ elseMarieIn: 1 }),
  /** Else-Marie's story makes Vivi believe the keeper. */
  viviBelievesElseMarie: (flags) => ({ doubt: Math.max(0, doubt(flags) - 1) }),
  wentToTheVoice: () => ({ voice: 1 }),
  /** The keeper has seen that guessing costs something. */
  warned: () => ({ warned: 1 }),
  /** Enough of what Kallfors said at dawn is proved to be lies, which wins some trust back. */
  wonTheDawn: (flags) => ({ doubt: Math.max(0, doubt(flags) - 1), proved: 1 }),
} satisfies Record<string, (flags: Flags) => Flags>

export type Suspect = (typeof SUSPECTS)[number]

/** Something that happened that the rest of the night depends on. */
export type Happening = keyof typeof EVENTS

export const after = (flags: Flags, what: Happening): Flags => ({
  ...flags,
  ...EVENTS[what](flags),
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

/** Someone else than Kallfors, for the keeper to settle on. */
export type Wronged = Exclude<Suspect, "kallfors">

export const accusing = (flags: Flags, who: Wronged): Flags => ({
  ...flags,
  accused: SUSPECTS.indexOf(who) + 1,
})

export const accused = (flags: Flags) => {
  const who = SUSPECTS[(flags.accused ?? 0) - 1]
  return who === "kallfors" ? undefined : who
}

/** Pertti and Vivi are still held to their promise by a threat. */
export const forced = (flags: Flags) => !!flags.hold && !flags.released

/**
 * Who speaks up for the keeper when the police are on their way. Nobody does
 * for a keeper who could not prove at dawn that Kallfors lied.
 */
export const standing = (flags: Flags) => ({
  agda: !flags.lost && !flags.exposed && !elseMarieLocked(flags),
  kullberg: !flags.lost && !doubted(flags),
  pertti: !flags.lost && (forced(flags) || !flags.exposed),
  vivi: !flags.lost && (forced(flags) || !flags.exposed),
})

export const voices = (flags: Flags) =>
  Object.values(standing(flags)).filter(Boolean).length

/** The guests who can speak up for the keeper, from the stove and outwards. */
export const BENCH = ["agda", "kullberg", "pertti", "vivi"] as const

/**
 * Everyone the player is shown as someone who may be on the keeper's side. Were
 * Kallfors left out, it would say who did it long before the keeper knows.
 */
export const GUESTS = [...BENCH, "kallfors"] as const

export type Guest = (typeof GUESTS)[number]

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

const kullbergsSide = (flags: Flags): Omit<Side, "who"> => {
  // Proving at dawn that Kallfors lied takes one doubt away.
  const left = DOUBTED + (decided(flags) ? 0 : 1) - doubt(flags)
  if (left <= 0)
    return {
      leaning: "silent",
      title: "Bullberg är inte på min sida",
      why: "Bullberg tror inte att jag vet vad jag gör. Han tänker tiga när polisen kommer.",
    }
  if (left === 1 && !decided(flags))
    return {
      leaning: "unsure",
      title: "Bullberg tvekar",
      why: "Bullberg tvekar. Tappar jag bort mig en enda gång till tänker han tiga.",
    }
  return doubt(flags) > 0
    ? {
        leaning: "with",
        title: "Bullberg är inte helt säker på mig",
        why: "Bullberg har börjat titta bort när jag pratar, men än lyssnar han.",
      }
    : {
        leaning: "with",
        title: "Bullberg är på min sida",
        why: "Bullberg lyssnar på mig. Han vill att någon annan ska reda ut det här.",
      }
}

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

const theirSide = (flags: Flags): Omit<Side, "who"> =>
  forced(flags)
    ? {
        leaning: "held",
        title: "Vivi och Pertti gör som jag säger",
        why: flags.exposed
          ? "Jag hotade Vivi och Pertti, och sedan lämnade jag ut Agda. De säger som jag bara så länge de måste."
          : "Jag hotade Vivi och Pertti. De säger som jag för att de måste, och inte för min skull.",
      }
    : flags.exposed
      ? {
          leaning: "silent",
          title: "Vivi och Pertti är inte på min sida",
          why: "Jag lämnade ut Agda till direktören. Vivi och Pertti litar inte på mig efter det.",
        }
      : {
          leaning: "with",
          title: "Vivi och Pertti är på min sida",
          why: flags.hold
            ? "Jag hotade Vivi och Pertti, men jag tog tillbaka det. Nu gör de som de själva vill, och de vill detsamma som jag."
            : "Vivi och Pertti vet att jag kan tiga. De litar på mig.",
        }

/**
 * Kallfors never speaks up for the keeper. Before that is known he goes along
 * with whoever has the most people, so that those who are shown never look like
 * enough when they are not.
 */
const kallforsSide = (flags: Flags, others: number): Omit<Side, "who"> => {
  if (flags.named)
    return {
      leaning: "silent",
      title: "Direktör Kallfors är inte på min sida",
      why: "Det var direktör Kallfors som stod vid stegen med Tommy. Han kommer att säga att det var en olycka.",
    }
  if (others > VOICES)
    return {
      leaning: "with",
      title: "Direktör Kallfors är på min sida",
      why: "Direktör Kallfors vill att allt ska gå rätt till. Då borde han vilja det här också.",
    }
  if (others === VOICES)
    return {
      leaning: "unsure",
      title: "Direktör Kallfors tvekar",
      why: "Direktör Kallfors håller med den som har flest med sig. Än så länge är det jag.",
    }
  if (flags.exposed && !forced(flags))
    return {
      leaning: "with",
      title: "Direktör Kallfors är på min sida",
      why: "Jag gav direktör Kallfors det han ville ha. Så nöjd har han aldrig varit med mig.",
    }
  return {
    leaning: "silent",
    title: "Direktör Kallfors är inte på min sida",
    why: "Direktör Kallfors håller med den som har flest med sig, och det är inte jag.",
  }
}

const seeming = (sides: Side[]) =>
  sides
    .filter(({ leaning }) => leaning !== "silent")
    .reduce((sum, { who }) => sum + who.length, 0)

/** Those who can speak up for the keeper, and where they stand. */
const benchSides = (flags: Flags): Side[] => [
  { ...agdasSide(flags), who: ["agda"] },
  { ...kullbergsSide(flags), who: ["kullberg"] },
  { ...theirSide(flags), who: ["pertti", "vivi"] },
]

/**
 * Who would speak up for a keeper who proves at dawn that Kallfors lied, as far
 * as the keeper knows. For the four it goes by `standing`, which is what happens
 * when the police come.
 */
export const sides = (flags: Flags): Side[] => [
  ...benchSides(flags),
  { ...kallforsSide(flags, onMySide(flags)), who: ["kallfors"] },
]

/** How many of the four that is. */
export const onMySide = (flags: Flags) => seeming(benchSides(flags))

/** And how many it looks like, before Kallfors has been found out. */
export const seemOnMySide = (flags: Flags) => seeming(sides(flags))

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
    ch6: "05:00 · Du misstänkte fel person.",
    dawn: flags.proved
      ? "06:00 · Du bevisade att Kallfors ljög."
      : "06:00 · Du kunde inte bevisa att Kallfors ljög.",
    dark: flags.voice
      ? "21:40 · Du gick ut mot rösten."
      : "21:40 · Du stannade där du var.",
  })[at]

/** Whether that is as many as the police will listen to. */
export const enough = (flags: Flags) => onMySide(flags) >= VOICES
