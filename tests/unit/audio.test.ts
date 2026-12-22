import { describe, expect, it } from "vitest"
import {
  nightById,
  type AnticKind,
  type NightDef,
  type Season,
} from "../../shared/nights.ts"
import { ambienceLevels } from "../../src/audio/ambience.ts"
import {
  composeBar,
  SCALES,
  STEPS,
  styleFor,
  type Style,
} from "../../src/audio/compose.ts"
import { parseAudioSettings } from "../../src/audio/settings.ts"
import { cuesFor, panFor, SFX } from "../../src/audio/sfx.ts"
import { createNight } from "../../src/sim/night.ts"
import { createRng, next } from "../../src/sim/rng.ts"
import type { NightState, SimEvent } from "../../src/sim/types.ts"

const STYLES: Style[] = ["chill", "drinking", "hymn", "lofi", "march", "polka"]
const SEASONS: Season[] = ["autumn", "lucia", "midsummer", "spring", "winter"]
const ANTICS: AnticKind[] = [
  "achtung",
  "beerRaid",
  "bratwurst",
  "cannonball",
  "doorFlap",
  "gramophone",
  "ordnung",
  "pushups",
  "towelSnap",
]

const night = (id: number) => createNight(nightById(id)!, 1)

const random = (seed: number) => {
  const rng = createRng(seed)
  return () => next(rng)
}

const melodyNotes = (vibe: number) => {
  let notes = 0
  for (let bar = 0; bar < 40; bar++)
    notes += composeBar(
      "chill",
      bar,
      { season: "spring", vibe },
      random(bar),
    ).filter((note) => note.voice === "pluck").length
  return notes
}

const voices = (style: Style) =>
  new Set(
    composeBar(style, 0, { season: "autumn", vibe: 50 }, random(1)).map(
      (note) => note.voice,
    ),
  )

const shiftAt = (season: Season, hours: [number, number], hour: number) => {
  const def: NightDef = { ...nightById(1)!, hours, season }
  const s = createNight(def, 1)
  s.tick = Math.round(
    ((hour - hours[0]) / (hours[1] - hours[0])) * def.duration * 10,
  )
  s.weather = { ...s.weather, fog: 0, rain: 0, snow: 0 }
  return s
}

describe("audio settings", () => {
  it("defaults to everything on", () => {
    expect(parseAudioSettings(null)).toEqual({ music: true, sounds: true })
    expect(parseAudioSettings("not json")).toEqual({
      music: true,
      sounds: true,
    })
  })

  it("keeps saved choices and ignores junk", () => {
    expect(parseAudioSettings('{"music":false,"sounds":"no"}')).toEqual({
      music: false,
      sounds: true,
    })
  })
})

describe("composeBar", () => {
  it("writes playable notes for every style and season", () => {
    for (const style of STYLES)
      for (const season of SEASONS)
        for (let bar = 0; bar < 8; bar++) {
          const notes = composeBar(
            style,
            bar,
            { season, vibe: 70 },
            random(bar),
          )
          expect(notes.length, `${style} ${season}`).toBeGreaterThan(0)
          for (const note of notes) {
            expect(note.step).toBeGreaterThanOrEqual(0)
            expect(note.step).toBeLessThan(STEPS)
            expect(note.steps).toBeGreaterThan(0)
            expect(note.velocity).toBeGreaterThan(0)
            expect(note.velocity).toBeLessThanOrEqual(1)
          }
        }
  })

  it("keeps the chill melody in the season's scale", () => {
    for (const season of SEASONS)
      for (let bar = 0; bar < 16; bar++)
        for (const note of composeBar(
          "chill",
          bar,
          { season, vibe: 100 },
          random(bar),
        ))
          if (note.voice === "pluck" || note.voice === "bells")
            expect(SCALES[season]).toContain(note.midi % 12)
  })

  it("plays more melody when the vibe is good", () => {
    expect(melodyNotes(100)).toBeGreaterThan(melodyNotes(0) * 2)
  })

  it("adds drums only to the playlist's lo-fi beat", () => {
    expect(voices("chill").has("kick")).toBe(false)
    expect(voices("lofi").has("kick")).toBe(true)
    expect(voices("lofi").has("snare")).toBe(true)
  })
})

