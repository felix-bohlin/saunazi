import { spawnSync } from "node:child_process"
import { mkdirSync, rmSync } from "node:fs"
import { join } from "node:path"

/**
 * Makes the recordings that the band plays from, out of two libraries that
 * their makers have given to everyone (CC0): VSCO 2 Community Edition and the
 * Versilian Community Sample Library, by Versilian Studios, with an upright
 * piano sampled by Simon Dalzell of Ivy Audio.
 *
 * It wants ffmpeg, and the two libraries next to each other in a folder:
 *
 *   git clone https://github.com/sgossner/VSCO-2-CE ../samples/vsco-2-ce
 *   git clone https://github.com/sgossner/VCSL ../samples/vcsl
 *   SAMPLES=../samples node --experimental-strip-types scripts/band.ts
 *
 * Each row is what a file in `src/audio/band` is called (who plays, and which
 * note), the recording it is cut from, where in it the note begins, how many
 * seconds are kept, and how many cents too high the recording is, which is
 * taken out so that all of them are in tune with each other.
 */
const NOTES: [
  name: string,
  of: string,
  start: number,
  seconds: number,
  cents: number,
][] = [
  [
    "bass-42",
    "vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_F#1_v1_rr1.wav",
    0,
    1.5,
    7,
  ],
  [
    "bass-45",
    "vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_A1_v1_rr1.wav",
    0,
    1.5,
    20,
  ],
  [
    "bass-52",
    "vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_E2_v1_rr1.wav",
    0,
    1.5,
    3,
  ],
  [
    "bass-56",
    "vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_G#2_v1_rr1.wav",
    0,
    1.5,
    -10,
  ],
  [
    "bassoon-48",
    "vsco-2-ce/Woodwinds/Bassoon/stac/PSBassoon_C2_v1_rr1.wav",
    0.013,
    0.48,
    0,
  ],
  [
    "bassoon-52",
    "vsco-2-ce/Woodwinds/Bassoon/stac/PSBassoon_E2_v1_rr1.wav",
    0.019,
    0.48,
    -1,
  ],
  [
    "bassoon-55",
    "vsco-2-ce/Woodwinds/Bassoon/stac/PSBassoon_G2_v1_rr1.wav",
    0.009,
    0.5,
    0,
  ],
  [
    "bassoon-57",
    "vsco-2-ce/Woodwinds/Bassoon/stac/PSBassoon_A2_v1_rr1.wav",
    0.002,
    0.4,
    0,
  ],
  [
    "bells-84",
    "vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_soft_C5_02.wav",
    0,
    2.2,
    12,
  ],
  [
    "bells-91",
    "vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_soft_G5_01.wav",
    0,
    2.2,
    12,
  ],
  [
    "bells-96",
    "vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_soft_C6_01.wav",
    0,
    2.2,
    16,
  ],
  [
    "bowed-57",
    "vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_A2_rr1_Main.wav",
    0.444,
    8.0,
    -2,
  ],
  [
    "bowed-64",
    "vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_E3_rr1_Main.wav",
    0.811,
    8.0,
    -2,
  ],
  [
    "bowed-67",
    "vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_G3_rr1_Main.wav",
    1.006,
    8.0,
    -1,
  ],
  [
    "clarinet-70",
    "vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_A#3_v1_rr1_sum.wav",
    0.114,
    1.6,
    5,
  ],
  [
    "clarinet-74",
    "vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_D4_v1_rr1_sum.wav",
    0.235,
    1.6,
    3,
  ],
  [
    "clarinet-77",
    "vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_F4_v1_rr1_sum.wav",
    0.105,
    1.6,
    2,
  ],
  [
    "clarinet-82",
    "vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_A#4_v1_rr1_sum.wav",
    0.099,
    1.6,
    4,
  ],
  [
    "fiddle-64",
    "vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_E4_f.wav",
    0,
    1.3,
    1,
  ],
  [
    "fiddle-69",
    "vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_A4_f.wav",
    0.013,
    1.3,
    12,
  ],
  [
    "glass-75",
    "vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Fast/glass1_D#4_Fast_1_main.wav",
    0.035,
    4.6,
    27,
  ],
  [
    "glass-78",
    "vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Fast/glass2_F#4_Fast_1_Main.wav",
    0,
    4.6,
    -10,
  ],
  [
    "glass-83",
    "vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Fast/glass3_A#4_Fast_1_Main.wav",
    0.075,
    4.6,
    -42,
  ],
  [
    "harp-56",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_G#2_v2_RR1.wav",
    0,
    2.6,
    2,
  ],
  [
    "harp-58",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_A#2_v2_RR1.wav",
    0,
    2.6,
    0,
  ],
  [
    "harp-62",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_D3_v2_RR1.wav",
    0,
    2.6,
    1,
  ],
  [
    "harp-66",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_F#3_v2_RR1.wav",
    0,
    2.6,
    7,
  ],
  [
    "harp-70",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_A#3_v2_RR1.wav",
    0,
    2.6,
    4,
  ],
  [
    "harp-74",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_D4_v2_RR1.wav",
    0,
    2.6,
    2,
  ],
  [
    "harp-78",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_F#4_v2_RR1.wav",
    0,
    2.39,
    -1,
  ],
  [
    "harp-82",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_A#4_v2_RR1.wav",
    0,
    1.42,
    0,
  ],
  [
    "harp-86",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_D5_v2_RR1.wav",
    0,
    2.11,
    2,
  ],
  [
    "harp-90",
    "vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_F#5_v2_RR1.wav",
    0,
    1.01,
    0,
  ],
  [
    "piano-57",
    "vsco-2-ce/Keys/Upright Piano/Player_dyn2_rr1_018.wav",
    0,
    2.6,
    2,
  ],
  [
    "piano-61",
    "vsco-2-ce/Keys/Upright Piano/Player_dyn2_rr1_020.wav",
    0,
    2.6,
    2,
  ],
  [
    "piano-65",
    "vsco-2-ce/Keys/Upright Piano/Player_dyn2_rr1_022.wav",
    0,
    2.6,
    1,
  ],
  [
    "piano-69",
    "vsco-2-ce/Keys/Upright Piano/Player_dyn2_rr1_024.wav",
    0,
    2.6,
    1,
  ],
  [
    "piano-73",
    "vsco-2-ce/Keys/Upright Piano/Player_dyn2_rr1_026.wav",
    0,
    2.6,
    4,
  ],
  [
    "pluck-55",
    "vsco-2-ce/Strings/Solo Violin/Pizz/LLVln_Pizz_G3_p_RR1.wav",
    0,
    0.8,
    -14,
  ],
  [
    "pluck-57",
    "vsco-2-ce/Strings/Solo Violin/Pizz/LLVln_Pizz_A3_p_RR1.wav",
    0,
    0.8,
    -9,
  ],
  [
    "pluck-60",
    "vsco-2-ce/Strings/Solo Violin/Pizz/LLVln_Pizz_C4_p_RR1.wav",
    0,
    0.8,
    -15,
  ],
  [
    "pluck-64",
    "vsco-2-ce/Strings/Solo Violin/Pizz/LLVln_Pizz_E4_p_RR1.wav",
    0,
    0.8,
    -13,
  ],
  [
    "pluck-67",
    "vsco-2-ce/Strings/Solo Violin/Pizz/LLVln_Pizz_G4_p_RR1.wav",
    0,
    0.8,
    -13,
  ],
  [
    "pluck-69",
    "vsco-2-ce/Strings/Solo Violin/Pizz/LLVln_Pizz_A4_p_RR1.wav",
    0,
    0.8,
    -5,
  ],
  [
    "strings-43",
    "vsco-2-ce/Strings/Cello Section/susvib/susvib_G1_v1_1.wav",
    0.173,
    6.6,
    -9,
  ],
  [
    "strings-47",
    "vsco-2-ce/Strings/Cello Section/susvib/susvib_B1_v1_1.wav",
    0.23,
    6.6,
    4,
  ],
  [
    "strings-50",
    "vsco-2-ce/Strings/Cello Section/susvib/susvib_D2_v1_1.wav",
    0.171,
    6.6,
    4,
  ],
  [
    "strings-53",
    "vsco-2-ce/Strings/Cello Section/susvib/susvib_F2_v1_1.wav",
    0.198,
    6.6,
    4,
  ],
  [
    "strings-57",
    "vsco-2-ce/Strings/Cello Section/susvib/susvib_A2_v1_1.wav",
    0.146,
    6.6,
    -2,
  ],
  [
    "strings-60",
    "vsco-2-ce/Strings/Cello Section/susvib/susvib_C3_v1_1.wav",
    0.09,
    6.6,
    6,
  ],
  [
    "strings-64",
    "vsco-2-ce/Strings/Cello Section/susvib/susvib_E3_v1_1.wav",
    0.038,
    6.6,
    -3,
  ],
  [
    "strings-67",
    "vsco-2-ce/Strings/Cello Section/susvib/susvib_G3_v1_1.wav",
    0.04,
    6.6,
    1,
  ],
  [
    "tremolo-81",
    "vsco-2-ce/Strings/Solo Violin/Trem/LLVln_trem_A4_v1_rr1.wav",
    0.006,
    2.4,
    3,
  ],
  [
    "tremolo-84",
    "vsco-2-ce/Strings/Solo Violin/Trem/LLVln_trem_C5_v1_rr1.wav",
    0.012,
    2.4,
    0,
  ],
  [
    "tremolo-88",
    "vsco-2-ce/Strings/Solo Violin/Trem/LLVln_trem_E5_v1_rr1.wav",
    0.002,
    2.4,
    -1,
  ],
  [
    "trombone-46",
    "vsco-2-ce/Brass/Tenor Trombone/stac/tenortbn_stac_A#1_v2_rr1.wav",
    0,
    0.6,
    -3,
  ],
  [
    "trombone-53",
    "vsco-2-ce/Brass/Tenor Trombone/stac/tenortbn_stac_F2_v2_rr1.wav",
    0,
    0.6,
    4,
  ],
  [
    "trombone-58",
    "vsco-2-ce/Brass/Tenor Trombone/stac/tenortbn_stac_A#2_v2_rr1.wav",
    0,
    0.6,
    1,
  ],
  [
    "trumpet-63",
    "vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_D#3_v1_rr1.wav",
    0,
    1.4,
    -2,
  ],
  [
    "trumpet-68",
    "vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_G#3_v1_rr1.wav",
    0,
    1.4,
    -1,
  ],
  [
    "trumpet-70",
    "vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_A#3_v1_rr1.wav",
    0,
    1.4,
    -2,
  ],
  [
    "trumpet-74",
    "vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_D4_v1_rr1.wav",
    0,
    1.4,
    -6,
  ],
  [
    "zither-70",
    "vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/Pluck/BowedPsaltery_A#3_Main_Pluck_rr1.wav",
    0,
    1.8,
    6,
  ],
  [
    "zither-74",
    "vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/Pluck/BowedPsaltery_D4_Main_Pluck_rr1.wav",
    0,
    1.8,
    1,
  ],
  [
    "zither-78",
    "vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/Pluck/BowedPsaltery_F#4_Main_Pluck_rr1.wav",
    0,
    1.8,
    0,
  ],
  [
    "zither-82",
    "vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/Pluck/BowedPsaltery_A#4_Main_Pluck_rr1.wav",
    0,
    1.8,
    -1,
  ],
  [
    "hat-0.1",
    "vcsl/Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2_rr1_Mid.wav",
    0,
    0.3,
    0,
  ],
  [
    "hat-0.2",
    "vcsl/Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2_rr2_Mid.wav",
    0,
    0.3,
    0,
  ],
  [
    "clap-0.1",
    "vcsl/Idiophones/Struck Idiophones/Claps/Clap_rr1.wav",
    0,
    0.33,
    0,
  ],
  [
    "clap-0.2",
    "vcsl/Idiophones/Struck Idiophones/Claps/Clap_rr2.wav",
    0,
    0.31,
    0,
  ],
  [
    "clap-0.3",
    "vcsl/Idiophones/Struck Idiophones/Claps/Clap_rr3.wav",
    0,
    0.35,
    0,
  ],
]

