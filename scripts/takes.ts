import { spawnSync } from "node:child_process"
import { mkdirSync, rmSync } from "node:fs"
import { join } from "node:path"

/**
 * Makes the recordings of wood being struck that stand in for sounds the
 * synth used to make, out of the Versilian Community Sample Library, which
 * its makers have given to everyone (CC0).
 *
 * It wants ffmpeg, and the library in a folder, as `scripts/band.ts` does:
 *
 *   SAMPLES=../samples node --experimental-strip-types scripts/takes.ts
 *
 * Each recording is one or more things struck at once. Of each: the file it
 * is cut from, where in it the stroke begins, how many semitones it is moved
 * (played slower, it is lower and longer), how loud it is next to the others,
 * and whether it is made twice as long without being made lower.
 */
type Struck = {
  gain: number
  moved?: number
  of: string
  start: number
  twice?: true
}

const WOOD = "vcsl/Idiophones/Struck Idiophones"
const block = (file: string, start: number, moved: number): Struck => ({
  gain: 1,
  moved,
  of: `${WOOD}/Woodblock/${file}.wav`,
  start,
})
/** The wooden box under the knock, which is only heard in headphones. */
const box = (file: string, gain: number): Struck => ({
  gain,
  of: `${WOOD}/Cajon/${file}.wav`,
  start: 0,
})

const TAKES: [name: string, seconds: number, struck: Struck[]][] = [
  // A knuckle on the bench. Two of them, so that no two in a row are the same.
  [
    "rap-short.1",
    0.3,
    [block("wood_click_f_rr1", 0.005, -7), box("Cajon_hit3_p_rr1", 0.5)],
  ],
  [
    "rap-short.2",
    0.3,
    [block("wood_click_f_rr2", 0.016, -7), box("Cajon_hit3_p_rr2", 0.5)],
  ],
  // The same knock with the whole hand, and the bench rings after it: a log
  // drum, an octave up to where a phone can play it, and as long as it was.
  [
    "rap-long",
    0.9,
    [
      block("wood_click_ff", 0.015, -7),
      box("Cajon_hit3_f_rr1", 0.5),
      {
        gain: 2.2,
        moved: 12,
        of: `${WOOD}/Slit Drum/LogDrumHi_MedM_v3_rr1_Sum.wav`,
        start: 0,
        twice: true,
      },
    ],
  ],
  // A wooden sole on a wooden floor.
  [
    "clog.1",
    0.3,
    [block("wood_click3_vl1", 0.02, -5), box("Cajon_hit2_pp_rr1", 0.4)],
  ],
  [
    "clog.2",
    0.3,
    [block("wood_click3_vl2", 0.014, -5), box("Cajon_hit2_pp_rr2", 0.4)],
  ],
  // Something heavy on the floor: the box struck hard, and a drum under it.
  // The block is what a phone plays of it.
  [
    "thud",
    0.7,
    [
      box("Cajon_hit1_fff_rr1", 1),
      { ...block("wood_click_ff", 0.015, -14), gain: 0.5 },
      {
        gain: 0.6,
        of: "vcsl/Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_v5_rr1_Sum.wav",
        start: 0,
      },
    ],
  ],
]

const RATE = 48_000
const FROM = process.env["SAMPLES"] ?? "../samples"
const TO = "src/audio/takes"

const ffmpeg = (args: string[], input?: Buffer) => {
  const { status, stderr, stdout } = spawnSync(
    "ffmpeg",
    ["-v", "error", ...args],
    { input, maxBuffer: 1 << 28 },
  )
  if (status !== 0) throw new Error(stderr.toString())
  return stdout
}

/** One thing struck, as loud as it goes. */
const one = ({ moved = 0, of, start, twice }: Struck, seconds: number) => {
  const heard = ffmpeg([
    "-ss",
    `${start}`,
    "-i",
    join(FROM, of),
    "-af",
    [
      `aresample=${RATE}`,
      `asetrate=${RATE}*${2 ** (moved / 12)}`,
      `aresample=${RATE}`,
      ...(twice ? ["atempo=0.5"] : []),
    ].join(","),
    "-t",
    `${seconds}`,
    "-ac",
    "1",
    "-f",
    "f32le",
    "-",
  ])
  const stroke = new Float32Array(
    heard.buffer.slice(heard.byteOffset, heard.byteOffset + heard.byteLength),
  )
  const peak = stroke.reduce(
    (most, value) => Math.max(most, Math.abs(value)),
    0,
  )
  return stroke.map((value) => value / peak)
}

rmSync(TO, { force: true, recursive: true })
mkdirSync(TO, { recursive: true })
for (const [name, seconds, struck] of TAKES) {
  const take = new Float32Array(Math.round(RATE * seconds))
  for (const each of struck)
    for (const [index, value] of one(each, seconds).entries())
      if (index < take.length)
        take[index] = (take[index] ?? 0) + value * each.gain
  // As loud as each other, and with no click where it is cut off.
  const peak = take.reduce((most, value) => Math.max(most, Math.abs(value)), 0)
  const fade = Math.min(take.length, RATE * 0.08)
  for (let index = 0; index < take.length; index++) {
    const left = take.length - 1 - index
    take[index] =
      ((take[index] ?? 0) * 0.9 * Math.min(1, index / 24, left / fade)) / peak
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
    Buffer.from(take.buffer, take.byteOffset, take.byteLength),
  )
}
console.log(`${TAKES.length} recordings in ${TO}`)