describe("styleFor", () => {
  it("plays chill music on an ordinary shift", () => {
    expect(styleFor(night(1), null)).toBe("chill")
  })

  it("lets the playlist beat the gramophone, and the gramophone beat the dance", () => {
    const s = night(12)
    s.tradition.dance = 5
    expect(styleFor(s, null)).toBe("polka")
    s.objects.push({ id: 1, kind: "gramophone", x: 100 })
    expect(styleFor(s, null)).toBe("march")
    s.effects.playlistLeft = 10
    expect(styleFor(s, null)).toBe("lofi")
  })

  it("sings a hymn while the Lucia choir is around", () => {
    const s = night(7)
    s.tradition.warned = true
    expect(styleFor(s, null)).toBe("hymn")
  })

  it("plays a one-shot song before going back", () => {
    expect(styleFor(night(3), "drinking")).toBe("drinking")
  })
})

describe("cuesFor", () => {
  const s = night(12)

  it("has a sound for every antic, arrival and ally", () => {
    for (const antic of ANTICS) {
      const [cue] = cuesFor({ antic, naziId: 1, type: "landed", x: 100 }, s)
      expect(cue && cue.name in SFX, antic).toBe(true)
    }
    for (const via of ["dinghy", "parachute", "uboat", "zeppelin"] as const)
      expect(cuesFor({ naziId: 1, type: "arrival", via }, s)).toHaveLength(1)
    for (const ally of [
      "birgitta",
      "moose",
      "pertti",
      "playlist",
      "swan",
    ] as const)
      expect(cuesFor({ ally, targetId: null, type: "ally" }, s)).toHaveLength(1)
  })

  it("warns with the same tell for every wind-up", () => {
    for (const antic of ANTICS)
      expect(cuesFor({ antic, naziId: 1, type: "windup" }, s)).toEqual([
        expect.objectContaining({ name: "tell" }),
      ])
  })

  it("babbles in the speaker's voice", () => {
    const event: SimEvent = {
      actor: "nazi",
      id: 4,
      key: "nazi.snap",
      type: "speech",
    }
    expect(cuesFor(event, s)).toEqual([
      expect.objectContaining({ name: "babble", voice: "nazi" }),
    ])
  })

  it("stays quiet for score popups and neutral goodbyes", () => {
    expect(cuesFor({ amount: 5, type: "score", x: 10 }, s)).toEqual([])
    expect(
      cuesFor({ guestId: 1, mood: "neutral", type: "guestLeft" }, s),
    ).toEqual([])
  })

  it("pans left to right without going hard to one side", () => {
    expect(panFor(0)).toBeCloseTo(-0.6)
    expect(panFor(384)).toBeCloseTo(0.6)
    expect(panFor(192)).toBeCloseTo(0)
  })
})

describe("ambienceLevels", () => {
  it("follows rain and the stove", () => {
    const s: NightState = night(1)
    const calm = ambienceLevels(s)
    s.weather = { ...s.weather, rain: 1 }
    s.sauna.logs = [10, 10, 10]
    const wet = ambienceLevels(s)
    expect(wet.rain).toBeGreaterThan(calm.rain)
    expect(wet.crackle).toBe(1)
    expect(wet.birds).toBe(0)
  })

  it("lets birds sing on a midsummer day but not on a winter night", () => {
    expect(
      ambienceLevels(shiftAt("midsummer", [6, 18], 12)).birds,
    ).toBeGreaterThan(0.5)
    expect(ambienceLevels(shiftAt("winter", [18, 23], 22)).birds).toBe(0)
  })
})
