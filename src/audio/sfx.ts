import { midiToHz, type Synth } from "./synth.ts"

export type SfxName =
  | "paper"
  | "voice"
  | "clog"
  | "step"
  | "achtung"
  | "airship"
  | "bellow"
  | "bigSplash"
  | "chime"
  | "click"
  | "cry"
  | "closing"
  | "creak"
  | "drip"
  | "faint"
  | "fanfare"
  | "grunt"
  | "happy"
  | "hiss"
  | "ice"
  | "ignite"
  | "log"
  | "logs"
  | "megaSteam"
  | "needle"
  | "outboard"
  | "plink"
  | "quack"
  | "pop"
  | "rap"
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
  | "spotted"
  | "star"
  | "steam"
  | "steamedOut"
  | "tell"
  | "thud"
  | "toggle"
  | "whistle"
  | "whoosh"
  | "womp"

type Play = (synth: Synth, at: number, amount: number, pan: number) => void

/**
 * The sounds of the game itself: a line of text, a clue, a page. Every other
 * sound is made by something in the night, and is heard in the place it is in.
 */
export const OF_THE_GAME: ReadonlySet<SfxName> = new Set([
  "chime",
  "faint",
  "fanfare",
  "happy",
  "paper",
  "plink",
  "pop",
  "sad",
  "sparkle",
  "spotted",
  "star",
  "tell",
  "voice",
  "womp",
])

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
    voice: "bells",
  })
  synth.tone({
    at,
    decay: 0.2,
    duration: 0.25,
    from: hz * 2.76,
    gain: gain * 0.3,
    overtone: true,
    pan,
    sustain: 0.05,
    voice: "bells",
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
  /** A sheet of paper, picked up or put down. */
  paper: (synth, at, amount) => {
    synth.noise({
      at,
      attack: 0.03,
      decay: 0.09,
      duration: 0.12,
      filter: {
        freq: amount > 0.5 ? 1800 : 3200,
        q: 0.8,
        to: amount > 0.5 ? 3600 : 1500,
        type: "bandpass",
      },
      gain: 0.09,
      release: 0.05,
      sustain: 0.2,
    })
  },
  /** One syllable of someone talking. The amount is how high they speak. */
  voice: (synth, at, amount) => {
    const hz = 260 * amount * (0.96 + Math.random() * 0.08)
    synth.tone({
      at,
      attack: 0.004,
      decay: 0.04,
      duration: 0.05,
      filter: { freq: 1800, type: "lowpass" },
      from: hz,
      gain: 0.035,
      release: 0.02,
      sustain: 0.3,
      to: hz * 0.94,
      wave: "square",
    })
  },
  /** A name, called out over the ice. Only the far side of the bay answers. */
  cry: (synth, at, amount, pan) => {
    for (const [echo, gain] of [0.13, 0.045, 0.018].entries())
      for (const [index, { duration, from, to }] of [
        { duration: 0.2, from: 250, to: 330 },
        { duration: 0.42, from: 320, to: 215 },
      ].entries())
        synth.tone({
          at: at + echo * 0.62 + index * 0.27,
          attack: 0.03,
          decay: 0.25,
          duration,
          filter: { freq: 1100 - echo * 300, q: 2, type: "lowpass" },
          from,
          gain: gain * amount,
          pan: pan * (1 - echo),
          release: 0.25,
          sustain: 0.6,
          to,
          vibrato: { depth: 12, rate: 6 },
          wave: "sawtooth",
        })
  },
  /** A wooden sole on a wooden floor. */
  clog: (synth, at, amount, pan) =>
    knock(synth, at, 300 + Math.random() * 60, 0.12 * amount, pan),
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
  /**
   * The swan, cross. It is all breath with a rattle in the throat, and has no
   * note in it, so that it is not taken for a notice. It is lower and longer
   * than the water in `schhh`, since both are heard in the dark.
   */
  hiss: (synth, at, _amount, pan) => {
    synth.noise({
      at,
      attack: 0.02,
      decay: 0.1,
      duration: 0.14,
      filter: { freq: 750, q: 1.2, to: 1500, type: "bandpass" },
      gain: 0.5,
      pan,
      release: 0.06,
      sustain: 0.3,
    })
    synth.noise({
      at: at + 0.08,
      attack: 0.14,
      decay: 0.8,
      duration: 0.95,
      filter: { freq: 2500, q: 1.1, to: 1500, type: "bandpass" },
      gain: 0.34,
      pan,
      release: 0.25,
      sustain: 0.35,
    })
    for (let index = 0; index < 20; index++)
      synth.noise({
        at: at + 0.1 + index * 0.042 + Math.random() * 0.008,
        attack: 0.004,
        decay: 0.018,
        duration: 0.022,
        filter: { freq: 1300, q: 1.4, type: "bandpass" },
        gain: 0.34 * (1 - index / 26),
        pan,
        release: 0.012,
        sustain: 0.2,
      })
  },
  /**
   * The swan, poked. The amount is how many times it quacks. A quack is hoarse
   * and nasal, and falls, where the notices are clean notes that ring or rise.
   */
  quack: (synth, at, amount, pan) => {
    for (let index = 0; index < amount; index++) {
      const start = at + index * 0.27 + Math.random() * 0.02
      const hz = 235 * (0.94 + Math.random() * 0.12)
      // The two are what the beak lets through: the "a", and the nose.
      for (const [freq, to, q, gain] of [
        [1250, 850, 3, 0.42],
        [2700, 2100, 4, 0.3],
      ] as const)
        synth.tone({
          at: start,
          attack: 0.012,
          decay: 0.16,
          duration: 0.17,
          filter: { freq, q, to, type: "bandpass" },
          from: hz,
          gain,
          pan,
          release: 0.05,
          sustain: 0.45,
          to: hz * 0.68,
          vibrato: { depth: 170, rate: 58 },
          wave: "sawtooth",
        })
      synth.noise({
        at: start,
        attack: 0.006,
        decay: 0.12,
        duration: 0.17,
        filter: { freq: 1500, q: 1, to: 1000, type: "bandpass" },
        gain: 0.2,
        pan,
        release: 0.05,
        sustain: 0.4,
      })
    }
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
  pop: (synth, at, amount, pan) => {
    synth.tone({
      at,
      attack: 0.002,
      decay: 0.05,
      duration: 0.06,
      from: 520,
      gain: 0.12 * Math.min(1, 0.4 + amount),
      pan,
      sustain: 0.05,
      to: 1100,
    })
  },
  // Knuckles on the bench, long or short. A long one is a heavy knock that
  // the wood rings after, and a short one a light rap.
  rap: (synth, at, amount, pan) => {
    const ring = amount * 0.6 - 0.15
    knock(synth, at, 240 - amount * 120, 0.18 + amount * 0.14, pan)
    if (ring > 0.15)
      synth.tone({
        at,
        attack: 0.004,
        decay: ring * 0.9,
        duration: ring,
        from: 240,
        gain: 0.14,
        pan,
        sustain: 0.05,
        to: 200,
        wave: "triangle",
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
  // A long throw and a short one are told apart by ear, so the more water
  // there is, the longer it hisses. A short one is over before the next.
  schhh: (synth, at, amount, pan) => {
    const hiss = Math.max(0.14, amount * 0.6 - 0.1)
    synth.noise({
      at,
      attack: 0.02,
      decay: hiss * 0.85,
      duration: hiss,
      filter: {
        freq: 3800,
        q: 1.4,
        to: 3800 - amount * 1200,
        type: "bandpass",
      },
      gain: 0.27 + amount * 0.105,
      pan,
      release: 0.04 + amount * 0.06,
      sustain: 0.4,
    })
    bell(synth, at + hiss - 0.06, 84, 0.05 * amount, pan)
    if (amount > 0.5) bell(synth, at + hiss + 0.02, 91, 0.04 * amount, pan)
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
  /** Someone has seen you: a snap, and a bright chord that jumps up into place. */
  spotted: (synth, at, amount, pan) => {
    synth.noise({
      at,
      attack: 0.001,
      decay: 0.05,
      duration: 0.07,
      filter: { freq: 3200, q: 0.8, type: "bandpass" },
      gain: 0.5 * amount,
      pan,
      sustain: 0.05,
    })
    // Close together, and none of them at home with the others.
    for (const [midi, gain] of [
      [69, 0.1],
      [75, 0.11],
      [80, 0.1],
      [81, 0.08],
    ] as const) {
      const hz = midiToHz(midi)
      synth.tone({
        at,
        attack: 0.002,
        duration: 0.06,
        filter: { freq: 5200, type: "lowpass" },
        from: hz * 0.6,
        gain: gain * amount,
        pan,
        release: 0.02,
        to: hz,
        wave: "sawtooth",
      })
      for (const detune of [-9, 9])
        synth.tone({
          at: at + 0.06,
          attack: 0.004,
          decay: 0.6,
          detune,
          duration: 0.65,
          filter: { freq: 5200, to: 1100, type: "lowpass" },
          from: hz,
          gain: gain * 0.7 * amount,
          pan,
          release: 0.35,
          sustain: 0.12,
          vibrato: { depth: 14, rate: 11 },
          wave: "sawtooth",
        })
    }
  },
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
  /** A bare foot on a wooden floor. */
  step: (synth, at, amount, pan) => {
    synth.noise({
      at,
      attack: 0.002,
      decay: 0.04,
      duration: 0.05,
      // High enough for a phone, which plays nothing of what is low.
      filter: { freq: 900 + Math.random() * 300, type: "lowpass" },
      gain: 0.16 * amount,
      pan,
      sustain: 0.05,
    })
    synth.tone({
      at,
      attack: 0.002,
      decay: 0.05,
      duration: 0.06,
      from: 210 + Math.random() * 30,
      gain: 0.07 * amount,
      pan,
      sustain: 0.05,
      to: 140,
      wave: "sine",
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
