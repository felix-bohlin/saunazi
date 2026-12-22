import type { AllyKind, AnticKind, ArrivalKind } from "../../shared/nights.ts"
import { PLUNGE_X, STOVE_X, WIDTH, WOODPILE_X } from "../sim/layout.ts"
import type { NightState, SimEvent, Speaker } from "../sim/types.ts"
import { midiToHz, type Synth } from "./synth.ts"

export type SfxName =
  | "achtung"
  | "airship"
  | "bellow"
  | "bigSplash"
  | "chime"
  | "click"
  | "closing"
  | "creak"
  | "drip"
  | "faint"
  | "fanfare"
  | "grunt"
  | "happy"
  | "honk"
  | "ice"
  | "ignite"
  | "log"
  | "logs"
  | "megaSteam"
  | "needle"
  | "outboard"
  | "plink"
  | "pop"
  | "sad"
  | "schhh"
  | "scratch"
  | "shove"
  | "sizzle"
  | "sleigh"
  | "slurp"
  | "snap"
  | "sonar"
  | "sparkle"
  | "splash"
  | "star"
  | "steam"
  | "steamedOut"
  | "tell"
  | "thud"
  | "toggle"
  | "whistle"
  | "whoosh"
  | "womp"

export type Cue = {
  amount?: number
  name: SfxName | "babble"
  pan?: number
  voice?: Speaker
}

type Play = (synth: Synth, at: number, amount: number, pan: number) => void

const ALLIES: Record<AllyKind, SfxName> = {
  birgitta: "shove",
  moose: "bellow",
  pertti: "megaSteam",
  playlist: "scratch",
  swan: "honk",
}

const ARRIVALS: Record<ArrivalKind, SfxName> = {
  dinghy: "outboard",
  parachute: "whoosh",
  uboat: "sonar",
  zeppelin: "airship",
}

const ANTICS: Record<AnticKind, SfxName> = {
  achtung: "achtung",
  beerRaid: "slurp",
  bratwurst: "sizzle",
  cannonball: "bigSplash",
  doorFlap: "creak",
  gramophone: "needle",
  ordnung: "whistle",
  pushups: "grunt",
  towelSnap: "snap",
}

const BABBLE: Record<
  Speaker,
  { filter: number; hz: number; wave: OscillatorType }
> = {
  guest: { filter: 2400, hz: 520, wave: "triangle" },
  host: { filter: 2000, hz: 380, wave: "triangle" },
  nazi: { filter: 1100, hz: 190, wave: "square" },
  visitor: { filter: 900, hz: 260, wave: "sawtooth" },
}

export const panFor = (x: number) =>
  Math.max(-0.6, Math.min(0.6, (x / WIDTH) * 1.2 - 0.6))

const splash = (synth: Synth, at: number, size: number, pan: number) => {
  synth.noise({
    at,
    attack: 0.01,
    decay: 0.4 * size,
    duration: 0.45 * size,
    filter: { freq: 1600, q: 0.6, to: 380, type: "bandpass" },
    gain: 0.32 * size,
    pan,
    release: 0.2,
    sustain: 0.1,
  })
  synth.tone({
    at,
    decay: 0.1,
    duration: 0.12,
    from: 420 / size,
    gain: 0.12,
    pan,
    sustain: 0.2,
    to: 140 / size,
  })
}

const steam = (synth: Synth, at: number, amount: number, pan: number) => {
  synth.noise({
    at,
    attack: 0.03,
    decay: 0.35 + amount * 0.8,
    duration: 0.4 + amount * 0.9,
    filter: { freq: 4200, q: 0.5, to: 1600, type: "bandpass" },
    gain: 0.14 + amount * 0.22,
    pan,
    release: 0.3,
    sustain: 0.15,
  })
  synth.noise({
    at,
    attack: 0.005,
    decay: 0.15,
    duration: 0.2,
    filter: { freq: 6500, type: "highpass" },
    gain: 0.1 + amount * 0.08,
    pan,
    sustain: 0.1,
  })
}

