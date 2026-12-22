import { NIGHTS } from "../shared/nights.ts"

export type Progress = {
  best: Record<string, number>
  stars: Record<string, number>
}

const RUN_KEY = "saunazi.run"
const LOG_KEY = "saunazi.log"
const KEY = "saunazi.progress"

const empty = (): Progress => ({ best: {}, stars: {} })

export const parseProgress = (raw: string | null): Progress => {
  if (!raw) return empty()
  try {
    const value = JSON.parse(raw) as Partial<Progress>
    return {
      best: typeof value.best === "object" && value.best ? value.best : {},
      stars: typeof value.stars === "object" && value.stars ? value.stars : {},
    }
  } catch {
    return empty()
  }
}

export const loadProgress = () => {
  try {
    return parseProgress(localStorage.getItem(KEY))
  } catch {
    return empty()
  }
}

const store = (progress: Progress) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress))
  } catch {
    // storage may be unavailable in private mode
  }
}

export const loadLog = () => {
  try {
    return localStorage.getItem(LOG_KEY)
  } catch {
    return null
  }
}

export const loadRunId = () => {
  try {
    return localStorage.getItem(RUN_KEY)
  } catch {
    return null
  }
}

export const storeLog = (log: string, runId: string | null) => {
  try {
    // Dropped first, so a failed write can't pair a log with another run.
    localStorage.removeItem(RUN_KEY)
    localStorage.setItem(LOG_KEY, log)
    if (runId) localStorage.setItem(RUN_KEY, runId)
  } catch {
    // storage may be full or unavailable
  }
}

export const recordNight = (
  progress: Progress,
  night: number,
  score: number,
  stars: number,
) => {
  const key = String(night)
  const newBest = score > (progress.best[key] ?? -Infinity)
  const next: Progress = {
    best: {
      ...progress.best,
      [key]: newBest ? score : (progress.best[key] ?? score),
    },
    stars: {
      ...progress.stars,
      [key]: Math.max(stars, progress.stars[key] ?? 0),
    },
  }
  store(next)
  return { newBest, progress: next }
}

export const isUnlocked = (progress: Progress, night: number) => {
  if (night === 1) return true
  if (night === 0) return (progress.stars[String(NIGHTS.length)] ?? 0) >= 1
  return (progress.stars[String(night - 1)] ?? 0) >= 1
}

export const nextNight = (progress: Progress) => {
  let night = 1
  while (night < NIGHTS.length && isUnlocked(progress, night + 1)) night++
  return night
}
