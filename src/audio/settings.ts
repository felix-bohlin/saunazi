export type AudioSettings = { music: boolean; sounds: boolean }

const KEY = "saunazi.audio"

export const parseAudioSettings = (raw: string | null): AudioSettings => {
  const settings = { music: true, sounds: true }
  if (!raw) return settings
  try {
    const value = JSON.parse(raw) as Partial<AudioSettings>
    return {
      music: typeof value.music === "boolean" ? value.music : settings.music,
      sounds:
        typeof value.sounds === "boolean" ? value.sounds : settings.sounds,
    }
  } catch {
    return settings
  }
}

export const loadAudioSettings = () => {
  try {
    return parseAudioSettings(localStorage.getItem(KEY))
  } catch {
    return parseAudioSettings(null)
  }
}

export const saveAudioSettings = (settings: AudioSettings) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    // storage may be unavailable in private mode
  }
}