const bell = (
  synth: Synth,
  at: number,
  midi: number,
  gain: number,
  pan = 0,
) => {
  const hz = midiToHz(midi)
  synth.tone({
    at,
    decay: 0.9,
    duration: 0.9,
    from: hz,
    gain,
    pan,
    sustain: 0.05,
  })
  synth.tone({
    at,
    decay: 0.2,
    duration: 0.25,
    from: hz * 2.76,
    gain: gain * 0.3,
    pan,
    sustain: 0.05,
  })
}

const knock = (synth: Synth, at: number, hz: number, gain: number, pan = 0) => {
  synth.tone({
    at,
    attack: 0.002,
    decay: 0.1,
    duration: 0.12,
    from: hz,
    gain,
    pan,
    sustain: 0.05,
    to: hz * 0.55,
    wave: "triangle",
  })
  synth.noise({
    at,
    attack: 0.001,
    decay: 0.05,
    duration: 0.06,
    filter: { freq: 900, type: "lowpass" },
    gain: gain * 0.6,
    pan,
    sustain: 0.05,
  })
}

const pops = (
  synth: Synth,
  at: number,
  count: number,
  span: number,
  pan: number,
) => {
  for (let index = 0; index < count; index++)
    synth.noise({
      at: at + Math.random() * span,
      attack: 0.001,
      decay: 0.01,
      duration: 0.012,
      filter: { freq: 1800 + Math.random() * 2500, type: "highpass" },
      gain: 0.04 + Math.random() * 0.08,
      pan,
      release: 0.01,
      sustain: 0.1,
    })
}

