import { midiToHz, type Synth } from "./synth.ts"

export type Voice =
  | "accordion"
  | "bass"
  | "bells"
  | "brass"
  | "choir"
  | "crackle"
  | "hat"
  | "keys"
  | "kick"
  | "pluck"
  | "snare"
  | "tuba"

export const playVoice = (
  synth: Synth,
  voice: Voice,
  midi: number,
  at: number,
  length: number,
  velocity: number,
) => {
  const hz = midiToHz(midi)
  const v = velocity
  switch (voice) {
    case "accordion":
      for (const detune of [-7, 7])
        synth.tone({
          at,
          attack: 0.025,
          detune,
          duration: length,
          filter: { freq: 2400, type: "lowpass" },
          from: hz,
          gain: 0.072 * v,
          release: 0.07,
          sustain: 0.85,
          decay: 0.1,
          wave: "sawtooth",
        })
      return
    case "bass":
      synth.tone({
        at,
        attack: 0.01,
        decay: 0.5,
        duration: length,
        filter: { freq: 520, type: "lowpass" },
        from: hz,
        gain: 0.34 * v,
        release: 0.12,
        sustain: 0.45,
        wave: "triangle",
      })
      return
    case "bells":
      synth.tone({
        at,
        attack: 0.002,
        decay: 1.6,
        duration: Math.max(length, 1.2),
        from: hz,
        gain: 0.11 * v,
        release: 0.8,
        sustain: 0.05,
      })
      synth.tone({
        at,
        attack: 0.002,
        decay: 0.25,
        duration: 0.3,
        from: hz * 2.76,
        gain: 0.035 * v,
        release: 0.2,
        sustain: 0.05,
      })
      return
    case "brass":
      synth.tone({
        at,
        attack: 0.04,
        decay: 0.2,
        duration: length,
        filter: { freq: 700, q: 1.2, to: 2600, type: "lowpass" },
        from: hz,
        gain: 0.085 * v,
        release: 0.08,
        sustain: 0.7,
        vibrato: { depth: 10, rate: 5.5 },
        wave: "sawtooth",
      })
      return
    case "choir":
      for (const detune of [-9, 0, 9])
        synth.tone({
          at,
          attack: 0.35,
          duration: length,
          filter: { freq: 2600, type: "lowpass" },
          from: hz,
          gain: 0.04 * v,
          release: 0.6,
          detune,
          vibrato: { depth: 14, rate: 4.6 + detune * 0.03 },
          wave: "sawtooth",
        })
      return
    case "crackle":
      synth.noise({
        at,
        attack: 0.001,
        decay: 0.01,
        duration: 0.012,
        filter: { freq: 2500 + v * 3000, type: "highpass" },
        gain: 0.05 * v,
        release: 0.01,
        sustain: 0.1,
      })
      return
    case "hat":
      synth.noise({
        at,
        attack: 0.002,
        decay: 0.04,
        duration: 0.04,
        filter: { freq: 7000, type: "highpass" },
        gain: 0.07 * v,
        release: 0.03,
        sustain: 0.05,
      })
      return
    case "keys":
      synth.tone({
        at,
        attack: 0.008,
        decay: 1.4,
        duration: length,
        from: hz,
        gain: 0.075 * v,
        release: 0.5,
        sustain: 0.3,
      })
      synth.tone({
        at,
        attack: 0.004,
        decay: 0.3,
        duration: length,
        filter: { freq: 1800, type: "lowpass" },
        from: hz,
        detune: 5,
        gain: 0.03 * v,
        release: 0.4,
        sustain: 0.25,
        wave: "triangle",
      })
      synth.tone({
        at,
        attack: 0.002,
        decay: 0.18,
        duration: 0.2,
        from: hz * 4,
        gain: 0.012 * v,
        release: 0.1,
        sustain: 0.05,
      })
      return
    case "kick":
      synth.tone({
        at,
        attack: 0.002,
        decay: 0.2,
        duration: 0.2,
        from: 120,
        gain: 0.35 * v,
        release: 0.05,
        sustain: 0.01,
        to: 42,
      })
      return
    case "pluck":
      synth.tone({
        at,
        attack: 0.003,
        decay: 0.6,
        duration: Math.max(length, 0.5),
        from: hz,
        gain: 0.12 * v,
        release: 0.25,
        sustain: 0.02,
        wave: "triangle",
      })
      synth.tone({
        at,
        attack: 0.002,
        decay: 0.06,
        duration: 0.08,
        from: hz * 4,
        gain: 0.03 * v,
        release: 0.04,
        sustain: 0.05,
      })
      return
    case "snare":
      synth.noise({
        at,
        attack: 0.002,
        decay: 0.12,
        duration: 0.14,
        filter: { freq: 1900, q: 0.8, type: "bandpass" },
        gain: 0.2 * v,
        release: 0.06,
        sustain: 0.05,
      })
      synth.tone({
        at,
        attack: 0.002,
        decay: 0.05,
        duration: 0.06,
        from: 240,
        gain: 0.08 * v,
        release: 0.03,
        sustain: 0.1,
        to: 180,
        wave: "triangle",
      })
      return
    case "tuba":
      synth.tone({
        at,
        attack: 0.025,
        decay: 0.25,
        duration: length,
        filter: { freq: 460, type: "lowpass" },
        from: hz,
        gain: 0.29 * v,
        release: 0.08,
        sustain: 0.55,
        wave: "sawtooth",
      })
      return
  }
}
