/** What the night remembers. Saves hold these, so a name cannot change. */
const FLAGS = [
  "dented",
  "doubt",
  "exposed",
  "hold",
  "kariFree",
  "kariIn",
  "krona",
  "objected",
  "released",
  "taught",
  "voice",
  "warned",
] as const

export type Flags = Readonly<Partial<Record<(typeof FLAGS)[number], number>>>

/** Keeps the flags the night knows, from a save or the address. */
export const knownFlags = (from: Record<string, number>): Flags =>
  Object.fromEntries(
    FLAGS.filter((flag) => flag in from).map((flag) => [flag, from[flag]]),
  )

export type Ending = "accident" | "all" | "empty" | "swallow" | "three"

export const VOICES = 3

export const ENDINGS: Record<Ending, string> = {
  accident: "En olycka",
  all: "Alla kastar på",
  empty: "Tom lave",
  swallow: "Svalan flyger",
  three: "Tre röster",
}

export const CROSSROADS = ["dark", "ch2", "ch4", "ch5"] as const

export type Crossroad = (typeof CROSSROADS)[number]

export const isCrossroad = (value: string): value is Crossroad =>
  CROSSROADS.includes(value as Crossroad)

/** So much doubt that Kullberg no longer stands with the keeper. */
const DOUBTED = 2

const doubt = (flags: Flags) => flags.doubt ?? 0

export const doubted = (flags: Flags) => doubt(flags) >= DOUBTED

const EVENTS = {
  /** Kallfors tells everyone that the keeper was out during the drill. */
  caughtOutside: (flags) => ({ doubt: doubt(flags) + 1 }),
  /** Only told apart from a proof the first time. */
  dented: () => ({ dented: 1 }),
  exposedAgda: () => ({ exposed: 1 }),
  freedKari: (flags) => ({ doubt: doubt(flags) + 1, kariFree: 1 }),
  lostTestimony: (flags) => ({ doubt: doubt(flags) + 1 }),
  /** The last testimony, where Kullberg gives up on the keeper for good. */
  lostTheDawn: (flags) => ({ doubt: Math.max(DOUBTED, doubt(flags)) }),
  objected: () => ({ objected: 1 }),
  releasedViviAndPertti: () => ({ released: 1 }),
  sankTheKrona: () => ({ krona: 1 }),
  taughtTestimony: () => ({ taught: 1 }),
  threatenedViviAndPertti: () => ({ hold: 1 }),
  tookKariIn: () => ({ kariIn: 1 }),
  /** Kari's story makes Vivi believe the keeper. */
  viviBelievesKari: (flags) => ({ doubt: Math.max(0, doubt(flags) - 1) }),
  warnedOfMisses: () => ({ warned: 1 }),
  wentToTheVoice: () => ({ voice: 1 }),
} satisfies Record<string, (flags: Flags) => Flags>

/** Something that happened that the rest of the night depends on. */
export type Happening = keyof typeof EVENTS

export const after = (flags: Flags, what: Happening): Flags => ({
  ...flags,
  ...EVENTS[what](flags),
})

export const kariLocked = (flags: Flags) => !!flags.kariIn && !flags.kariFree

/** Pertti and Vivi are still held to their promise by a threat. */
export const forced = (flags: Flags) => !!flags.hold && !flags.released

export const standing = (flags: Flags) => ({
  agda: !flags.exposed && !kariLocked(flags),
  kullberg: !doubted(flags),
  pertti: forced(flags) || !flags.exposed,
  vivi: forced(flags) || !flags.exposed,
})

export const voices = (flags: Flags) =>
  Object.values(standing(flags)).filter(Boolean).length

export const ending = (flags: Flags): Ending => {
  if (voices(flags) < VOICES) return flags.exposed ? "swallow" : "accident"
  if (forced(flags)) return "empty"
  return standing(flags).agda ? "all" : "three"
}

export const crossroadText = (at: Crossroad, flags: Flags) =>
  ({
    ch2: flags.hold
      ? flags.released
        ? "00:00 · Du hotade Vivi och Pertti, men lät dem slippa sedan."
        : "00:00 · Du hotade Vivi och Pertti."
      : "00:00 · Du lovade att glömma det du hörde i mörkret.",
    ch4: flags.kariIn
      ? flags.kariFree
        ? "02:00 · Du tog med Kari in som vittne, men släppte ut henne sedan."
        : "02:00 · Du tog med Kari in som vittne."
      : "02:00 · Du gömde Kari.",
    ch5: flags.exposed
      ? "03:00 · Du avslöjade Agda."
      : "03:00 · Du avslöjade inte Agda.",
    dark: flags.voice
      ? "21:40 · Du gick ut mot rösten."
      : "21:40 · Du stannade där du var.",
  })[at]
