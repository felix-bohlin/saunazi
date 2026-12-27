import { Ambience } from "./audio/ambience.ts"
import { Band } from "./audio/band.ts"
import { Hall } from "./audio/hall.ts"
import { isLead, Music, type Lead, type Mood } from "./audio/music.ts"
import { Rooms, type Place } from "./audio/rooms.ts"
import { play, Samples } from "./audio/samples.ts"
import { OF_THE_GAME, SFX, type SfxName } from "./audio/sfx.ts"
import { level, Synth } from "./audio/synth.ts"
import { Wireless } from "./audio/wireless.ts"

export type Sound = SfxName

let context: AudioContext | null = null
let synth: Synth | null = null
/** Where what happens in the night is played, which is heard in a place. */
let stage: Synth | null = null
/** The same, from further and further off. */
let distant: Synth[] = []
let rooms: Rooms | null = null
let wireless: Wireless | null = null
const samples = new Samples()
const musicians = new Band()
let music: Music | null = null
let ambience: Ambience | null = null
let fire = false
let mood: Mood = "none"
let stakes = 0
let lead: Lead | null = null
let depth = 0
let hushed = false

const MUTED = "ladles-muted"
const NO_MUSIC = "ladles-no-music"

const was = (key: string) => {
  try {
    return localStorage.getItem(key) !== null
  } catch {
    return false
  }
}

const note = (key: string, on: boolean) => {
  try {
    if (on) localStorage.setItem(key, "1")
    else localStorage.removeItem(key)
  } catch {
    return
  }
}

const VOLUME = "ladles-volume"
const MUSIC_VOLUME = "ladles-music-volume"
/** How loud it was when it was switched off. */
const LAST_VOLUME = "ladles-last-volume"

/** How loud it was left, from 0 to 1, or what an older on or off says. */
const left = (key: string, off: string) => {
  try {
    const value = localStorage.getItem(key)
    if (value !== null && Number.isFinite(Number(value)))
      return Math.max(0, Math.min(1, Number(value)))
  } catch {
    return 1
  }
  return was(off) ? 0 : 1
}

let volume = left(VOLUME, MUTED)
let musicVolume = left(MUSIC_VOLUME, NO_MUSIC)
let muted = volume === 0
let noMusic = musicVolume === 0
let master: GainNode | null = null
let band: GainNode | null = null
let fade: GainNode | null = null
let hall: Hall | null = null
let sheltered = false
/** Whether the wind and the stove are left out, to hear one thing at a time. */
let calm = false
/** Whether places are left out, to hear what they add. */
let bare = false
const place = (): Place | null => (bare ? null : sheltered ? "sauna" : "ice")
/** A change of music that waits for the old one to fade. */
let turning: number | null = null

/** How loud everything is, and how loud the music is in it, from 0 to 1. */
export const soundVolume = () => volume
export const musicLevel = () => musicVolume

/** An iPhone counts these as asking for sound, but not that a finger lands. */
const GESTURES = ["click", "keydown", "touchend"] as const
/** How long a context gets to start, in ms, before it is given up on. */
const PATIENCE = 1000

type WithAudioSession = Navigator & { audioSession?: { type: string } }

/**
 * An iPhone on silent plays nothing that a page makes by itself, unless the
 * page says that it is there to be listened to. That stops other apps from
 * playing, so it is only said while the sound is on.
 */
const claimSpeaker = () => {
  const { audioSession } = navigator as WithAudioSession
  if (audioSession) audioSession.type = muted ? "ambient" : "playback"
}

const open = () => {
  try {
    context = new AudioContext({ latencyHint: "interactive" })
  } catch {
    return
  }
  const out = level(context, 0.8 * volume)
  master = out
  band = level(context, musicVolume)
  band.connect(out)
  // When a lot is heard at once it is held back, rather than left to distort.
  const limit = context.createDynamicsCompressor()
  limit.threshold.value = -9
  limit.knee.value = 6
  limit.ratio.value = 8
  limit.attack.value = 0.003
  limit.release.value = 0.2
  out.connect(limit).connect(context.destination)
  synth = new Synth(context, out, musicians)
  rooms = new Rooms(context, out, place())
  stage = new Synth(context, rooms.in, musicians)
  distant = rooms.away.map((from) => new Synth(from.context, from, musicians))
  wireless = new Wireless(context, rooms.in, musicians)
  fade = level(context, 1)
  fade.connect(band)
  hall = new Hall(context, fade)
  const players = new Synth(context, fade, musicians, hall)
  if (music) music.use(players)
  else music = new Music(players, () => !muted && !noMusic && !hushed)
  music.lead = lead
  music.depth = depth
  music.play(mood, stakes)
  if (ambience) ambience.use(synth)
  else
    ambience = new Ambience(
      synth,
      () => !muted && !hushed && !calm && !document.hidden,
    )
  ambience.fire = fire
  ambience.sheltered = sheltered
}

