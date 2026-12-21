import type { Season } from "../../shared/nights.ts"
import { choirExpected } from "../sim/traditions.ts"
import type { NightState } from "../sim/types.ts"
import type { Voice } from "./instruments.ts"

export type Style = "chill" | "drinking" | "hymn" | "lofi" | "march" | "polka"

export type Note = {
  midi: number
  step: number
  steps: number
  velocity: number
  voice: Voice
}

export type Mood = { season: Season; vibe: number }

type Chord = { root: number; tones: number[] }
type Tune = { chords: Chord[]; melody: [number, number, number][][] }

export const STEPS = 16

export const STYLES: Record<
  Style,
  { gramophone: boolean; swing: number; tempo: number }
> = {
  chill: { gramophone: false, swing: 0.1, tempo: 76 },
  drinking: { gramophone: false, swing: 0, tempo: 112 },
  hymn: { gramophone: false, swing: 0, tempo: 64 },
  lofi: { gramophone: false, swing: 0.18, tempo: 80 },
  march: { gramophone: true, swing: 0, tempo: 116 },
  polka: { gramophone: false, swing: 0, tempo: 132 },
}

const chord = (root: number, ...tones: number[]): Chord => ({ root, tones })

const PROGRESSIONS: Record<Season, Chord[]> = {
  autumn: [
    chord(57, 0, 3, 7, 10, 14),
    chord(53, 0, 4, 7, 11, 14),
    chord(48, 0, 4, 7, 11, 14),
    chord(55, 0, 4, 7, 9, 14),
  ],
  lucia: [
    chord(55, 0, 4, 7, 11, 14),
    chord(52, 0, 3, 7, 10, 14),
    chord(48, 0, 4, 7, 11, 14),
    chord(50, 0, 5, 7, 10, 14),
  ],
  midsummer: [
    chord(48, 0, 4, 7, 11, 14),
    chord(57, 0, 3, 7, 10, 14),
    chord(50, 0, 3, 7, 10, 14),
    chord(55, 0, 4, 7, 10, 14),
  ],
  spring: [
    chord(53, 0, 4, 7, 11, 14),
    chord(52, 0, 3, 7, 10, 14),
    chord(50, 0, 3, 7, 10, 14),
    chord(48, 0, 4, 7, 11, 14),
  ],
  winter: [
    chord(50, 0, 3, 7, 10, 14),
    chord(46, 0, 4, 7, 11, 14),
    chord(53, 0, 4, 7, 11, 14),
    chord(48, 0, 5, 7, 9, 14),
  ],
}

export const SCALES: Record<Season, number[]> = {
  autumn: [0, 2, 4, 7, 9],
  lucia: [2, 4, 7, 9, 11],
  midsummer: [0, 2, 4, 7, 9],
  spring: [0, 2, 5, 7, 9],
  winter: [0, 2, 5, 7, 9],
}

const HYMN = [
  chord(55, 0, 4, 7),
  chord(52, 0, 3, 7),
  chord(48, 0, 4, 7),
  chord(50, 0, 4, 7),
]

const POLKA: Tune = {
  chords: [
    chord(48, 0, 4, 7),
    chord(55, 0, 4, 10),
    chord(55, 0, 4, 10),
    chord(48, 0, 4, 7),
  ],
  melody: [
    [
      [0, 76, 2],
      [2, 79, 2],
      [4, 84, 2],
      [6, 79, 2],
      [8, 76, 2],
      [10, 79, 2],
      [12, 84, 4],
    ],
    [
      [0, 74, 2],
      [2, 77, 2],
      [4, 83, 2],
      [6, 77, 2],
      [8, 74, 2],
      [10, 79, 2],
      [12, 83, 4],
    ],
    [
      [0, 71, 2],
      [2, 72, 2],
      [4, 74, 2],
      [6, 77, 2],
      [8, 79, 2],
      [10, 77, 2],
      [12, 76, 2],
      [14, 74, 2],
    ],
    [
      [0, 72, 2],
      [2, 76, 2],
      [4, 79, 2],
      [6, 76, 2],
      [8, 72, 8],
    ],
  ],
}

