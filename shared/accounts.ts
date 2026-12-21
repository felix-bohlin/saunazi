export const USERNAME_MIN = 3
export const USERNAME_MAX = 16
export const PIN_MIN = 4
export const PIN_MAX = 8

export type UsernameProblem = "blocked" | "chars" | "long" | "short"
export type PinProblem = "digits" | "long" | "short"

const BLOCKED_PARTS = [
  "1488",
  "14words",
  "adolf",
  "aryan",
  "auschwitz",
  "eichmann",
  "fuehrer",
  "fuhrer",
  "gestapo",
  "goebbels",
  "goering",
  "hakenkreuz",
  "heil",
  "himmler",
  "hitler",
  "holocaust",
  "kkk",
  "mengele",
  "natsoc",
  "nazi",
  "nigg",
  "nsdap",
  "rahowa",
  "reich",
  "sieg",
  "swastika",
  "whitepower",
  "wpww",
  "zyklon",
]

const BLOCKED_NAMES = [
  "88",
  "admin",
  "hh",
  "moderator",
  "root",
  "saunazi",
  "ss",
  "system",
]

const LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
}

const plain = (name: string) =>
  name
    .replaceAll("_", "")
    .split("")
    .map((char) => LEET[char] ?? char)
    .join("")

export const normalizeUsername = (name: string) => name.trim().toLowerCase()

export const usernameProblem = (input: string): UsernameProblem | null => {
  const name = normalizeUsername(input)
  if (name.length < USERNAME_MIN) return "short"
  if (name.length > USERNAME_MAX) return "long"
  if (!/^[a-z0-9_]+$/.test(name)) return "chars"
  const squashed = name.replaceAll("_", "")
  const readable = plain(name)
  if (
    BLOCKED_NAMES.includes(squashed) ||
    BLOCKED_PARTS.some(
      (part) => squashed.includes(part) || readable.includes(part),
    )
  )
    return "blocked"
  return null
}

export const pinProblem = (pin: string): PinProblem | null => {
  if (!/^\d*$/.test(pin)) return "digits"
  if (pin.length < PIN_MIN) return "short"
  if (pin.length > PIN_MAX) return "long"
  return null
}