/** Where the context was the last time it was checked on. */
let seen: { at: number; time: number } | null = null

/**
 * Starts the sound, from a tap or a key. A call or another app can stop it at
 * any time, and on an iPhone it may never come back, so it is checked on at
 * every tap and made anew if it has stood still since the last one.
 */
const wake = () => {
  const stuck =
    context &&
    seen &&
    performance.now() - seen.at > PATIENCE &&
    context.currentTime === seen.time
  if (stuck) {
    void context?.close().catch(() => {})
    context = null
  }
  claimSpeaker()
  if (!context) open()
  if (!context) return
  if (context.state !== "running") {
    // The tap that wakes it is heard, once it is awake.
    still = null
    void context.resume().catch(() => {})
  }
  if (!seen || stuck || performance.now() - seen.at > PATIENCE)
    seen = { at: performance.now(), time: context.currentTime }
}

/** Has the page make sound, from the first tap or key and while it is seen. */
export const startSound = () => {
  // The band is sent for at once, so that it is there when the music begins,
  // and so are the recordings. Neither needs the sound to have been let in.
  void musicians.load()
  void samples.load(new OfflineAudioContext(1, 1, 48_000))
  for (const gesture of GESTURES)
    document.addEventListener(gesture, wake, { capture: true, passive: true })
  // A phone goes on playing for a page that is out of sight, unless told.
  document.addEventListener("visibilitychange", () => {
    seen = null
    if (document.hidden) void context?.suspend().catch(() => {})
    else void context?.resume().catch(() => {})
  })
}

/** How the sound is doing, for the log. */
export const soundState = () => {
  const session = (navigator as WithAudioSession).audioSession?.type
  return [
    context
      ? `${context.state} at ${context.currentTime.toFixed(1)}s`
      : "not started",
    `session ${session ?? "unknown"}`,
    `sound ${Math.round(volume * 100)}`,
    `music ${Math.round(musicVolume * 100)}`,
  ].join(", ")
}

/** What to play. In a trial, the `at` stake says how tense it is, up to 3. */
export const playMusic = (next: Mood, at = 0) => {
  const changed = next !== mood
  mood = next
  stakes = at
  if (turning !== null) return
  const node = fade
  if (!changed || !music || !node || hushed) {
    music?.play(next, at)
    return
  }
  // What was playing fades out first, so that the two are not heard at once.
  node.gain.setTargetAtTime(0, node.context.currentTime, 0.12)
  turning = window.setTimeout(() => {
    turning = null
    music?.play(mood, stakes)
    fade?.gain.setTargetAtTime(1, fade.context.currentTime, 0.04)
  }, 450)
}

/** Whose music it is, if they have any. It comes in when there is room. */
export const leadMusic = (who: string) => {
  if (!isLead(who)) return
  lead = who
  if (music) music.lead = who
}

/** How much there is to play, from 0 to 3, as the truth gets closer. */
export const deepenMusic = (to: number) => {
  depth = to
  if (music) music.depth = to
}

/** Everything goes quiet at once, and comes back just as fast. */
export const holdBreath = (on: boolean) => {
  master?.gain.setTargetAtTime(
    on ? 0 : 0.8 * volume,
    master.context.currentTime,
    on ? 0.1 : 0.01,
  )
}

/**
 * Whether what is looked at is indoors, where the wind is fainter and what is
 * heard comes back from the walls, and not from across the ice.
 */
export const shelter = (on: boolean) => {
  sheltered = on
  if (ambience) ambience.sheltered = on
  rooms?.move(place())
}

/** Leaves out the wind and the stove, or puts them back. For listening. */
export const calmAir = (on: boolean) => {
  calm = on
}

/** Sends the band away, or for it again. For listening to the synth alone. */
export const sendBandAway = (away: boolean) => {
  musicians.away = away
}

/** Whether the band has arrived, and plays what the synth otherwise makes. */
export const bandIsHere = () => musicians.ready && !musicians.away

/** The recordings, for measuring what is played of them without playing it. */
export const theRecordings = () => samples

/** The band, for measuring what it plays without playing it. */
export const theBand = () => musicians

/** Takes the band's hall away, or puts it back. For listening to what it adds. */
export const emptyHall = (on: boolean) => hall?.empty(on)

/** Leaves the places out, or puts them back. For listening to what they add. */
export const bareSound = (on: boolean) => {
  bare = on
  rooms?.move(place())
}

/** Whether the stove is lit, and can be heard. */
export const crackle = (on: boolean) => {
  fire = on
  if (ambience) ambience.fire = on
}

/** Silence while the story catches up, whatever the player's own setting. */
export const hush = (on: boolean) => {
  hushed = on
}