const DRINKING: Tune = {
  chords: [
    chord(53, 0, 4, 7),
    chord(48, 0, 4, 10),
    chord(53, 0, 4, 7),
    chord(48, 0, 4, 10),
  ],
  melody: [
    [
      [0, 72, 2],
      [2, 77, 2],
      [4, 77, 2],
      [6, 81, 2],
      [8, 79, 2],
      [10, 77, 6],
    ],
    [
      [0, 76, 2],
      [2, 79, 2],
      [4, 79, 2],
      [6, 82, 2],
      [8, 81, 2],
      [10, 79, 6],
    ],
    [
      [0, 81, 2],
      [2, 81, 2],
      [4, 84, 4],
      [8, 81, 2],
      [10, 77, 2],
      [12, 79, 4],
    ],
    [
      [0, 79, 2],
      [2, 76, 2],
      [4, 72, 2],
      [6, 76, 2],
      [8, 77, 8],
    ],
  ],
}

const MARCH: Tune = {
  chords: [
    chord(46, 0, 4, 7),
    chord(53, 0, 4, 10),
    chord(46, 0, 4, 7),
    chord(53, 0, 4, 10),
  ],
  melody: [
    [
      [0, 77, 3],
      [3, 77, 1],
      [4, 74, 2],
      [6, 77, 2],
      [8, 82, 4],
      [12, 77, 4],
    ],
    [
      [0, 75, 3],
      [3, 75, 1],
      [4, 72, 2],
      [6, 75, 2],
      [8, 81, 4],
      [12, 77, 4],
    ],
    [
      [0, 74, 2],
      [2, 77, 2],
      [4, 82, 2],
      [6, 86, 2],
      [8, 84, 2],
      [10, 82, 2],
      [12, 81, 2],
      [14, 79, 2],
    ],
    [
      [0, 77, 2],
      [2, 81, 2],
      [4, 84, 2],
      [6, 81, 2],
      [8, 82, 8],
    ],
  ],
}

export const TUNES = { drinking: DRINKING, march: MARCH, polka: POLKA }

export const ONE_SHOT_BARS = { drinking: 4 }

const inRange = (midi: number, low: number, high: number) => {
  let value = midi
  while (value < low) value += 12
  while (value > high) value -= 12
  return value
}

export const voicing = (c: Chord, low = 55, high = 76) =>
  [
    ...new Set(c.tones.map((tone) => inRange(c.root + tone, low, high))),
  ].toSorted((a, b) => a - b)

const scaleNotes = (season: Season, low: number, high: number) => {
  const notes: number[] = []
  for (let midi = low; midi <= high; midi++)
    if (SCALES[season].includes(midi % 12)) notes.push(midi)
  return notes
}

const note = (
  voice: Voice,
  midi: number,
  step: number,
  steps: number,
  velocity: number,
): Note => ({ midi, step, steps, velocity, voice })

const melody = (
  mood: Mood,
  c: Chord,
  rng: () => number,
  voice: Voice,
  density: number,
) => {
  const scale = scaleNotes(mood.season, 67, 88)
  const top = Math.max(...voicing(c, 67, 84))
  let index = scale.findIndex((midi) => midi >= top)
  if (index < 0) index = scale.length - 1
  const notes: Note[] = []
  for (let step = 0; step < STEPS; step += 2) {
    if (rng() >= density) continue
    const move = Math.floor(rng() * 5) - 2
    index = Math.max(0, Math.min(scale.length - 1, index + move))
    const midi = scale[index]
    if (midi !== undefined)
      notes.push(note(voice, midi, step, 2, 0.55 + rng() * 0.35))
  }
  return notes
}