export const SFX: Record<SfxName, Play> = {
  achtung: (synth, at, _amount, pan) => {
    for (const midi of [58, 61, 65])
      synth.tone({
        at,
        attack: 0.03,
        decay: 0.3,
        duration: 0.5,
        filter: { freq: 1700, type: "lowpass" },
        from: midiToHz(midi),
        gain: 0.15,
        pan,
        sustain: 0.6,
        vibrato: { depth: 25, rate: 7 },
        wave: "sawtooth",
      })
  },
  airship: (synth, at) => {
    for (const hz of [55, 82.5])
      synth.tone({
        at,
        attack: 0.5,
        duration: 2.4,
        filter: { freq: 320, type: "lowpass" },
        from: hz,
        gain: 0.16,
        release: 0.8,
        vibrato: { depth: 8, rate: 0.7 },
        wave: "sawtooth",
      })
  },
  bellow: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      attack: 0.12,
      duration: 1.1,
      filter: { freq: 520, q: 2, type: "lowpass" },
      from: 96,
      gain: 0.196,
      pan,
      release: 0.3,
      to: 70,
      vibrato: { depth: 30, rate: 6 },
      wave: "sawtooth",
    })
  },
  bigSplash: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      decay: 0.25,
      duration: 0.3,
      from: 90,
      gain: 0.25,
      pan,
      sustain: 0.05,
      to: 38,
    })
    splash(synth, at + 0.02, 1.6, pan)
  },
  chime: (synth, at, _amount, pan) => {
    bell(synth, at, 88, 0.12, pan)
    bell(synth, at + 0.09, 95, 0.1, pan)
  },
  click: (synth, at) => {
    synth.tone({
      at,
      attack: 0.002,
      decay: 0.04,
      duration: 0.05,
      from: 700,
      gain: 0.126,
      sustain: 0.05,
      to: 420,
      wave: "triangle",
    })
  },
  closing: (synth, at) => {
    for (const offset of [0, 0.9]) {
      synth.tone({
        at: at + offset,
        decay: 2.2,
        duration: 2.2,
        from: 523,
        gain: 0.11,
        release: 0.6,
        sustain: 0.05,
      })
      synth.tone({
        at: at + offset,
        decay: 1.4,
        duration: 1.4,
        from: 523 * 2.4,
        gain: 0.035,
        release: 0.4,
        sustain: 0.05,
      })
    }
  },
  creak: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      attack: 0.05,
      duration: 0.45,
      filter: { freq: 900, q: 3, type: "bandpass" },
      from: 170,
      gain: 0.192,
      pan,
      release: 0.1,
      to: 250,
      vibrato: { depth: 80, rate: 19 },
      wave: "sawtooth",
    })
    synth.noise({
      at: at + 0.1,
      attack: 0.1,
      duration: 0.5,
      filter: { freq: 1400, to: 350, type: "lowpass" },
      gain: 0.256,
      pan,
      release: 0.3,
    })
  },
  drip: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      attack: 0.002,
      decay: 0.08,
      duration: 0.09,
      from: 1100,
      gain: 0.112,
      pan,
      sustain: 0.05,
      to: 1700,
    })
  },
  faint: (synth, at) => {
    synth.tone({
      at,
      attack: 0.02,
      duration: 1.2,
      from: 720,
      gain: 0.1,
      release: 0.3,
      to: 180,
      vibrato: { depth: 160, rate: 7 },
      wave: "triangle",
    })
  },
  fanfare: (synth, at) => {
    ;[60, 64, 67, 72].forEach((midi, index) =>
      synth.tone({
        at: at + index * 0.13,
        attack: 0.03,
        decay: 0.2,
        duration: index === 3 ? 0.7 : 0.14,
        filter: { freq: 800, q: 1, to: 2800, type: "lowpass" },
        from: midiToHz(midi),
        gain: 0.126,
        release: 0.2,
        sustain: 0.7,
        vibrato: index === 3 ? { depth: 12, rate: 5.5 } : undefined,
        wave: "sawtooth",
      }),
    )
  },
  grunt: (synth, at, _amount, pan) => {
    for (const [offset, hz] of [
      [0, 135],
      [0.38, 120],
    ] as const)
      synth.tone({
        at: at + offset,
        attack: 0.02,
        decay: 0.15,
        duration: 0.18,
        filter: { freq: 650, q: 2, type: "lowpass" },
        from: hz,
        gain: 0.16,
        pan,
        sustain: 0.4,
        to: hz * 0.8,
        wave: "sawtooth",
      })
  },
  happy: (synth, at, _amount, pan) => {
    bell(synth, at, 84, 0.1, pan)
    bell(synth, at + 0.1, 88, 0.1, pan)
  },
  honk: (synth, at, _amount, pan) => {
    for (const offset of [0, 0.24])
      synth.tone({
        at: at + offset,
        attack: 0.01,
        duration: 0.16,
        filter: { freq: 1100, q: 2.5, type: "bandpass" },
        from: 540,
        gain: 0.308,
        pan,
        release: 0.05,
        to: 470,
        wave: "square",
      })
  },
  ice: (synth, at, _amount, pan) => {
    synth.noise({
      at,
      attack: 0.001,
      decay: 0.04,
      duration: 0.05,
      filter: { freq: 2600, type: "highpass" },
      gain: 0.22,
      pan,
      sustain: 0.05,
    })
    synth.tone({
      at,
      decay: 0.07,
      duration: 0.08,
      from: 1900,
      gain: 0.08,
      pan,
      sustain: 0.05,
      to: 600,
    })
    bell(synth, at + 0.05, 98, 0.03, pan)
  },
  ignite: (synth, at, _amount, pan) => {
    synth.noise({
      at,
      attack: 0.12,
      duration: 0.6,
      filter: { freq: 200, to: 1800, type: "lowpass" },
      gain: 0.28,
      pan,
      release: 0.5,
    })
    synth.tone({
      at,
      attack: 0.05,
      decay: 0.4,
      duration: 0.5,
      from: 70,
      gain: 0.2,
      pan,
      sustain: 0.1,
      to: 45,
    })
    pops(synth, at + 0.2, 14, 1.4, pan)
  },
  log: (synth, at, _amount, pan) => {
    knock(synth, at, 170, 0.32, pan)
    pops(synth, at + 0.1, 6, 0.6, pan)
  },
  logs: (synth, at, _amount, pan) => {
    for (let index = 0; index < 3; index++)
      knock(synth, at + index * 0.13, 190 + index * 25, 0.26, pan)
  },
  megaSteam: (synth, at, _amount, pan) => {
    steam(synth, at, 1.4, pan)
    steam(synth, at + 0.25, 1, pan)
  },
  needle: (synth, at, _amount, pan) => {
    pops(synth, at, 16, 0.5, pan)
    synth.tone({
      at: at + 0.05,
      attack: 0.05,
      duration: 0.35,
      filter: { freq: 1200, q: 1.5, type: "bandpass" },
      from: 260,
      gain: 0.1,
      pan,
      release: 0.1,
      to: 300,
      wave: "sawtooth",
    })
  },
  outboard: (synth, at, _amount, pan) => {
    for (let index = 0; index < 22; index++) {
      const fade = Math.min(1, index / 4, (22 - index) / 6)
      synth.noise({
        at: at + index * 0.075,
        attack: 0.004,
        decay: 0.03,
        duration: 0.035,
        filter: { freq: 340, q: 1.5, type: "lowpass" },
        gain: 0.66 * fade,
        pan,
        release: 0.02,
        sustain: 0.2,
      })
    }
  },
  plink: (synth, at, _amount, pan) => bell(synth, at, 91, 0.12, pan),
  pop: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      attack: 0.002,
      decay: 0.05,
      duration: 0.06,
      from: 520,
      gain: 0.12,
      pan,
      sustain: 0.05,
      to: 1100,
    })
  },
  sad: (synth, at) => {
    ;[67, 66, 65, 64].forEach((midi, index) =>
      synth.tone({
        at: at + index * 0.42,
        attack: 0.04,
        duration: index === 3 ? 1.1 : 0.36,
        filter: { freq: 1100, type: "lowpass" },
        from: midiToHz(midi - 12),
        gain: 0.12,
        release: 0.15,
        vibrato: index === 3 ? { depth: 40, rate: 5 } : undefined,
        wave: "sawtooth",
      }),
    )
  },
  schhh: (synth, at, _amount, pan) => {
    synth.noise({
      at,
      attack: 0.03,
      decay: 0.3,
      duration: 0.36,
      filter: { freq: 3800, q: 1.4, type: "bandpass" },
      gain: 0.375,
      pan,
      release: 0.1,
      sustain: 0.4,
    })
    bell(synth, at + 0.3, 84, 0.05, pan)
    bell(synth, at + 0.38, 91, 0.04, pan)
  },
  scratch: (synth, at) => {
    for (const [offset, from, to] of [
      [0, 900, 3200],
      [0.13, 2800, 700],
    ] as const)
      synth.noise({
        at: at + offset,
        attack: 0.005,
        duration: 0.11,
        filter: { freq: from, q: 4, to, type: "bandpass" },
        gain: 0.42,
        release: 0.03,
      })
  },
  shove: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      attack: 0.01,
      decay: 0.08,
      duration: 0.1,
      from: 480,
      gain: 0.14,
      pan,
      sustain: 0.3,
      to: 700,
      wave: "triangle",
    })
    synth.noise({
      at: at + 0.05,
      attack: 0.04,
      duration: 0.3,
      filter: { freq: 500, q: 0.8, to: 1800, type: "bandpass" },
      gain: 0.21,
      pan,
      release: 0.15,
    })
  },
  sizzle: (synth, at, _amount, pan) => {
    synth.noise({
      at,
      attack: 0.05,
      decay: 1,
      duration: 1.1,
      filter: { freq: 4500, type: "highpass" },
      gain: 0.12,
      pan,
      release: 0.3,
      sustain: 0.3,
    })
    pops(synth, at, 12, 1.1, pan)
  },
  sleigh: (synth, at, _amount, pan) => {
    for (let index = 0; index < 12; index++) {
      const t = at + index * 0.14 + (index % 2) * 0.03
      synth.noise({
        at: t,
        attack: 0.002,
        decay: 0.05,
        duration: 0.06,
        filter: { freq: 6500, type: "highpass" },
        gain: 0.07,
        pan,
        sustain: 0.05,
      })
      for (const hz of [5200, 6950])
        synth.tone({
          at: t,
          decay: 0.12,
          duration: 0.14,
          from: hz + Math.random() * 200,
          gain: 0.018,
          pan,
          sustain: 0.05,
        })
    }
  },
  slurp: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      attack: 0.03,
      duration: 0.45,
      filter: { freq: 1300, q: 1.5, type: "bandpass" },
      from: 300,
      gain: 0.196,
      pan,
      release: 0.08,
      to: 900,
      vibrato: { depth: 300, rate: 14 },
      wave: "triangle",
    })
    synth.tone({
      at: at + 0.6,
      attack: 0.02,
      decay: 0.2,
      duration: 0.25,
      filter: { freq: 500, type: "lowpass" },
      from: 95,
      gain: 0.252,
      pan,
      sustain: 0.3,
      to: 72,
      wave: "sawtooth",
    })
  },
  snap: (synth, at, _amount, pan) => {
    synth.noise({
      at,
      attack: 0.001,
      decay: 0.025,
      duration: 0.03,
      filter: { freq: 2600, type: "highpass" },
      gain: 0.35,
      pan,
      sustain: 0.05,
    })
    synth.tone({
      at,
      decay: 0.04,
      duration: 0.05,
      from: 1500,
      gain: 0.15,
      pan,
      sustain: 0.05,
      to: 300,
    })
    synth.noise({
      at: at + 0.02,
      attack: 0.002,
      decay: 0.06,
      duration: 0.07,
      filter: { freq: 1100, q: 1, type: "bandpass" },
      gain: 0.32,
      pan,
      sustain: 0.05,
    })
  },
  sonar: (synth, at, _amount, pan) => {
    for (const [offset, gain] of [
      [0, 0.1],
      [0.55, 0.035],
    ] as const)
      synth.tone({
        at: at + offset,
        attack: 0.004,
        decay: 1.3,
        duration: 1.3,
        from: 1150,
        gain,
        pan,
        release: 0.4,
        sustain: 0.05,
      })
    synth.noise({
      at: at + 0.6,
      attack: 0.3,
      duration: 1.2,
      filter: { freq: 650, to: 180, type: "lowpass" },
      gain: 0.324,
      pan,
      release: 0.5,
    })
  },
  sparkle: (synth, at, _amount, pan) =>
    [84, 88, 91, 96].forEach((midi, index) =>
      bell(synth, at + index * 0.07, midi, 0.08, pan),
    ),
  splash: (synth, at, _amount, pan) => splash(synth, at, 1, pan),
  star: (synth, at, amount) => {
    bell(synth, at, [84, 88, 91][Math.round(amount)] ?? 84, 0.16)
    bell(synth, at + 0.05, ([84, 88, 91][Math.round(amount)] ?? 84) + 12, 0.05)
  },
  steam: (synth, at, amount, pan) => steam(synth, at, amount, pan),
  steamedOut: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      attack: 0.03,
      duration: 0.9,
      from: 1500,
      gain: 0.09,
      pan,
      release: 0.1,
      to: 340,
      vibrato: { depth: 30, rate: 7 },
    })
  },
  tell: (synth, at, _amount, pan) => {
    for (const [offset, hz] of [
      [0, 620],
      [0.12, 930],
    ] as const)
      synth.tone({
        at: at + offset,
        attack: 0.005,
        decay: 0.08,
        duration: 0.09,
        filter: { freq: 1800, q: 1, type: "bandpass" },
        from: hz,
        gain: 0.28,
        pan,
        sustain: 0.5,
        wave: "square",
      })
  },
  thud: (synth, at, _amount, pan) => knock(synth, at, 95, 0.3, pan),
  toggle: (synth, at, amount) => {
    const [first, second] = amount > 0 ? [660, 990] : [990, 660]
    for (const [offset, hz] of [
      [0, first],
      [0.06, second],
    ] as const)
      synth.tone({
        at: at + offset,
        attack: 0.002,
        decay: 0.05,
        duration: 0.06,
        from: hz,
        gain: 0.14,
        sustain: 0.1,
        wave: "triangle",
      })
  },
  whistle: (synth, at, _amount, pan) => {
    for (const [offset, length] of [
      [0, 0.12],
      [0.2, 0.45],
    ] as const)
      synth.tone({
        at: at + offset,
        attack: 0.01,
        duration: length,
        from: 2600,
        gain: 0.07,
        pan,
        release: 0.04,
        vibrato: { depth: 90, rate: 30 },
      })
  },
  whoosh: (synth, at, _amount, pan) => {
    synth.noise({
      at,
      attack: 0.3,
      duration: 0.8,
      filter: { freq: 500, q: 0.8, to: 2200, type: "bandpass" },
      gain: 0.18,
      pan,
      release: 0.3,
    })
  },
  womp: (synth, at, _amount, pan) => {
    synth.tone({
      at,
      attack: 0.03,
      duration: 0.45,
      filter: { freq: 900, type: "lowpass" },
      from: 220,
      gain: 0.12,
      pan,
      release: 0.1,
      to: 110,
      vibrato: { depth: 30, rate: 6 },
      wave: "sawtooth",
    })
  },
}