const keep = (key: string, value: number) => {
  try {
    localStorage.setItem(key, `${value}`)
  } catch {
    return
  }
}

/** Glides there, since a jump in loudness is heard as a click. */
const glide = (node: GainNode | null, to: number) => {
  if (!node) return
  node.gain.setTargetAtTime(to, node.context.currentTime, 0.03)
}

export const setSoundVolume = (to: number) => {
  volume = Math.max(0, Math.min(1, to))
  muted = volume === 0
  keep(VOLUME, volume)
  note(MUTED, muted)
  glide(master, 0.8 * volume)
  claimSpeaker()
}

export const setMusicVolume = (to: number) => {
  musicVolume = Math.max(0, Math.min(1, to))
  noMusic = musicVolume === 0
  keep(MUSIC_VOLUME, musicVolume)
  note(NO_MUSIC, noMusic)
  glide(band, musicVolume)
}

/**
 * All sound on or off. It comes back as loud as it was switched off, and with
 * the music, even if that had been turned all the way down by itself.
 */
export const switchSound = (on: boolean) => {
  if (!on && volume > 0) keep(LAST_VOLUME, volume)
  setSoundVolume(on ? left(LAST_VOLUME, "") || 1 : 0)
  if (on && noMusic) setMusicVolume(1)
}

/** Since when a sound has been asked for while the context stood still. */
let still: number | null = null
/** How long after a tap that wakes the context a sound is still let through. */
const WAKING = 300

/**
 * Whether a sound asked for now is heard now. While the page is out of sight,
 * or a call has taken the speaker, the context stands still and the story goes
 * on. What is scheduled then would all be heard at once when it starts again.
 */
const sounding = () => {
  if (!synth || !context || muted || hushed || document.hidden) return false
  if (context.state === "running") {
    still = null
    return true
  }
  still ??= performance.now()
  return performance.now() - still < WAKING
}

/**
 * Plays a sound: a recording of it if there is one, or else as it is made.
 * `far` is how far off it is, from 0 for here to 1 for far away.
 */
export const sfx = (
  name: SfxName,
  amount = 1,
  pan = 0,
  recorded = true,
  far = 0,
) => {
  const there = distant[Math.round(far * (distant.length - 1))] ?? stage
  const to = OF_THE_GAME.has(name) ? synth : there
  if (!to || !sounding()) return
  const at = to.ctx.currentTime + 0.01
  const cut = recorded ? samples.pick(name, amount) : null
  if (cut) play(to, cut, at, pan)
  else SFX[name](to, at, amount, pan)
}

/**
 * Has a recording stand in for a sound while the page is open, or no longer.
 * Says whether it could be read as sound.
 */
export const tryRecording = async (
  name: SfxName,
  bytes: ArrayBuffer | null,
) => {
  if (!context) open()
  try {
    samples.try(
      name,
      bytes && context ? await context.decodeAudioData(bytes) : null,
    )
    return true
  } catch {
    return false
  }
}

/**
 * Switches the wireless on, with the station's signal and, on the hour, the
 * pips, or switches it off again.
 */
export const tuneWireless = (on: boolean, pips = false) => {
  if (!on) wireless?.tuneOut()
  else if (wireless && sounding()) wireless.tuneIn(pips)
}

export const siren = (seconds: number, steady = false) => {
  const to = stage
  if (!to || !sounding()) return
  const at = to.ctx.currentTime + 0.01
  const sweep = steady ? seconds : 2.4
  for (let start = 0; start < seconds; start += sweep)
    to.tone({
      at: at + start,
      attack: 0.4,
      decay: 0.2,
      duration: sweep,
      filter: { freq: 1400, type: "lowpass" },
      from: steady ? 520 : 300,
      gain: 0.09,
      sustain: 0.9,
      to: steady ? 520 : 560,
      wave: "triangle",
    })
}

export const slam = () => {
  const to = stage
  if (!to || !sounding()) return
  const at = to.ctx.currentTime + 0.01
  to.noise({
    at,
    attack: 0.001,
    decay: 0.16,
    duration: 0.22,
    filter: { freq: 1800, q: 0.8, type: "bandpass" },
    gain: 0.6,
    sustain: 0.1,
  })
  to.tone({
    at,
    attack: 0.002,
    decay: 0.45,
    duration: 0.6,
    filter: { freq: 700, type: "lowpass" },
    from: 140,
    gain: 0.55,
    sustain: 0.2,
    to: 45,
    wave: "sawtooth",
  })
  for (const [index, hz] of [196, 233, 277].entries())
    to.tone({
      at: at + 0.04 + index * 0.03,
      attack: 0.004,
      decay: 0.35,
      duration: 0.7,
      filter: { freq: 2400, type: "lowpass" },
      from: hz,
      gain: 0.12,
      sustain: 0.3,
      wave: "square",
    })
}