const chill = (bar: number, mood: Mood, rng: () => number, drums: boolean) => {
  const progression = PROGRESSIONS[mood.season]
  const c = progression[bar % progression.length] ?? chord(48, 0, 4, 7)
  const next = progression[(bar + 1) % progression.length] ?? c
  const root = inRange(c.root, 36, 47)
  const notes: Note[] = [note("bass", root, 0, 6, 0.9)]
  if (rng() < 0.6)
    notes.push(note("bass", rng() < 0.5 ? root + 7 : root, 10, 4, 0.7))
  if (rng() < 0.3)
    notes.push(note("bass", inRange(next.root, 36, 47) - 1, 14, 2, 0.5))
  const chordNotes = voicing(c)
  for (const midi of chordNotes) notes.push(note("keys", midi, 0, 10, 0.8))
  if (rng() < 0.55) {
    const step = rng() < 0.5 ? 6 : 7
    for (const midi of chordNotes.slice(1))
      notes.push(note("keys", midi, step, 6, 0.5))
  }
  const vibe = Math.max(0, Math.min(1, mood.vibe / 100))
  const voice =
    mood.season === "winter" || mood.season === "lucia" ? "bells" : "pluck"
  notes.push(...melody(mood, c, rng, voice, 0.08 + vibe * 0.3))
  if (drums) {
    notes.push(note("kick", 36, 0, 1, 0.9), note("kick", 36, 10, 1, 0.7))
    if (rng() < 0.4) notes.push(note("kick", 36, 7, 1, 0.5))
    notes.push(note("snare", 38, 4, 1, 0.7), note("snare", 38, 12, 1, 0.7))
    for (let step = 0; step < STEPS; step += 2)
      notes.push(note("hat", 42, step, 1, 0.35 + rng() * 0.25))
    for (let step = 0; step < STEPS; step++)
      if (rng() < 0.45) notes.push(note("crackle", 0, step, 1, rng()))
  } else {
    for (const step of [2, 6, 10, 14])
      if (rng() < 0.8) notes.push(note("hat", 42, step, 1, 0.18 + rng() * 0.1))
  }
  return notes
}

const hymn = (bar: number, rng: () => number) => {
  const c = HYMN[bar % HYMN.length] ?? chord(55, 0, 4, 7)
  const notes: Note[] = voicing(c, 57, 72).map((midi) =>
    note("choir", midi, 0, 16, 0.9),
  )
  notes.push(note("bass", inRange(c.root, 36, 47), 0, 14, 0.45))
  const scale = scaleNotes("lucia", 74, 86)
  for (const step of [0, 4, 8, 12])
    if (rng() < 0.45) {
      const midi = scale[Math.floor(rng() * scale.length)]
      if (midi !== undefined) notes.push(note("bells", midi, step, 4, 0.6))
    }
  return notes
}

const tune = (
  t: Tune,
  bar: number,
  lead: Voice,
  stab: Voice,
  rng: () => number,
) => {
  const index = bar % t.chords.length
  const c = t.chords[index] ?? chord(48, 0, 4, 7)
  const root = inRange(c.root, 36, 47)
  const notes: Note[] = [
    note("tuba", root, 0, 3, 0.9),
    note("tuba", root + 7, 8, 3, 0.8),
  ]
  for (const step of [4, 12])
    for (const midi of voicing(c, 60, 72))
      notes.push(note(stab, midi, step, 2, 0.5))
  for (const [step, midi, steps] of t.melody[index] ?? [])
    notes.push(note(lead, midi, step, steps, 0.85))
  if (lead === "brass") {
    notes.push(note("snare", 38, 4, 1, 0.45), note("snare", 38, 12, 1, 0.45))
    if (index === 3)
      for (const step of [13, 14, 15])
        notes.push(note("snare", 38, step, 1, 0.25 + step * 0.02))
    for (let step = 0; step < STEPS; step++)
      if (rng() < 0.5) notes.push(note("crackle", 0, step, 1, rng()))
  }
  return notes
}

export const composeBar = (
  style: Style,
  bar: number,
  mood: Mood,
  rng: () => number,
): Note[] => {
  switch (style) {
    case "chill":
      return chill(bar, mood, rng, false)
    case "drinking": {
      const notes = tune(DRINKING, bar, "accordion", "accordion", rng)
      for (const [step, midi, steps] of DRINKING.melody[bar % 4] ?? [])
        notes.push(note("choir", midi - 12, step, steps, 0.7))
      return notes
    }
    case "hymn":
      return hymn(bar, rng)
    case "lofi":
      return chill(bar, mood, rng, true)
    case "march":
      return tune(MARCH, bar, "brass", "brass", rng)
    case "polka":
      return tune(POLKA, bar, "accordion", "accordion", rng)
  }
}

export const styleFor = (s: NightState, oneShot: Style | null): Style => {
  if (s.effects.playlistLeft > 0) return "lofi"
  if (s.objects.some((object) => object.kind === "gramophone")) return "march"
  if (s.tradition.dance > 0) return "polka"
  if (oneShot) return oneShot
  if (choirExpected(s)) return "hymn"
  return "chill"
}
