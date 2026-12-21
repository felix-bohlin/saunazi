import type { SpeechKey } from "../sim/types.ts"
import { en, type MessageKey } from "./en.ts"
import { GERMLISH, type NaziLine } from "./germlish.ts"
import { sv } from "./sv.ts"

export const LANGUAGES = ["en", "sv"] as const
export type Language = (typeof LANGUAGES)[number]

const DICTIONARIES: Record<Language, Record<MessageKey, string>> = { en, sv }
const STORAGE_KEY = "saunazi.language"

const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.includes(value as Language)

export const detectLanguage = (
  stored: string | null,
  preferred: readonly string[],
): Language => {
  if (isLanguage(stored)) return stored
  for (const tag of preferred) {
    const base = tag.toLowerCase().split("-")[0]
    if (
      base === "sv" ||
      base === "fi" ||
      base === "no" ||
      base === "nb" ||
      base === "da"
    )
      return "sv"
    if (isLanguage(base)) return base
  }
  return "en"
}

let current: Language = "en"
const listeners = new Set<(language: Language) => void>()

export const language = () => current

export const initLanguage = () => {
  let stored: string | null = null
  try {
    stored = localStorage.getItem(STORAGE_KEY)
  } catch {
    stored = null
  }
  setLanguage(
    detectLanguage(stored, navigator.languages ?? [navigator.language]),
    false,
  )
}

export const setLanguage = (next: Language, persist = true) => {
  current = next
  document.documentElement.lang = next
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // storage may be unavailable in private mode
    }
  }
  for (const listener of listeners) listener(next)
}

export const onLanguageChange = (listener: (language: Language) => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const translate = (
  lang: Language,
  key: MessageKey,
  vars: Record<string, number | string> = {},
) =>
  DICTIONARIES[lang][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  )

export const t = (key: MessageKey, vars?: Record<string, number | string>) =>
  translate(current, key, vars)

export const variants = (lang: Language, key: SpeechKey): readonly string[] =>
  key.startsWith("nazi.")
    ? GERMLISH[key as NaziLine]
    : translate(lang, key as MessageKey).split("|")

export const speech = (key: SpeechKey, roll: number) => {
  const options = variants(current, key)
  return options[Math.floor(roll * options.length) % options.length] ?? ""
}

export type { MessageKey }
