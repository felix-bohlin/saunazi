import { CHAPTERS, type Chapter } from "../chapters.ts"

const NAMES: Record<string, string> = {
  computer: "Computer",
  dawn: "Dawn",
  en: "English",
  epilogue: "Epilogue",
  phone: "Phone",
  prologue: "Prologue",
  sv: "Swedish",
  tablet: "Tablet",
}

export const nameOf = (id: string) =>
  NAMES[id] ?? id.replace(/^ch(\d)$/, "Chapter $1")

export const LEVELS = ["", "Easy", "Medium", "Hard"]

export const inOrder = (a: string, b: string) =>
  CHAPTERS.indexOf(a as Chapter) - CHAPTERS.indexOf(b as Chapter)

export const spent = (seconds: number) => {
  if (seconds < 90) return `${Math.round(seconds)} s`
  const minutes = Math.round(seconds / 60)
  return minutes < 90 ? `${minutes} min` : `${(minutes / 60).toFixed(1)} h`
}

export const share = (part: number, whole: number) =>
  whole ? `${Math.round((100 * part) / whole)}%` : "–"

export const many = (count: number, one: string, more = `${one}s`) =>
  `${count} ${count === 1 ? one : more}`

export const when = (at: number) =>
  new Date(at).toLocaleString("en-GB", {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
  })