const RATE = 48_000
const FROM = process.env["SAMPLES"] ?? "../samples"
const TO = "src/audio/band"

const ffmpeg = (args: string[], input?: Buffer) => {
  const { status, stderr, stdout } = spawnSync(
    "ffmpeg",
    ["-v", "error", ...args],
    { input, maxBuffer: 1 << 28 },
  )
  if (status !== 0) throw new Error(stderr.toString())
  return stdout
}

rmSync(TO, { force: true, recursive: true })
mkdirSync(TO, { recursive: true })
for (const [name, of, start, seconds, cents] of NOTES) {
  // Played that much slower, it is that much lower, and so in tune.
  const tuned = `asetrate=${RATE}*${2 ** (-cents / 1200)},aresample=${RATE}`
  const heard = ffmpeg([
    "-ss",
    `${start}`,
    "-t",
    `${seconds}`,
    "-i",
    join(FROM, of),
    "-af",
    `aresample=${RATE},${tuned}`,
    "-ac",
    "1",
    "-f",
    "f32le",
    "-",
  ])
  const note = new Float32Array(
    heard.buffer,
    heard.byteOffset,
    heard.byteLength / 4,
  )
  // As loud as each other, and with no click where it is cut off.
  const peak = note.reduce((most, value) => Math.max(most, Math.abs(value)), 0)
  const fade = Math.min(note.length, RATE * 0.12)
  for (let index = 0; index < note.length; index++) {
    const left = note.length - 1 - index
    note[index] =
      ((note[index] ?? 0) * 0.9 * Math.min(1, index / 48, left / fade)) / peak
  }
  ffmpeg(
    [
      "-f",
      "f32le",
      "-ar",
      `${RATE}`,
      "-ac",
      "1",
      "-i",
      "-",
      "-c:a",
      "libopus",
      "-b:a",
      "32k",
      "-application",
      "audio",
      // Without what differs from run to run, so that the files only change
      // when what is in them does.
      "-bitexact",
      "-y",
      join(TO, `${name}.webm`),
    ],
    Buffer.from(note.buffer, note.byteOffset, note.byteLength),
  )
}
console.log(`${NOTES.length} recordings in ${TO}`)
