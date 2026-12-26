export type Language = "en" | "sv"

const KEY = "ladles-language"

/** What is only kept by those who played before there was a choice. */
const PLAYED = ["ladles-save", "ladles-endings", "ladles-crossroads"]

const isLanguage = (value: unknown): value is Language =>
  value === "en" || value === "sv"

/**
 * The language of someone who has not chosen one. A night that is already
 * under way goes on in Swedish, which was once the only language.
 */
export const firstLanguage = (
  played: boolean,
  preferred: readonly string[],
): Language => (played || /^sv\b/i.test(preferred[0] ?? "sv") ? "sv" : "en")

/** The address can choose, then the player, and then their browser. */
const find = (): Language => {
  if (typeof document === "undefined") return "sv"
  const asked = new URLSearchParams(location.search).get("lang")
  try {
    const chosen = isLanguage(asked) ? asked : localStorage.getItem(KEY)
    const found = isLanguage(chosen)
      ? chosen
      : firstLanguage(
          PLAYED.some((key) => localStorage.getItem(key)),
          navigator.languages,
        )
    localStorage.setItem(KEY, found)
    return found
  } catch {
    return isLanguage(asked) ? asked : firstLanguage(false, navigator.languages)
  }
}

/** It stays the same until the page is loaded again. */
export const language = find()

export const other: { id: Language; name: string } =
  language === "sv"
    ? { id: "en", name: "English" }
    : { id: "sv", name: "Svenska" }

export const chooseLanguage = (id: Language) => {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    return
  }
}

export type Values = Record<string, number | string>

/** Puts values where the text has their names in braces. */
export const place = (text: string, values: Values) =>
  text.replace(/\{(\w+)\}/g, (hole, name: string) => `${values[name] ?? hole}`)

/** What was shown without a translation, for the tests to look at. */
export const untranslated = new Set<string>()

/** The English for each Swedish text, once it has been fetched. */
let words: Record<string, string> = {}

export const learn = (english: Record<string, string>) => {
  words = english
}

const translate = (text: string) => {
  if (language === "sv") return text
  const english = words[text]
  if (english === undefined && /\p{L}/u.test(text)) untranslated.add(text)
  return english ?? text
}

/**
 * The text in the player's language. The story is written in Swedish, and the
 * Swedish is what saves and logs go by, so only translate what is shown.
 */
export const t = (text: string, values: Values = {}) =>
  place(
    translate(text),
    Object.fromEntries(
      Object.entries(values).map(([name, value]) => [
        name,
        typeof value === "string" ? translate(value) : value,
      ]),
    ),
  )