export const babble = (
  synth: Synth,
  at: number,
  voice: Speaker,
  pan: number,
) => {
  const { filter, hz, wave } = BABBLE[voice]
  const syllables = 3 + Math.floor(Math.random() * 3)
  for (let index = 0; index < syllables; index++) {
    const pitch = hz * (0.85 + Math.random() * 0.35)
    synth.tone({
      at: at + index * 0.075,
      attack: 0.008,
      decay: 0.05,
      duration: 0.055,
      filter: { freq: filter, type: "lowpass" },
      from: pitch,
      gain: 0.055,
      pan,
      release: 0.02,
      sustain: 0.5,
      to: pitch * (Math.random() < 0.5 ? 0.92 : 1.08),
      wave,
    })
  }
}

const speakerX = (s: NightState, actor: Speaker, id: number) => {
  if (actor === "host") return s.host.x
  if (actor === "visitor") return s.tradition.tomte?.x ?? WIDTH / 2
  const list = actor === "guest" ? s.guests : s.nazis
  return list.find((entry) => entry.id === id)?.x ?? WIDTH / 2
}

export const cuesFor = (event: SimEvent, s: NightState): Cue[] => {
  switch (event.type) {
    case "ally":
      return [{ name: ALLIES[event.ally] }]
    case "arrival":
      return [{ name: ARRIVALS[event.via] }]
    case "basketFilled":
      return [{ name: "logs", pan: panFor(STOVE_X) }]
    case "chop":
      return [{ name: "ice", pan: panFor(PLUNGE_X) }]
    case "faint":
      return [{ name: "faint" }]
    case "guestArrived":
      return []
    case "guestLeft":
      if (event.mood === "happy") return [{ name: "happy" }]
      if (event.mood === "unhappy") return [{ name: "womp" }]
      return []
    case "landed":
      return [{ name: ANTICS[event.antic], pan: panFor(event.x) }]
    case "log":
      return [{ name: "log", pan: panFor(STOVE_X) }]
    case "objectRemoved":
      return [{ name: "pop", pan: panFor(s.host.x) }]
    case "rainFill":
      return [{ name: "drip", pan: panFor(STOVE_X + 16) }]
    case "requestMet":
      return [{ name: "chime" }]
    case "score":
      return []
    case "speech":
      return [
        {
          name: "babble",
          pan: panFor(speakerX(s, event.actor, event.id)),
          voice: event.actor,
        },
      ]
    case "splash":
      return [{ name: "splash", pan: panFor(event.x) }]
    case "steam":
      return [{ amount: event.amount, name: "steam", pan: panFor(STOVE_X) }]
    case "steamedOut":
      return [{ name: "steamedOut", pan: panFor(event.x) }]
    case "stopped":
      return [{ name: "schhh", pan: panFor(event.x) }]
    case "tradition":
      switch (event.phase) {
        case "arrive":
          return event.kind === "christmas"
            ? [{ name: "sleigh", pan: panFor(WIDTH) }]
            : []
        case "coal":
          return [{ name: "thud" }]
        case "gift":
          return [{ name: "sparkle", pan: panFor(WOODPILE_X) }]
        case "light":
          return [{ name: "ignite", pan: 0.2 }]
        case "smallGift":
          return [{ name: "plink", pan: panFor(WOODPILE_X) }]
        default:
          return []
      }
    case "windup":
      return [
        {
          name: "tell",
          pan: panFor(
            s.nazis.find((nazi) => nazi.id === event.naziId)?.x ?? WIDTH / 2,
          ),
        },
      ]
  }
}
