export type Flags = Record<string, number>

export type Ending = "accident" | "all" | "swallow" | "three"

export const VOICES = 3

export const ENDINGS: Record<Ending, string> = {
  accident: "En olycka",
  all: "Alla kastar på",
  swallow: "Svalan flyger",
  three: "Tre röster",
}

export const CROSSROADS = ["dark", "ch4", "ch5"] as const

export type Crossroad = (typeof CROSSROADS)[number]

export const isCrossroad = (value: string): value is Crossroad =>
  CROSSROADS.includes(value as Crossroad)

export const doubted = (flags: Flags) => (flags.doubt ?? 0) >= 2

export const kariLocked = (flags: Flags) => !!flags.kariIn && !flags.kariFree

export const standing = (flags: Flags) => ({
  agda: !flags.exposed && !kariLocked(flags),
  kullberg: !doubted(flags),
  pertti: !flags.exposed,
  vivi: !flags.exposed,
})

export const voices = (flags: Flags) =>
  Object.values(standing(flags)).filter(Boolean).length

export const ending = (flags: Flags): Ending => {
  if (voices(flags) < VOICES) return flags.exposed ? "swallow" : "accident"
  return standing(flags).agda ? "all" : "three"
}

export const crossroadText = (at: Crossroad, flags: Flags) =>
  ({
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
